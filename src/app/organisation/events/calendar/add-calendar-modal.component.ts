import { Component, OnInit, output, viewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UntypedFormGroup, UntypedFormControl, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { OrganisationCalendar } from '../../../shared/model/api/organisation-calendar';
import { OrganisationCalendarService } from '../../../shared/services/api/organisation-calendar.service';
import { OrganisationService } from '../../../shared/services/api/organisation.service';

@Component({
    selector: 'app-add-calendar-modal',
    imports: [CommonModule, FormsModule, ReactiveFormsModule, TranslateModule],
    standalone: true,
    template: `
      <ng-template #calendarModal let-modal>
          <form (submit)="onSubmitCalendar($event)" class="form form-horizontal theme-form" [formGroup]="calendarForm">
              <div class="modal-header">
                  <h4 class="modal-title" id="modal-calendar-title">
                      {{ (calendarForm.value.id ? 'Edit Calendar' : 'Add Calendar') | translate }}
                  </h4>
                  <button type="button" class="btn-close" aria-label="Close" (click)="closeModal()">
                  </button>
              </div>

              <div class="modal-body">
                  <div class="form-group row mb-3">
                      <label class="col-form-label col-sm-3">
                          * {{ 'Name' | translate }}
                      </label>
                      <div class="col-sm-9">
                          <input type="text" class="form-control" 
                                [placeholder]="'Enter calendar name' | translate" 
                                formControlName="name" 
                                required />
                          
                          @if (calendarForm.controls['name']?.errors?.['required'] && calendarForm.controls['name']?.touched) {
                              <div class="text-danger mt-1">
                                  {{ 'Calendar name is required' | translate }}
                              </div>
                          }
                      </div>
                  </div>

                  <div class="form-group row mb-3">
                      <label class="col-form-label col-sm-3">
                          * {{ 'Color' | translate }}
                      </label>
                      <div class="col-sm-9">
                          <input type="color" class="form-control form-control-color" 
                                formControlName="color" 
                                required />
                          
                          @if (calendarForm.controls['color']?.errors?.['required'] && calendarForm.controls['color']?.touched) {
                              <div class="text-danger mt-1">
                                  {{ 'Color is required' | translate }}
                              </div>
                          }
                      </div>
                  </div>

                  <div class="form-group row mb-3">
                      <div class="col-sm-9 offset-sm-3">
                          <div class="form-check">
                              <input class="form-check-input" type="checkbox" 
                                    id="is_default" 
                                    formControlName="is_default">
                              <label class="form-check-label" for="is_default">
                                  {{ 'Set as default calendar' | translate }}
                              </label>
                          </div>
                      </div>
                  </div>
              </div>

              <div class="modal-footer">
                  <button type="submit" class="btn btn-primary" [disabled]="calendarForm.invalid">
                      {{ 'Save Calendar' | translate }}
                  </button>
                  <button type="button" class="btn btn-outline-secondary" (click)="closeModal()">
                      {{ 'Cancel' | translate }}
                  </button>
              </div>
          </form>
      </ng-template>
    `,
    styles: [],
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

  open(calendar?: OrganisationCalendar): void {
    if (calendar) {
      // Edit mode
      this.calendarForm.patchValue({
        id: calendar.id,
        name: calendar.name,
        color: calendar.color,
        is_default: calendar.is_default
      });
    } else {
      // Create mode
      this.calendarForm.reset({
        color: '#3788d8',
        is_default: false
      });
    }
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
