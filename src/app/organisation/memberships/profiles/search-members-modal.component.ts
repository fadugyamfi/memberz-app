import { Component, Input, OnInit } from '@angular/core';
import { CommonModule, NgClass } from '@angular/common';
import { UntypedFormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { NgSelectModule } from '@ng-select/ng-select';
import { OrganisationGroupType } from '../../../shared/model/api/organisation-group-type';
import { Tag } from '../../../shared/model/api/tag';
import { OrganisationGroupTypeService } from '../../../shared/services/api/organisation-group-type.service';
import { OrganisationAnniversaryService } from '../../../shared/services/api/organisation-anniversary.service';
import { OrganisationMemberCategoryService } from '../../../shared/services/api/organisation-member-category.service';
import { TagService } from '../../../shared/services/api/tag.service';
import { OrganisationService } from '../../../shared/services/api/organisation.service';

interface TagOption {
  value: number;
  label: string;
}

@Component({
  selector: 'app-search-members-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, TranslateModule, NgClass, NgSelectModule],
  styles: [`
    :host ::ng-deep .ng-select.ng-select-multiple .ng-select-container .ng-value-container .ng-placeholder {
      margin-top: 3px;
    }
  `],
  template: `
  <form (submit)="onSubmit($event)" class="form form-horizontal theme-form" [formGroup]="form">
    <div class="modal-header">
      <h4 class="modal-title" id="modal-basic-title">
        {{ 'Search Profiles' | translate }}
      </h4>
      <button type="button" class="btn-close" aria-label="Close" (click)="activeModal.dismiss('close')"></button>
    </div>
    <div class="modal-body">
      <div class="form-group row">
        <label class="col-sm-4 col-form-label">{{ 'Member Category' | translate }}</label>
        <div class="col-sm-8">
          <select class="form-select" formControlName="organisation_member_category_id">
            <option value="">{{ 'Select Category' | translate }}</option>
            @for (category of categories; track category) {
              <option [value]="category.id">{{ category.name }}</option>
            }
          </select>
        </div>
      </div>

      <!-- TAGS -->
      <div class="form-group row">
        <label class="col-sm-4 col-form-label">{{ 'Tags' | translate }}</label>
        <div class="col-sm-8">
          <ng-select
            formControlName="tag_ids"
            [items]="tagOptions"
            bindLabel="label"
            bindValue="value"
            [multiple]="true"
            [closeOnSelect]="false"
            [placeholder]="'Select tags' | translate">
          </ng-select>
        </div>
      </div>

      <!-- GROUPS -->
      <div class="form-group row">
        <label class="col-sm-4 col-form-label">{{ 'Belongs To Group' | translate }}</label>
        <div class="col-sm-4">
          <select class="form-select" formControlName="organisation_group_type_id" (change)="setSelectedGroupType($event.target.value)">
            <option value="">{{ 'Select Group Type' | translate }}</option>
            @for (type of groupTypeService.getItems(); track type) {
              <option [value]="type.id">{{ type.name }}</option>
            }
          </select>
        </div>
        <div class="col-sm-4">
          <select class="form-select" formControlName="organisation_group_id">
            <option value="">{{ 'Select Group' | translate }}</option>
            @for (group of selectedGroupType?.organisation_groups; track group) {
              <option [value]="group.id">{{ group.name }}</option>
            }
          </select>
        </div>
      </div>

      <div class="form-group row">
        <label class="col-sm-4 col-form-label">{{ 'Membership No' | translate }}</label>
        <div class="col-sm-8">
          <input type="text" class="form-control" placeholder="e.g. A/195" formControlName="organisation_no" />
        </div>
      </div>

      <div class="form-group row">
        <label class="col-sm-4 col-form-label">{{ 'First Name' | translate }}</label>
        <div class="col-sm-8">
          <input type="text" class="form-control" placeholder="e.g. Frank" formControlName="first_name_like" />
        </div>
      </div>

      <div class="form-group row">
        <label class="col-sm-4 col-form-label">{{ 'Last Name' | translate }}</label>
        <div class="col-sm-8">
          <input type="text" class="form-control" placeholder="e.g. Jones" formControlName="last_name_like" />
        </div>
      </div>

      <div class="form-group row">
        <label class="col-sm-4 col-form-label">{{ 'Email' | translate }}</label>
        <div class="col-sm-8">
          <input type="email" class="form-control" placeholder="e.g. joe@mail.com" formControlName="email_like" />
        </div>
      </div>

      <div class="form-group row">
        <label class="col-sm-4 col-form-label">{{ 'Mobile Number' | translate }}</label>
        <div class="col-sm-8">
          <input type="email" class="form-control" placeholder="e.g. 0245000000" formControlName="mobile_number_like" />
        </div>
      </div>

      <div class="form-group row">
        <label class="col-sm-4 col-form-label">{{ 'Added Between' | translate }}</label>
        <div class="col-sm-4">
          <input type="date" class="form-control" placeholder="Start Date" title="Start Date" formControlName="created_gte" />
        </div>
        <div class="col-sm-4">
          <input type="date" class="form-control" placeholder="End Date" title="End Date" formControlName="created_lte" />
        </div>
      </div>

      <section class="advanced-search animated fadeIn" [ngClass]="{ hidden: !showAdvanced }">
        <hr />
        <div class="form-group row">
          <label class="col-sm-4 col-form-label">{{ 'Birth Date Between' | translate }}</label>
          <div class="col-sm-3">
            <input type="date" min="0" max="130" class="form-control" formControlName="dob_gte" placeholder="{{ 'Min' | translate }}" />
          </div>
          <div class="col-sm-2">
            <span class="form-control border-0 text-center">{{ 'and' | translate }}</span>
          </div>
            <div class="col-sm-3">
              <input type="date" min="0" max="130" class="form-control" formControlName="dob_lte" placeholder="{{ 'Max' | translate }}" />
            </div>
        </div>

        <div class="form-group row">
          <label class="col-sm-4 col-form-label">{{ 'Birth Day Of Week' | translate }}</label>
          <div class="col-sm-8">
            <select class="form-select" formControlName="dayname">
              <option value="">{{ 'Select Day of Week' | translate }}</option>
              <option value="Monday">{{ 'Monday' | translate }}</option>
              <option value="Tuesday">{{ 'Tuesday' | translate }}</option>
              <option value="Wednesday">{{ 'Wednesday' | translate }}</option>
              <option value="Thursday">{{ 'Thursday' | translate }}</option>
              <option value="Friday">{{ 'Friday' | translate }}</option>
              <option value="Saturday">{{ 'Saturday' | translate }}</option>
              <option value="Sunday">{{ 'Sunday' | translate }}</option>
            </select>
          </div>
        </div>

        <div class="form-group row">
          <label class="col-sm-4 col-form-label">{{ 'Birth Month' | translate }}</label>
          <div class="col-sm-8">
            <select class="form-select" formControlName="monthname">
              <option value="">{{ 'Select Month' | translate }}</option>
              <option value="January">{{ 'January' | translate }}</option>
              <option value="February">{{ 'February' | translate }}</option>
              <option value="March">{{ 'March' | translate }}</option>
              <option value="April">{{ 'April' | translate }}</option>
              <option value="May">{{ 'May' | translate }}</option>
              <option value="June">{{ 'June' | translate }}</option>
              <option value="July">{{ 'July' | translate }}</option>
              <option value="August">{{ 'August' | translate }}</option>
              <option value="September">{{ 'September' | translate }}</option>
              <option value="October">{{ 'October' | translate }}</option>
              <option value="November">{{ 'November' | translate }}</option>
              <option value="December">{{ 'December' | translate }}</option>
            </select>
          </div>
        </div>

        <div class="form-group row">
          <label class="col-sm-4 col-form-label">{{ 'Age Between' | translate }}</label>
          <div class="col-sm-3">
            <input type="number" min="0" max="130" class="form-control" formControlName="age_gte" placeholder="{{ 'Min' | translate }}" />
          </div>
          <div class="col-sm-2">
            <span class="form-control border-0 text-center">{{ 'and' | translate }}</span>
          </div>
          <div class="col-sm-3">
            <input type="number" min="0" max="130" class="form-control" formControlName="age_lte" placeholder="{{ 'Max' | translate }}" />
          </div>
        </div>

        <div class="form-group row">
          <label class="col-sm-4 col-form-label">{{ 'Gender' | translate }}</label>
          <div class="col-sm-8">
            <select class="form-select" formControlName="gender">
              <option value="">{{ 'Select Gender' | translate }}</option>
              <option value="Male">{{ 'Male' | translate }}</option>
              <option value="Female">{{ 'Female' | translate }}</option>
            </select>
          </div>
        </div>

        <div class="form-group row">
          <label class="col-sm-4 col-form-label">{{ 'Marital Status' | translate }}</label>
          <div class="col-sm-8">
            <select class="form-select" formControlName="marital_status">
              <option value="">{{ 'Select Status' | translate }}</option>
              <option value="single">{{ 'Single' | translate }}</option>
              <option value="married">{{ 'Married' | translate }}</option>
              <option value="separated">{{ 'Separated' | translate }}</option>
              <option value="widowed">{{ 'Widowed' | translate }}</option>
              <option value="cohabiting">{{ 'Co-Habiting' | translate }}</option>
            </select>
          </div>
        </div>

        <div class="form-group row">
          <label class="col-sm-4 col-form-label">{{ 'Occupation' | translate }}</label>
          <div class="col-sm-8">
            <input type="text" class="form-control" formControlName="occupation_like" placeholder="e.g. Trader" />
          </div>
        </div>

        <div class="form-group row">
          <label class="col-sm-4 col-form-label">{{ 'Place of Work' | translate }}</label>
          <div class="col-sm-8">
            <input type="text" class="form-control" formControlName="business_name_like" placeholder="e.g. Job Name" />
          </div>
        </div>

        <!-- ANNIVERSARIES -->
        <div class="form-group row">
          <label class="col-sm-4 col-form-label">{{ 'Has Anniversary' | translate }}</label>
          <div class="col-sm-8 m-b-10">
            <select class="form-select" formControlName="organisation_anniversary_id">
              <option value="">{{ 'Select Anniversary' | translate }}</option>
              @for (type of anniversaryService.getItems(); track type) {
                <option [value]="type.id">{{ type.name }}</option>
              }
            </select>
          </div>
          <div class="col-sm-3 offset-sm-4">
            <input type="date" class="form-control" formControlName="anniversary_start_date" placeholder="YYYY-MM-DD" />
          </div>
          <div class="col-sm-2">
            <span class="form-control border-0 text-center">{{ 'and' | translate }}</span>
          </div>
          <div class="col-sm-3">
            <input type="date" class="form-control" formControlName="anniversary_end_date" placeholder="YYYY-MM-DD" />
          </div>
        </div>
      </section>
    </div>
    <div class="modal-footer justify-content-none">
        <div class="row w-100">
            <div class="col-12 col-lg-4 mb-2 mb-lg-0">
                <button type="button" class="btn btn-outline-secondary" (click)="toggleAdvanced()">
                    <i class="fa fa-list"></i> {{ 'Advanced' | translate }}
                </button>
            </div>

            <div class="col-12 col-lg-8 text-start text-lg-end">
                <button type="submit" class="btn btn-primary me-2">
                    <i class="fa fa-search"></i> {{ 'Search' | translate }}
                </button>
                <button type="reset" class="btn btn-outline-info me-2" (click)="form.reset()">{{ 'Clear' | translate }}</button>
                <button type="button" class="btn btn-outline-danger" (click)="activeModal.dismiss('cancel')">{{ 'Cancel' | translate }}</button>
            </div>
        </div>
    </div>
  </form>
  `
})
export class SearchMembersModalComponent implements OnInit {
  @Input() form!: UntypedFormGroup;
  @Input() selectedGroupType?: OrganisationGroupType;
  @Input() showAdvanced = false;

  public tagOptions: TagOption[] = [];

  constructor(
    public activeModal: NgbActiveModal,
    public groupTypeService: OrganisationGroupTypeService,
    public anniversaryService: OrganisationAnniversaryService,
    public organisationMemberCategoryService: OrganisationMemberCategoryService,
    public tagService: TagService,
    public organisationService: OrganisationService
  ) {}

  ngOnInit() {
    // Seed from the root-scoped TagService (already filled by the parent page
    // or a previous open) so previously selected tags have labels on first render.
    this.tagOptions = this.toOptions(this.tagService.getItems());
    this.loadTags();
  }

  loadTags(): void {
    this.tagService.findMembershipTags(this.organisationService.getActiveOrganisation()?.id).subscribe((tags) => {
      this.tagOptions = this.toOptions(tags);
    });
  }

  private toOptions(tags: Tag[]): TagOption[] {
    return tags.map(tag => ({ value: tag.id, label: this.tagLabel(tag) }));
  }

  onSubmit(e: Event) {
    e.preventDefault();
    this.activeModal.close(this.form.value);
  }

  toggleAdvanced() {
    this.showAdvanced = !this.showAdvanced;
  }

  get categories() {
    return this.organisationMemberCategoryService.getItems();
  }

  private tagLabel(tag: Tag): string {
    if (typeof tag.name === 'string') {
      return tag.name;
    }

    const names = tag.name as Record<string, string>;
    return names?.['en'] || Object.values(names || {})[0] || String(tag.slug || '');
  }

  setSelectedGroupType(groupTypeId: string) {
    const groupTypes = this.groupTypeService.getItems();
    const groupType = groupTypes.find((groupType) => groupType.id === parseInt(groupTypeId, 10));
    this.selectedGroupType = groupType ? groupType : undefined;
    this.form.patchValue({ organisation_group_id: '' });
  }
}
