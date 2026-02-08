import { Component, OnInit, viewChild, signal } from '@angular/core';
import { FullCalendarModule } from '@fullcalendar/angular';
import { CalendarOptions, DateSelectArg, EventClickArg, EventInput, DatesSetArg } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import { TranslateModule } from '@ngx-translate/core';
import { Observable, tap } from 'rxjs';
import { OrganisationCalendar } from '../../../shared/model/api/organisation-calendar';
import { OrganisationCalendarService } from '../../../shared/services/api/organisation-calendar.service';
import { OrganisationService } from '../../../shared/services/api/organisation.service';
import { AsyncPipe } from '@angular/common';
import { OrganisationEventService } from '../../../shared/services/api/organisation-event.service';
import { OrganisationEvent } from '../../../shared/model/api/organisation-event';
import { FormsModule } from '@angular/forms';
import { AddCalendarModalComponent } from './add-calendar-modal.component';
import { EventEditorModalComponent } from './event-editor-modal.component';
import { EventDetailModalComponent } from './event-detail-modal.component';
import { NgbDropdownModule } from '@ng-bootstrap/ng-bootstrap';

@Component({
    selector: 'app-calendar',
    templateUrl: './calendar.component.html',
    styleUrls: ['./calendar.component.scss'],
    imports: [
        FullCalendarModule, 
        TranslateModule, 
        AsyncPipe, 
        FormsModule, 
        AddCalendarModalComponent,
        EventEditorModalComponent,
        EventDetailModalComponent,
        NgbDropdownModule
    ],
    standalone: true
})
export class CalendarComponent implements OnInit {

  calendarOptions: CalendarOptions = {
    initialView: 'dayGridMonth',
    plugins: [dayGridPlugin, interactionPlugin],
    events: [],
    selectable: true,
    selectMirror: true,
    dayMaxEvents: true,
    editable: false,
    select: this.handleDateSelect.bind(this),
    eventClick: this.handleEventClick.bind(this),
    datesSet: this.handleDatesSet.bind(this),
    headerToolbar: {
      left: 'prevYear,nextYear today prev,next',
      center: 'title',
      right: 'dayGridMonth,dayGridWeek,dayGridDay'
    }
  };

  calendars$: Observable<OrganisationCalendar[]> | undefined;
  selectedCalendars = signal<OrganisationCalendar[]>([]);
  currentDateRange = signal<{ start: Date, end: Date } | null>(null);
  selectedEvent = signal<OrganisationEvent | null>(null);
  allEvents: Map<number, OrganisationEvent[]> = new Map();

  readonly addCalendarModal = viewChild<AddCalendarModalComponent>('addCalendarModal');
  readonly eventEditorModal = viewChild<EventEditorModalComponent>('eventEditorModal');
  readonly eventDetailModal = viewChild<EventDetailModalComponent>('eventDetailModal');

  constructor(
    private calendarService: OrganisationCalendarService,
    private eventsService: OrganisationEventService,
    private organisationService: OrganisationService
  ) { }

  ngOnInit(): void {
    this.fetchCalendars();
  }

  fetchCalendars(): void {
    const organisation = this.organisationService.getActiveOrganisation();

    const params = {
      organisation_id: organisation?.id
    };

    this.calendars$ = this.calendarService.getAll(params).pipe(
      tap((calendars: OrganisationCalendar[]) => {
        const selected: OrganisationCalendar[] = [];
        calendars.forEach(calendar => {
          if (calendar.is_default) {
            calendar.selected = true;
            selected.push(calendar);
          }
        });
        this.selectedCalendars.set(selected);
        this.loadEventsForSelectedCalendars();
      })
    );
  }

  fetchCalendarEvents(calendar: OrganisationCalendar): void {
    if (!calendar.selected) {
      // Remove calendar from selected list
      const selected = this.selectedCalendars().filter(c => c.id !== calendar.id);
      this.selectedCalendars.set(selected);
      this.allEvents.delete(calendar.id);
      this.updateCalendarEvents();
      return;
    }

    // Add calendar to selected list
    const selected = [...this.selectedCalendars(), calendar];
    this.selectedCalendars.set(selected);
    
    const organisation = this.organisationService.getActiveOrganisation();
    const dateRange = this.currentDateRange();

    if (!dateRange) {
      return;
    }

    const params: any = {
      organisation_id: organisation?.id,
      organisation_calendar_id: calendar.id,
      sort: 'latest',
      start_date: this.formatDate(dateRange.start),
      end_date: this.formatDate(dateRange.end)
    };

    this.eventsService.getAll(params).subscribe((events: OrganisationEvent[]) => {
      this.allEvents.set(calendar.id, events);
      this.updateCalendarEvents();
    });
  }

