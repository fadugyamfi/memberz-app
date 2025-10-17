import { Component, Input, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import {
  UntypedFormGroup,
  UntypedFormControl,
  UntypedFormArray,
  Validators,
  ReactiveFormsModule,
  FormsModule,
} from "@angular/forms";
import { TranslateModule, TranslateService } from "@ngx-translate/core";
import { NgbActiveModal } from "@ng-bootstrap/ng-bootstrap";
import Swal from "sweetalert2";
import { OrganisationMember } from "../../../shared/model/api/organisation-member";
import { OrganisationMemberService } from "../../../shared/services/api/organisation-member.service";
import { OrganisationGroupTypeService } from "../../../shared/services/api/organisation-group-type.service";
import { OrganisationGroupType } from "../../../shared/model/api/organisation-group-type";
import { OrganisationGroup } from "../../../shared/model/api/organisation-group";
import { OrganisationMemberGroup } from "../../../shared/model/api/organisation-member-group";
import { OrganisationMemberGroupService } from "../../../shared/services/api/organisation-member-group.service";
import { OrganisationService } from "../../../shared/services/api/organisation.service";
import { EventsService } from "../../../shared/services/events.service";

@Component({
  selector: "app-assign-groups-modal",
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, TranslateModule],
  template: `
    <form
      (submit)="onSubmit($event)"
      class="form theme-form"
      [formGroup]="form"
    >
      <div class="modal-header">
        <h4 class="modal-title">
          {{ "Assign Group(s)" | translate }}
        </h4>
        <button
          type="button"
          class="btn-close"
          aria-label="Close"
          (click)="activeModal.dismiss('close')"
        ></button>
      </div>

      <div class="modal-body">
        @for (groupTypeControl of groupTypeSelections.controls; track $index; let i = $index) {
          <div class="card mb-2">
            <div class="card-header px-3 py-2 d-flex justify-content-between align-items-center">
              <h6 class="mb-0">{{ "Group Type " + (i + 1) | translate }}</h6>
              @if (groupTypeSelections.controls.length > 1) {
                <button 
                  type="button"
                  class="btn btn-sm btn-outline-danger"
                  (click)="removeGroupTypeSelection(i)"
                >
                  <i class="fa fa-trash"></i>
                </button>
              }
            </div>
            <div class="card-body px-3 py-2">

              <div class="form-group row" [formGroup]="groupTypeControl">
                <div class="col">
                  <label class="col-form-label">
                    {{ "Group Type" | translate }}
                  </label>
                  <select
                    class="form-select"
                    formControlName="organisation_group_type_id"
                  >
                    <option value="">{{ "Select Group Type" | translate }}</option>
                    @for (type of groupTypeService.getItems(); track type.id) {
                      <option [value]="type.id">{{ type.name }}</option>
                    }
                  </select>
                </div>

                @if (getSelectedGroupType(i)) {
                  <div class="col">
                    <label class="col-form-label">
                      {{ "Select Group" | translate }}
                    </label>
                    <select 
                      class="form-select" 
                      formControlName="organisation_group_id"
                    >
                      @for (group of getSelectedGroupType(i)?.organisation_groups; track group.id) {
                        <option [value]="group.id">{{ group.name }}</option>
                      }
                    </select>

                    @if (groupTypeControl.get('organisation_group_id')?.touched && 
                         groupTypeControl.get('organisation_group_id')?.invalid) {
                      <div class="text-danger mt-1">
                        {{ "Please select at least one group" | translate }}
                      </div>
                    }
                  </div>
                }
              </div>
            </div>
          </div>
        }

        <button
          type="button"
          class="btn btn-outline-primary btn-sm mb-3"
          (click)="addGroupTypeSelection()"
        >
          <i class="fa fa-plus"></i> {{ "Add Another Group Type" | translate }}
        </button>

        @if (selectedMembers?.length) {
          <div class="alert alert-info mt-3">
            {{ "You are assigning groups to" | translate }}
            <strong>{{ selectedMembers.length }}</strong>
            {{ "member(s)" | translate }}.
          </div>
        }

        @if (getTotalSelectedGroups() > 0) {
          <div class="alert alert-success mt-3">
            <strong>{{ getTotalSelectedGroups() }}</strong>
            {{ "group(s) selected across" | translate }}
            <strong>{{ getSelectedGroupTypesCount() }}</strong>
            {{ "group type(s)" | translate }}
          </div>
        }
      </div>

      <div class="modal-footer">
        <button
          type="submit"
          class="btn btn-primary"
          [disabled]="form.invalid || getTotalSelectedGroups() === 0"
        >
          {{ "Assign Groups" | translate }}
        </button>
        
        <button
          type="button"
          class="btn btn-outline-danger"
          (click)="activeModal.dismiss('cancel')"
        >
          {{ "Cancel" | translate }}
        </button>
      </div>
    </form>
  `,
})
export class AssignGroupsModalComponent implements OnInit {
  @Input() selectedMembers: OrganisationMember[] = [];

  form: UntypedFormGroup = new UntypedFormGroup({
    groupTypeSelections: new UntypedFormArray([]),
  });

  get groupTypeSelections(): UntypedFormArray {
    return this.form.get("groupTypeSelections") as UntypedFormArray;
  }

