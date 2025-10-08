import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UntypedFormGroup, UntypedFormControl, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import Swal from 'sweetalert2';
import { OrganisationMemberCategory } from '../../../shared/model/api/organisation-member-category';
import { OrganisationMember } from '../../../shared/model/api/organisation-member';
import { OrganisationMemberService } from '../../../shared/services/api/organisation-member.service';

@Component({
  selector: 'app-change-category-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, TranslateModule],
  template: `
    <form (submit)="onSubmit($event)" class="form theme-form" [formGroup]="form">
        <div class="modal-header">
            <h4 class="modal-title" id="modal-basic-title">
                {{ 'Change Member Category' | translate }}
            </h4>
            <button type="button" class="btn-close" aria-label="Close" (click)="activeModal.dismiss('close')"></button>
        </div>

        <div class="modal-body">
            <div class="form-group">
                <label class="col-12 col-form-label">{{ 'New Member Category' | translate }}</label>
                <div class="col-12">
                    <select class="form-select" formControlName="organisation_member_category_id">
                        <option value="">{{ 'Select Category' | translate }}</option>
                        @for(category of categories; track trackById) {
                            <option [value]="category.id">{{ category.name }}</option>
                        }
                    </select>
                    @if( form.touched && form.invalid ) {
                        <div class="text-danger mt-1">
                            {{ 'Category is required' | translate }}
                        </div>
                    }
                </div>
            </div>

            @if( selectedMembers?.length ) {
                <div class="alert alert-info mt-3">
                    {{ 'You are changing the category for' | translate }} 
                    <strong>{{ selectedMembers.length }}</strong> 
                    {{ 'member(s)' | translate }}.
                </div>
            }
        </div>
        
        <div class="modal-footer">
            <button type="submit" class="btn btn-primary" [disabled]="form.invalid">
                {{ 'Change Category' | translate }}
            </button>
            <button type="button" class="btn btn-outline-danger" (click)="activeModal.dismiss('cancel')">
                {{ 'Cancel' | translate }}
            </button>
        </div>
    </form>
  `
})
export class ChangeCategoryModalComponent {
  @Input() categories: OrganisationMemberCategory[] = [];
  @Input() selectedMembers: OrganisationMember[] = [];
  @Output() changed = new EventEmitter<void>();

  form: UntypedFormGroup = new UntypedFormGroup({
    organisation_member_category_id: new UntypedFormControl('', [Validators.required])
  });

  constructor(
    public activeModal: NgbActiveModal,
    private translate: TranslateService,
    private organisationMemberService: OrganisationMemberService
  ) {}

  trackById(_: number, item: any) { return item?.id; }

  onSubmit(e: Event) {
    e.preventDefault();
    if (this.form.invalid || !this.selectedMembers?.length) {
      return;
    }

    Swal.fire({
      title: this.translate.instant('Confirm Category Change'),
      text: this.translate.instant('This action will change the membership category of the selected members. Are you sure you want to continue?'),
      icon: 'warning',
      confirmButtonText: 'Yes',
      showCancelButton: true,
      cancelButtonColor: '#d33',
      cancelButtonText: 'No'
    }).then(action => {
      if (action.value) {
        const data = this.form.value; // { organisation_member_category_id: X }
        const payload = this.selectedMembers.map(profile => Object.assign(profile, data));
        this.organisationMemberService.batchUpdate(payload, { contain: ['member', 'organisation_member_category'].join() });
        this.form.reset();
        this.changed.emit();
        this.activeModal.close('changed');
      }
    });
  }
}
