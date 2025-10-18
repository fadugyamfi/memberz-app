import { Component, OnInit, output, viewChild, ElementRef } from '@angular/core';
import { UntypedFormGroup, UntypedFormControl, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { OrganisationEvent } from '../../../shared/model/api/organisation-event';
import { OrganisationCalendar } from '../../../shared/model/api/organisation-calendar';
import { OrganisationEventService } from '../../../shared/services/api/organisation-event.service';
import { OrganisationService } from '../../../shared/services/api/organisation.service';
import { AsyncPipe } from '@angular/common';
import { Observable } from 'rxjs';

@Component({
    selector: 'app-event-editor-modal',
    templateUrl: './event-editor-modal.component.html',
    styleUrls: ['./event-editor-modal.component.scss'],
    imports: [FormsModule, ReactiveFormsModule, TranslateModule, AsyncPipe],
    standalone: true
})
export class EventEditorModalComponent implements OnInit {

  eventForm!: UntypedFormGroup;
  private modalRef!: NgbModalRef;
  calendars$!: Observable<OrganisationCalendar[]>;
  isEditMode = false;

  readonly eventEditorModal = viewChild<ElementRef>('eventEditorModal');
  readonly eventSaved = output<OrganisationEvent>();

  constructor(
    private eventService: OrganisationEventService,
    private organisationService: OrganisationService,
    private modalService: NgbModal
  ) { }

  ngOnInit(): void {
    this.setupEventForm();
  }

  setupEventForm(): void {
    this.eventForm = new UntypedFormGroup({
      id: new UntypedFormControl(),
      event_name: new UntypedFormControl('', [Validators.required]),
      short_description: new UntypedFormControl(''),
      long_description: new UntypedFormControl(''),
      start_dt: new UntypedFormControl('', [Validators.required]),
      end_dt: new UntypedFormControl('', [Validators.required]),
      all_day: new UntypedFormControl(false),
      organisation_calendar_id: new UntypedFormControl('', [Validators.required])
    });
  }

  open(startDate?: string, endDate?: string, calendars$?: Observable<OrganisationCalendar[]>, event?: OrganisationEvent): void {
    this.isEditMode = !!event;
    
    if (calendars$) {
      this.calendars$ = calendars$;
    }

    if (event) {
      this.eventForm.patchValue({
        id: event.id,
        event_name: event.event_name,
        short_description: event.short_description,
        long_description: event.long_description,
        start_dt: this.formatDateForInput(event.start_dt),
        end_dt: this.formatDateForInput(event.end_dt),
        all_day: event.all_day,
        organisation_calendar_id: event.organisation_calendar?.id
      });
    } else {
      this.eventForm.reset({
        all_day: false,
        start_dt: startDate || '',
        end_dt: endDate || startDate || ''
      });
    }

    this.modalRef = this.modalService.open(this.eventEditorModal(), { size: 'lg', backdrop: 'static' });
  }

  formatDateForInput(date: string): string {
    if (!date) return '';
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  }

  onSubmitEvent(event: Event): void {
    event.preventDefault();

    if (this.eventForm.invalid) {
      return;
    }

    const organisation = this.organisationService.getActiveOrganisation();
    const eventData = new OrganisationEvent({
      ...this.eventForm.value,
      organisation_id: organisation?.id
    });

    if (eventData.id) {
      this.eventService.update(eventData);
    } else {
      this.eventService.create(eventData);
    }

    this.eventSaved.emit(eventData);
    this.closeModal();
  }

  closeModal(): void {
    if (this.modalRef) {
      this.modalRef.close();
    }
  }
}