  constructor(
    public activeModal: NgbActiveModal,
    private translate: TranslateService,
    private organisationMemberService: OrganisationMemberService,
    private organizationMemberGroupService: OrganisationMemberGroupService,
    public groupTypeService: OrganisationGroupTypeService,
    public organisationService: OrganisationService,
    public events: EventsService
  ) {}

  ngOnInit() {
    this.setupEvents();
    // Add initial group type selection
    this.addGroupTypeSelection();
  }

  addGroupTypeSelection() {
    const groupTypeGroup = new UntypedFormGroup({
      organisation_group_type_id: new UntypedFormControl("", [
        Validators.required,
      ]),
      organisation_group_id: new UntypedFormControl("", [
        Validators.required
      ]),
    });

    // Watch for group type changes to reset group selection
    groupTypeGroup
      .get("organisation_group_type_id")
      ?.valueChanges.subscribe((typeId) => {
        groupTypeGroup.get("organisation_group_ids")?.setValue([]);
      });

    this.groupTypeSelections.push(groupTypeGroup);
  }

  removeGroupTypeSelection(index: number) {
    if (this.groupTypeSelections.length > 1) {
      this.groupTypeSelections.removeAt(index);
    }
  }

  getSelectedGroupType(index: number): OrganisationGroupType | undefined {
    const control = this.groupTypeSelections.at(index);
    const typeId = control?.get("organisation_group_type_id")?.value;
    if (!typeId) return undefined;
    return this.groupTypeService
      .getItems()
      .find((type) => type.id == typeId);
  }

  getTotalSelectedGroups(): number {
    let total = 0;
    this.groupTypeSelections.controls.forEach((control) => {
      const groupId = control.get("organisation_group_id")?.value || 0;
      total += groupId ? 1 : 0;
    });
    return total;
  }

  getSelectedGroupTypesCount(): number {
    return this.groupTypeSelections.controls.filter((control) => {
      const typeId = control.get("organisation_group_type_id")?.value;
      const groupId = control.get("organisation_group_id")?.value || 0;
      return typeId && groupId;
    }).length;
  }

  minLengthArray(min: number) {
    return (control: any) => {
      if (control.value && control.value.length >= min) {
        return null;
      }
      return { minLengthArray: { valid: false } };
    };
  }

  setupEvents() {
    this.events.on("OrganisationMemberGroup:created", () => {
      Swal.close();
    });
  }

  onSubmit(e: Event) {
    e.preventDefault();

    if (this.form.invalid || !this.selectedMembers?.length) {
      return;
    }

    // Collect all selected groups with their type information
    const allSelectedGroups: Array<{
      typeId: number;
      typeName: string;
      groupId: number;
      groupName: string;
    }> = [];

    this.groupTypeSelections.controls.forEach((control, index) => {
      const groupType = this.getSelectedGroupType(index);
      const groupId = control.get("organisation_group_id")?.value || 0;

      if (groupType && groupId) {
        const group = groupType.organisation_groups?.find((g: OrganisationGroup) => g.id == groupId);
        
        if (group) {
          allSelectedGroups.push({
            typeId: groupType.id!,
            typeName: groupType.name,
            groupId: group.id!,
            groupName: group.name,
          });
        } 
      }
    });

    if (allSelectedGroups.length === 0) {
      return;
    }

    // Build group summary for confirmation dialog
    const groupSummary = allSelectedGroups
      .map((g) => `<li><strong>${g.typeName}</strong>: ${g.groupName}</li>`)
      .join("");

    Swal.fire({
      title: this.translate.instant("Confirm Group Assignment"),
      html:
        this.translate.instant(
          "This action will assign the selected members to the following group(s):"
        ) +
        "<br><br><ul style='text-align: left;'>" +
        groupSummary +
        "</ul><br>" +
        this.translate.instant("Are you sure you want to continue?"),
      icon: "warning",
      confirmButtonText: "Yes",
      showCancelButton: true,
      cancelButtonColor: "#d33",
      cancelButtonText: "No",
    }).then((action) => {
      if (action.value) {
        this.performGroupAssignment(allSelectedGroups);
      }
    });
  }

  performGroupAssignment(
    selectedGroups: Array<{
      typeId: number;
      typeName: string;
      groupId: number;
      groupName: string;
    }>
  ) {
    const organisation_id =
      this.organisationService.getActiveOrganisation()?.id;

    // Create group assignments for each member and each selected group
    const updates: OrganisationMemberGroup[] = [];

    this.selectedMembers.forEach((member) => {
      selectedGroups.forEach((group) => {
        const newGroupAssignment = new OrganisationMemberGroup({
          organisation_id: organisation_id,
          organisation_member_id: member.id,
          organisation_group_id: group.groupId,
          organisation_group_type_id: group.typeId,
        });
        updates.push(newGroupAssignment);
      });
    });

    Swal.fire(
      this.translate.instant("Assigning Groups"),
      this.translate.instant("Please wait") + " ...",
      "info"
    );
    Swal.showLoading();

    this.organizationMemberGroupService.batchCreate(updates);

    this.form.reset();
    // Re-add initial group type selection after reset
    this.groupTypeSelections.clear();
    this.addGroupTypeSelection();
    this.activeModal.close("assigned");
  }
}
