import { Component, OnInit, output, viewChild, ElementRef } from '@angular/core';
import { UntypedFormGroup, UntypedFormControl, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { OrganisationCalendar } from '../../../shared/model/api/organisation-calendar';
import { OrganisationCalendarService } from '../../../shared/services/api/organisation-calendar.service';
import { OrganisationService } from '../../../shared/services/api/organisation.service';

@Component({
    selector: 'app-add-calendar-modal',
    templateUrl: './add-calendar-modal.component.html',
    styleUrls: ['./add-calendar-modal.component.scss'],
    imports: [FormsModule, ReactiveFormsModule, TranslateModule],
    standalone: true
})
export class AddCalendarModalComponent implements OnInit {

  calendarForm!: UntypedFormGroup;
  private modalRef!: NgbModalRef;

  readonly calendarModal = viewChild<ElementRef>('calendarModal');
  readonly calendarSaved = output<OrganisationCalendar>();

  constructor(
    private calendarService: OrganisationCalendarService,
    private organisationService: OrganisationService,
    private modalService: NgbModal
  ) { }

  ngOnInit(): void {
    this.setupCalendarForm();
  }

  setupCalendarForm(): void {
    this.calendarForm = new UntypedFormGroup({
      id: new UntypedFormControl(),
      name: new UntypedFormControl('', [Validators.required]),
      color: new UntypedFormControl('#3788d8', [Validators.required]),
      is_default: new UntypedFormControl(false)
    });
  }

  open(): void {
    this.calendarForm.reset({
      color: '#3788d8',
      is_default: false
    });
    this.modalRef = this.modalService.open(this.calendarModal(), { size: 'md', backdrop: 'static' });
  }

  onSubmitCalendar(event: Event): void {
    event.preventDefault();

    if (this.calendarForm.invalid) {
      return;
    }

    const organisation = this.organisationService.getActiveOrganisation();
    const calendarData = new OrganisationCalendar({
      ...this.calendarForm.value,
      organisation_id: organisation?.id
    });

    if (calendarData.id) {
      this.calendarService.update(calendarData);
    } else {
      this.calendarService.create(calendarData);
    }

    this.calendarSaved.emit(calendarData);
    this.closeModal();
  }

  closeModal(): void {
    if (this.modalRef) {
      this.modalRef.close();
    }
  }
}