  loadEventsForSelectedCalendars(): void {
    const dateRange = this.currentDateRange();
    if (!dateRange) return;

    const selected = this.selectedCalendars();
    selected.forEach(calendar => {
      const organisation = this.organisationService.getActiveOrganisation();
      
      const params: any = {
        organisation_id: organisation?.id,
        organisation_calendar_id: calendar.id,
        sort: 'latest',
        start_dt_gte: this.formatDate(dateRange.start),
        start_dt_lte: this.formatDate(dateRange.end),
        contain: ['sessions'].join(',')
      };

      this.eventsService.getAll(params).subscribe((events: OrganisationEvent[]) => {
        this.allEvents.set(calendar.id, events);
        this.updateCalendarEvents();
      });
    });
  }

  updateCalendarEvents(): void {
    const allEventsArray: EventInput[] = [];
    
    this.allEvents.forEach((events, calendarId) => {
      const calendar = this.selectedCalendars().find(c => c.id === calendarId);
      if (calendar) {
        events.forEach(event => {
          allEventsArray.push({
            id: event.id?.toString(),
            title: event.event_name,
            start: event.start_dt,
            end: event.end_dt,
            allDay: event.all_day,
            backgroundColor: calendar.color,
            borderColor: calendar.color,
            extendedProps: {
              event: event,
              calendar: calendar
            }
          });
        });
      }
    });

    this.calendarOptions = {
      ...this.calendarOptions,
      events: allEventsArray
    };
  }

  formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  handleDateSelect(selectInfo: DateSelectArg): void {
    const modal = this.eventEditorModal();
    if (modal) {
      const startDate = this.formatDateTimeForInput(selectInfo.start);
      const endDate = this.formatDateTimeForInput(selectInfo.end);
      modal.open({ startDate, endDate, calendars: this.calendars$ });
    }
  }

  handleEventClick(clickInfo: EventClickArg): void {
    const eventData = clickInfo.event.extendedProps['event'] as OrganisationEvent;
    if (eventData) {
      this.selectedEvent.set(eventData);
      const modal = this.eventDetailModal();
      if (modal) {
        modal.open(eventData);
      }
    }
  }

  handleDatesSet(dateInfo: DatesSetArg): void {
    this.currentDateRange.set({
      start: dateInfo.start,
      end: dateInfo.end
    });
    
    // Reload events for the new date range
    this.loadEventsForSelectedCalendars();
  }

  formatDateTimeForInput(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  }

  onAddCalendar(): void {
    const modal = this.addCalendarModal();
    if (modal) {
      modal.open();
    }
  }

  onEditCalendar(calendar: OrganisationCalendar): void {
    const modal = this.addCalendarModal();
    if (modal) {
      modal.open(calendar);
    }
  }

  onDeleteCalendar(calendar: OrganisationCalendar): void {
    if (calendar.id && confirm(`Are you sure you want to delete the calendar "${calendar.name}"?`)) {
      this.calendarService.remove(calendar);
      // Remove from selected calendars if it was selected
      const selected = this.selectedCalendars().filter(c => c.id !== calendar.id);
      this.selectedCalendars.set(selected);
      this.allEvents.delete(calendar.id);
      this.updateCalendarEvents();
      this.fetchCalendars();
    }
  }

  onCalendarSaved(): void {
    this.fetchCalendars();
  }

  onEventSaved(): void {
    this.loadEventsForSelectedCalendars();
  }

  onEditEvent(event: OrganisationEvent): void {
    const modal = this.eventEditorModal();
    if (modal) {
      modal.open({ event, calendars: this.calendars$ });
    }
  }

  onDeleteEvent(event: OrganisationEvent): void {
    if (event.id) {
      this.eventsService.remove(event);
      this.loadEventsForSelectedCalendars();
    }
  }
}
