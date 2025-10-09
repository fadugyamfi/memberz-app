import { Component, Input, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import {
  UntypedFormGroup,
  UntypedFormControl,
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
        <div class="form-group mb-3">
          <label class="col-12 col-form-label">{{
            "Group Type" | translate
          }}</label>
          <div class="col-12">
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
        </div>

        @if (selectedGroupType) {
            <div class="form-group mb-3">
            <label class="col-12 col-form-label">
                {{ "Select Group(s)" | translate }}
            </label>
            <div class="col-12">
                <select class="form-select" formControlName="organisation_group_id">
                @for (group of selectedGroupType.organisation_groups; track group.id) {
                    <option [value]="group.id">{{ group.name }}</option>
                }
                </select>

                @if (form.get('organisation_group_id')?.touched && form.get('organisation_group_id')?.invalid) {
                    <div class="text-danger mt-1">
                        {{ "Please select at least one group" | translate }}
                    </div>
                }
            </div>
            </div>
        } @if (selectedMembers?.length) {
            <div class="alert alert-info mt-3">
                {{ "You are assigning groups to" | translate }}
                <strong>{{ selectedMembers.length }}</strong>
                {{ "member(s)" | translate }}.
            </div>
        } @if (!selectedGroupType) {
            <div class="alert alert-warning">
                {{ "Please select a group type to see available groups" | translate }}
            </div>
        }
      </div>

      <div class="modal-footer">
        <button
          type="submit"
          class="btn btn-primary"
          [disabled]="form.invalid || !selectedGroupType"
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
    organisation_group_type_id: new UntypedFormControl("", [
      Validators.required,
    ]),
    organisation_group_id: new UntypedFormControl("", [Validators.required]),
  });

  selectedGroupType?: OrganisationGroupType;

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

    // Watch for group type changes to update available groups
    this.form
      .get("organisation_group_type_id")
      ?.valueChanges.subscribe((typeId) => {
        this.selectedGroupType = this.groupTypeService
          .getItems()
          .find((type) => type.id == typeId);
        // Reset group selection when type changes
        this.form.get("organisation_group_ids")?.setValue('');
      });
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

    const selectedGroupId = this.form.value.organisation_group_id;
    const groupNames =
      this.selectedGroupType?.organisation_groups
        ?.filter((g: OrganisationGroup) => g.id === selectedGroupId)
        .map((g: OrganisationGroup) => g.name)
        .join(", ") || "";

    Swal.fire({
      title: this.translate.instant("Confirm Group Assignment"),
      html:
        this.translate.instant(
          "This action will assign the selected members to the following group(s):"
        ) +
        "<br><br><strong>" +
        groupNames +
        "</strong><br><br>" +
        this.translate.instant("Are you sure you want to continue?"),
      icon: "warning",
      confirmButtonText: "Yes",
      showCancelButton: true,
      cancelButtonColor: "#d33",
      cancelButtonText: "No",
    }).then((action) => {
      if (action.value) {
        this.performGroupAssignment(selectedGroupId);
      }
    });
  }

  performGroupAssignment(groupId: number) {
    // Create the update payload for each member
    const organisation_id = this.organisationService.getActiveOrganisation()?.id;

    const updates = this.selectedMembers.map((member) => {
      // Create new group assignments for selected groups
      const newGroupAssignment = new OrganisationMemberGroup({
        organisation_id: organisation_id,
        organisation_member_id: member.id,
        organisation_group_id: groupId,
        organisation_group_type_id: this.selectedGroupType?.id
      });

      return newGroupAssignment;
    });

    Swal.fire(
      this.translate.instant("Assigning Groups"),
      this.translate.instant("Please wait") + " ...",
      "info"
    );
    Swal.showLoading();

    this.organizationMemberGroupService.batchCreate(updates);

    this.form.reset();
    this.activeModal.close("assigned");
  }
}
