import { Component, OnInit, viewChild } from '@angular/core';
import { UntypedFormGroup, UntypedFormControl, ReactiveFormsModule } from '@angular/forms';
import { NgbModal, NgbDropdownModule } from '@ng-bootstrap/ng-bootstrap';
import { TranslateService, TranslateModule } from '@ngx-translate/core';
import { Observable, Subscription } from 'rxjs';
import Swal from 'sweetalert2';
import { PageEvent, PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { OrganisationEvent } from '../../../shared/model/api/organisation-event';
import { OrganisationEventService } from '../../../shared/services/api/organisation-event.service';
import { OrganisationCalendarService } from '../../../shared/services/api/organisation-calendar.service';
import { EventsService } from '../../../shared/services/events.service';
import { OrganisationCalendar } from '../../../shared/model/api/organisation-calendar';
import { SessionsComponent } from '../sessions/sessions.component';
import { AdminHasPermissionDirective } from '../../../shared/directives/admin-has-permission.directive';

import { LoadingRotateDashedComponent } from '../../../shared/components/forms/loading-rotate-dashed/loading-rotate-dashed.component';
import { RouterLink } from '@angular/router';
import { EventEditorModalComponent } from '../calendar/event-editor-modal.component';
import { AttendanceSummaryModalComponent } from '../attendance-summary-modal/attendance-summary-modal.component';

@Component({
    selector: 'app-event-list',
    templateUrl: './event-list.component.html',
    styleUrls: ['./event-list.component.scss'],
  imports: [AdminHasPermissionDirective, LoadingRotateDashedComponent, NgbDropdownModule, RouterLink, PaginationComponent, ReactiveFormsModule, SessionsComponent, TranslateModule, EventEditorModalComponent, AttendanceSummaryModalComponent]
})
export class EventListComponent implements OnInit {

  readonly searchModal = viewChild<any>('searchModal');
  readonly eventEditorModal = viewChild<EventEditorModalComponent>('eventEditorModal');
  readonly attendanceSummaryModal = viewChild<AttendanceSummaryModalComponent>('attendanceSummaryModal');
  readonly sessions = viewChild<SessionsComponent>('sessions');

  public orgEvents$!: Observable<OrganisationEvent[]>;
  public calendars!: OrganisationCalendar[];

  public subscriptions: Subscription[] = [];
  public searchForm!: UntypedFormGroup;

  public defaultCalendar?: OrganisationCalendar;

  constructor(
    public eventService: OrganisationEventService,
    public calendarService: OrganisationCalendarService,
    public events: EventsService,
    public modalService: NgbModal,
    public translate: TranslateService
  ) { }

  ngOnInit() {
    this.setupSearchForm();
    this.setupEvents();
    // this.showSearchModal();
    this.fetchEvents();
    this.fetchCalendars();
  }

  ngOnDestroy() {
    this.subscriptions.forEach(sub => sub.unsubscribe());
    this.removeEvents();
  }

  fetchEvents(options = {}, page = 1, limit = 15) {
    const params = Object.assign({}, options, { page, limit, sort: 'start_dt:desc', contain: "sessions" });

    this.eventService.setPrepredItems(true);
    const sub = this.eventService.getAll(params).subscribe();

    this.subscriptions.push(sub);
  }

  fetchCalendars() {
    const sub = this.calendarService.getAll({
      page: 1,
      limit: 50,
      sort: 'name:asc'
    }).subscribe(calendars => {
      this.calendars = calendars;
      this.defaultCalendar = this.calendars.find(calendar => calendar.is_default);
    });

    this.subscriptions.push(sub);
  }

  /**
   * Sets up the search form group and validations
   */
  setupSearchForm() {
    this.searchForm = new UntypedFormGroup({
      name_like: new UntypedFormControl(''),
      start_dt: new UntypedFormControl(''),
      end_dt: new UntypedFormControl(''),
    });
  }

  /**
   * Shows the search modal
   */
  showSearchModal() {
    this.modalService.open(this.searchModal(), {});
  }

  /**
   * Handles the searching functionality
   *
   * @param e Event
   */
  onSearch(e: Event) {
    e.preventDefault();

    const data = this.searchForm.value;

    this.fetchEvents(data);
    this.modalService.dismissAll();
  }

  /**
   * Handles the pagination events
   *
   * @param event PageEvent
   */
  onPaginate(event: PageEvent) {
    this.fetchEvents(this.searchForm.value, event.page, event.limit);
  }

  showEditorModal(event ?: OrganisationEvent) {
    const modal = this.eventEditorModal();

    if (!modal) {
      return;
    }

    modal.open({
      event,
      calendars: this.calendars
    });
  }

  onEventSaved() {
    this.fetchEvents(this.searchForm.value);
  }

  showAttendanceSummaryModal(event: OrganisationEvent) {
    const modal = this.attendanceSummaryModal();

    if (!modal) {
      return;
    }

    modal.open(event);
  }


  /**
   * Setup listeners for model changes
   */
  setupEvents() {
    this.events.on('OrganisationEvent:created', () => this.modalService.dismissAll());
    this.events.on('OrganisationEvent:updated', () => this.modalService.dismissAll());
    this.events.on('OrganisationEvent:deleted', () => Swal.close());
  }

  /**
   * Removes event listeners
   */
  removeEvents() {
    this.events.off('OrganisationEvent:created');
    this.events.off('OrganisationEvent:updated');
    this.events.off('OrganisationEvent:deleted');
  }

  /**
   * Batch delete a select list of member records
   */
  deleteEvent(event: OrganisationEvent) {
    Swal.fire({
      title: this.translate.instant('Confirm Deletion'),
      text: this.translate.instant(`This action will delete record from the database. This action currently cannot be reverted`, { name: event.event_name }),
      icon: 'warning',
      showCancelButton: true,
    }).then((action) => {
      if (action.value) {
        Swal.fire(
          this.translate.instant('Deleting Event'),
          this.translate.instant('Please wait') +  ' ...',
          'error'
        );
        Swal.showLoading();
        this.eventService.remove(event);
      }
    });
  }

  viewSessions(event: OrganisationEvent) {
    const sessions = this.sessions();

    if( sessions ) {
      sessions.event = event;
      sessions.show();
    }
  }
}
