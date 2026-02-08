import { Component, OnInit, OnDestroy, output, viewChild, ElementRef } from '@angular/core';
import { UntypedFormGroup, UntypedFormControl, Validators, FormsModule, ReactiveFormsModule, AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { OrganisationEvent } from '../../../shared/model/api/organisation-event';
import { OrganisationCalendar } from '../../../shared/model/api/organisation-calendar';
import { OrganisationEventService } from '../../../shared/services/api/organisation-event.service';
import { OrganisationService } from '../../../shared/services/api/organisation.service';
import { Observable, Subscription, isObservable, take } from 'rxjs';
import { UiSwitchModule } from 'ngx-ui-switch';
import { EditorModule } from '@tinymce/tinymce-angular';
import { environment } from '../../../../environments/environment';
import moment from 'moment';

@Component({
    selector: 'app-event-editor-modal',
    templateUrl: './event-editor-modal.component.html',
    styleUrls: ['./event-editor-modal.component.scss'],
    imports: [FormsModule, ReactiveFormsModule, TranslateModule, UiSwitchModule, EditorModule],
    standalone: true
})
export class EventEditorModalComponent implements OnInit, OnDestroy {

  eventForm!: UntypedFormGroup;
  private modalRef!: NgbModalRef;
  calendars: OrganisationCalendar[] = [];
  isEditMode = false;
  minDateTime = moment().startOf('minute').format('YYYY-MM-DDTHH:mm');
  subscriptions: Subscription[] = [];
  public _environment = environment;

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

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  setupEventForm(): void {
    this.eventForm = new UntypedFormGroup({
      id: new UntypedFormControl(),
      event_name: new UntypedFormControl('', [Validators.required, Validators.minLength(3), Validators.maxLength(120)]),
      short_description: new UntypedFormControl(''),
      long_description: new UntypedFormControl(''),
      start_dt: new UntypedFormControl('', [Validators.required]),
      end_dt: new UntypedFormControl('', [Validators.required]),
      venue: new UntypedFormControl(''),
      all_day: new UntypedFormControl(false),
      organisation_calendar_id: new UntypedFormControl('', [Validators.required])
    }, { validators: [this.dateRangeValidator()] });
  }

  open(options?: {
    startDate?: string;
    endDate?: string;
    calendars?: OrganisationCalendar[] | Observable<OrganisationCalendar[]>;
    event?: OrganisationEvent;
  }): void {
    const { startDate, endDate, calendars, event } = options || {};
    this.isEditMode = !!event;
    this.minDateTime = moment().startOf('minute').format('YYYY-MM-DDTHH:mm');
    this.setupEventForm();

    if (calendars) {
      if (Array.isArray(calendars)) {
        this.setCalendars(calendars);
      } else if (isObservable(calendars)) {
        const sub = calendars.pipe(take(1)).subscribe(items => this.setCalendars(items));
        this.subscriptions.push(sub);
      }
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
        venue: event.venue,
        organisation_calendar_id: event.organisation_calendar?.id || event.organisation_calendar_id
      });
    } else {
      this.eventForm.reset({
        all_day: false,
        start_dt: startDate || '',
        end_dt: endDate || startDate || ''
      });

      this.applyDefaultCalendar();
    }

    this.modalRef = this.modalService.open(this.eventEditorModal(), { size: 'lg', backdrop: 'static' });
  }

  formatDateForInput(date: string): string {
    if (!date) {
      return '';
    }

    return moment(date).format('YYYY-MM-DDTHH:mm');
  }

  editorConfig() {
    return {
      height: 300,
      menubar: false,
      plugins: [
        'advlist autolink lists link image charmap print preview anchor',
        'searchreplace visualblocks code fullscreen',
        'insertdatetime media table paste code help wordcount'
      ],
      toolbar:
        'undo redo | formatselect | bold italic underline backcolor | \
        alignleft aligncenter alignright alignjustify | \
        bullist numlist outdent indent | removeformat | help'
    };
  }

  private setCalendars(calendars: OrganisationCalendar[]): void {
    this.calendars = calendars;
    this.applyDefaultCalendar();
  }

  private applyDefaultCalendar(): void {
    const currentValue = this.eventForm.get('organisation_calendar_id')?.value;
    if (currentValue) {
      return;
    }

    const defaultCalendar = this.calendars.find(calendar => calendar.is_default);
    if (defaultCalendar) {
      this.eventForm.patchValue({ organisation_calendar_id: defaultCalendar.id });
    }
  }

  private dateRangeValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const startValue = control.get('start_dt')?.value;
      const endValue = control.get('end_dt')?.value;

      if (!startValue || !endValue) {
        return null;
      }

      const start = moment(startValue);
      const end = moment(endValue);
      const now = moment().startOf('minute');

      if (!start.isValid() || !end.isValid()) {
        return { invalidDate: true };
      }

      if (start.isBefore(now)) {
        return { startInPast: true };
      }

      if (end.isBefore(now)) {
        return { endInPast: true };
      }

      if (start.isAfter(end)) {
        return { startAfterEnd: true, endBeforeStart: true };
      }

      const maxEnd = start.clone().add(3, 'months');
      if (end.isAfter(maxEnd)) {
        return { rangeTooLong: true };
      }

      return null;
    };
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
