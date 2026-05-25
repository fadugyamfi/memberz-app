import { Component, OnDestroy, output, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import Swal from 'sweetalert2';
import { Subscription } from 'rxjs';
import { KeyValuePipe } from '@angular/common';
import { OrganisationEvent } from '../../../shared/model/api/organisation-event';
import { OrganisationEventService } from '../../../shared/services/api/organisation-event.service';

interface AttendanceBreakdown {
  [label: string]: number;
}

interface AttendanceSessionSummary {
  id: string;
  name: string;
  total: number;
  breakdown: AttendanceBreakdown;
}

interface AttendanceSummary {
  total: number;
  breakdown: AttendanceBreakdown;
  sessions: AttendanceSessionSummary[];
}

interface BreakdownRow {
  label: string;
  value: number | null;
}

@Component({
  selector: 'app-attendance-summary-modal',
  templateUrl: './attendance-summary-modal.component.html',
  styleUrls: ['./attendance-summary-modal.component.scss'],
  imports: [FormsModule, KeyValuePipe, TranslateModule],
  standalone: true
})
export class AttendanceSummaryModalComponent implements OnDestroy {

  readonly attendanceSummaryModal = viewChild<any>('attendanceSummaryModal');
  readonly summarySaved = output<OrganisationEvent>();

  event?: OrganisationEvent;
  modalRef?: NgbModalRef;

  selectedSessionId = '';
  activeTab: 'edit' | 'formatted' = 'edit';

  breakdownRows: BreakdownRow[] = [this.newBreakdownRow()];
  sessionSummaries: AttendanceSessionSummary[] = [];
  liveSessionSummaries: AttendanceSessionSummary[] = [];

  private subscriptions: Subscription[] = [];

  constructor(
    public eventService: OrganisationEventService,
    public modalService: NgbModal,
    public translate: TranslateService
  ) {}

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  open(event: OrganisationEvent): void {
    this.event = event;
    this.activeTab = 'edit';
    this.loadExistingSummary();

    const firstSessionId = this.sessions.length ? String(this.sessions[0].id) : '';
    this.selectedSessionId = this.selectedSessionId || firstSessionId;

    if (this.selectedSessionId) {
      this.loadRowsForSession(this.selectedSessionId);
    }

    this.rebuildLiveSessionSummaries();

    this.modalRef = this.modalService.open(this.attendanceSummaryModal(), {
      size: 'lg',
      backdrop: 'static'
    });
  }

  close(): void {
    this.modalRef?.close();
  }

  get sessions(): any[] {
    return this.event?.sessions || [];
  }

  get hasSessions(): boolean {
    return this.sessions.length > 0;
  }

  get selectedSessionName(): string {
    return this.getSessionNameById(this.selectedSessionId);
  }

  get eventName(): string {
    return this.event?.event_name || '';
  }


  get computedOverallBreakdown(): AttendanceBreakdown {
    return this.liveSessionSummaries.reduce((acc: AttendanceBreakdown, session) => {
      Object.keys(session.breakdown || {}).forEach(label => {
        const amount = Number(session.breakdown[label]) || 0;
        acc[label] = (acc[label] || 0) + amount;
      });

      return acc;
    }, {});
  }

  get computedOverallTotal(): number {
    return Object.values(this.computedOverallBreakdown).reduce((sum, value) => sum + value, 0);
  }

  get currentSessionTotal(): number {
    return this.normalizedBreakdownRows.reduce((sum, row) => sum + (row.value || 0), 0);
  }

  get normalizedBreakdownRows(): BreakdownRow[] {
    return this.breakdownRows
      .map(row => ({
        label: (row.label || '').trim(),
        value: Number(row.value) || 0
      }))
      .filter(row => !!row.label);
  }

  onSessionChange(sessionId: string): void {
    this.syncCurrentSessionDraft();
    this.selectedSessionId = String(sessionId || '');
    this.loadRowsForSession(this.selectedSessionId);
    this.rebuildLiveSessionSummaries();
  }

  setActiveTab(tab: 'edit' | 'formatted'): void {
    this.syncCurrentSessionDraft();
    this.activeTab = tab;
    this.rebuildLiveSessionSummaries();
  }

  addRow(): void {
    this.breakdownRows.push(this.newBreakdownRow());
    this.syncCurrentSessionDraft();
    this.rebuildLiveSessionSummaries();
  }

  removeRow(index: number): void {
    if (this.breakdownRows.length <= 1) {
      this.breakdownRows[0] = this.newBreakdownRow();
      this.syncCurrentSessionDraft();
      this.rebuildLiveSessionSummaries();
      return;
    }

    this.breakdownRows.splice(index, 1);
    this.syncCurrentSessionDraft();
    this.rebuildLiveSessionSummaries();
  }

  onBreakdownChange(): void {
    this.syncCurrentSessionDraft();
    this.rebuildLiveSessionSummaries();
  }

  getSessionSummary(sessionId: string): AttendanceSessionSummary | undefined {
    return this.sessionSummaries.find(summary => summary.id === String(sessionId));
  }

  submitSummary(): void {
    if (!this.event) {
      return;
    }

    this.syncCurrentSessionDraft();

    if (this.hasSessions && this.liveSessionSummaries.length === 0) {
      Swal.fire(
        this.translate.instant('No Session Data'),
        this.translate.instant('Please add at least one session summary before saving.'),
        'error'
      );
      return;
    }

    const metadata = {
      ...this.getEventMetadata(this.event),
      attendance_summary: this.buildAttendanceSummaryPayload()
    };

    const payload = new OrganisationEvent({
      id: this.event.id,
      metadata,
      organisation_event_attendee_count: this.computedOverallTotal
    });

    this.eventService.update(payload);

    this.event.attendee_count = this.computedOverallTotal;
    (this.event as any).organisation_event_attendee_count = this.computedOverallTotal;
    (this.event as any).metadata = metadata;

    this.summarySaved.emit(this.event);
    this.close();
  }

  private buildAttendanceSummaryPayload(): AttendanceSummary {
    const sessions = this.liveSessionSummaries
      .map(summary => ({
        id: String(summary.id),
        name: summary.name,
        total: Number(summary.total) || 0,
        breakdown: this.normalizeBreakdown(summary.breakdown)
      }))
      .sort((a, b) => a.name.localeCompare(b.name));

    return {
      total: this.computedOverallTotal,
      breakdown: this.computedOverallBreakdown,
      sessions
    };
  }

  private loadExistingSummary(): void {
    this.sessionSummaries = [];
    this.liveSessionSummaries = [];
    this.breakdownRows = [this.newBreakdownRow()];
    this.selectedSessionId = '';

    const summary = this.getEventMetadata(this.event)?.attendance_summary;
    const summarySessions = this.asArray(summary?.sessions);

    if (!summary || !summarySessions.length) {
      return;
    }

    this.sessionSummaries = summarySessions
      .filter((session: any) => session && session.id)
      .map((session: any) => ({
        id: String(session.id),
        name: session.name || this.getSessionNameById(session.id),
        total: Number(session.total) || 0,
        breakdown: this.normalizeBreakdown(session.breakdown)
      }))
      .filter((session: AttendanceSessionSummary) => Object.keys(session.breakdown).length > 0);

    if (this.sessionSummaries.length > 0) {
      this.selectedSessionId = this.sessionSummaries[0].id;
    }

    this.rebuildLiveSessionSummaries();
  }

  private syncCurrentSessionDraft(): void {
    const liveEntry = this.buildSessionEntryFromRows(this.selectedSessionId);

    if (!this.selectedSessionId) {
      return;
    }

    const existingIndex = this.sessionSummaries.findIndex(summary => summary.id === this.selectedSessionId);

    if (!liveEntry) {
      if (existingIndex > -1) {
        this.sessionSummaries.splice(existingIndex, 1);
      }

      return;
    }

    if (existingIndex > -1) {
      this.sessionSummaries[existingIndex] = liveEntry;
    } else {
      this.sessionSummaries.push(liveEntry);
    }

    this.rebuildLiveSessionSummaries();
  }

  private buildSessionEntryFromRows(sessionId: string): AttendanceSessionSummary | null {
    if (!sessionId) {
      return null;
    }

    const breakdown = this.normalizedBreakdownRows.reduce((acc: AttendanceBreakdown, row) => {
      acc[row.label] = row.value || 0;
      return acc;
    }, {});

    if (!Object.keys(breakdown).length) {
      return null;
    }

    return {
      id: sessionId,
      name: this.getSessionNameById(sessionId),
      total: Object.values(breakdown).reduce((sum, value) => sum + value, 0),
      breakdown
    };
  }

  private loadRowsForSession(sessionId: string): void {
    const summary = this.getSessionSummary(sessionId);

    if (!summary) {
      this.breakdownRows = [this.newBreakdownRow()];
      return;
    }

    const rows = Object.keys(summary.breakdown || {}).map(label => ({
      label,
      value: Number(summary.breakdown[label]) || 0
    }));

    this.breakdownRows = rows.length ? rows : [this.newBreakdownRow()];
  }

  private getEventMetadata(event?: OrganisationEvent): any {
    if (!event) {
      return {};
    }

    const value = (event as any).metadata;

    if (!value) {
      return {};
    }

    if (typeof value === 'string') {
      try {
        return JSON.parse(value);
      } catch {
        return {};
      }
    }

    return value;
  }

  private normalizeBreakdown(value: any): AttendanceBreakdown {
    if (!value || typeof value !== 'object') {
      return {};
    }

    return Object.keys(value).reduce((acc: AttendanceBreakdown, key) => {
      const label = String(key || '').trim();
      if (!label) {
        return acc;
      }

      acc[label] = Number(value[key]) || 0;
      return acc;
    }, {});
  }

  private asArray(value: any): any[] {
    if (Array.isArray(value)) {
      return value;
    }

    if (value && typeof value === 'object') {
      return Object.values(value);
    }

    return [];
  }

  private rebuildLiveSessionSummaries(): void {
    const merged = [...this.sessionSummaries];
    const draftEntry = this.buildSessionEntryFromRows(this.selectedSessionId);

    if (draftEntry) {
      const draftIndex = merged.findIndex(item => String(item.id) === String(draftEntry.id));

      if (draftIndex > -1) {
        merged[draftIndex] = draftEntry;
      } else {
        merged.push(draftEntry);
      }
    }

    const byId = new Map<string, AttendanceSessionSummary>();

    merged.forEach((item) => {
      const id = String(item?.id || '').trim();

      if (!id) {
        return;
      }

      const knownSession = this.sessions.find(session => String(session.id) === id);
      if (!knownSession) {
        return;
      }

      const breakdown = this.normalizeBreakdown(item.breakdown);
      if (!Object.keys(breakdown).length) {
        return;
      }

      byId.set(id, {
        id,
        name: item.name || knownSession.name || knownSession.session_name || this.translate.instant('Session'),
        total: Object.values(breakdown).reduce((sum, value) => sum + value, 0),
        breakdown
      });
    });

    this.liveSessionSummaries = this.sessions
      .map(session => byId.get(String(session.id)))
      .filter((summary): summary is AttendanceSessionSummary => !!summary);
  }

  private getSessionNameById(sessionId: string | number): string {
    const session = this.sessions.find(item => String(item.id) === String(sessionId));
    return session?.name || session?.session_name || this.translate.instant('Session');
  }

  private newBreakdownRow(): BreakdownRow {
    return {
      label: '',
      value: null
    };
  }
}
