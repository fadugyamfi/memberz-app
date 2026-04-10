import { Component, Input, OnDestroy, OnInit, output, viewChild } from '@angular/core';
import { UntypedFormArray, UntypedFormControl, UntypedFormGroup, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { TranslateService, TranslateModule } from '@ngx-translate/core';
import { Subscription } from 'rxjs';
import Swal from 'sweetalert2';
import { PageEvent, PaginationComponent } from '../../../../shared/components/pagination/pagination.component';
import { OrganisationGroup } from '../../../../shared/model/api/organisation-group';
import { OrganisationGroupType } from '../../../../shared/model/api/organisation-group-type';
import { CurrencyService } from '../../../../shared/services/api/currency.service';
import { OrganisationGroupTypeService } from '../../../../shared/services/api/organisation-group-type.service';
import { OrganisationGroupService } from '../../../../shared/services/api/organisation-group.service';
import { OrganisationService } from '../../../../shared/services/api/organisation.service';
import { EventsService } from '../../../../shared/services/events.service';
import { DecimalPipe } from '@angular/common';
import { LoadingRotateDashedComponent } from '../../../../shared/components/forms/loading-rotate-dashed/loading-rotate-dashed.component';
import { NoDataAvailableComponent } from '../../../../shared/components/forms/no-data-available/no-data-available.component';
import { RouterLink } from '@angular/router';
import { MemberControlComponent } from '../../../../shared/components/forms/member-control/member-control.component';

@Component({
    selector: 'app-groups',
    templateUrl: './groups.component.html',
    styleUrls: ['./groups.component.scss'],
    imports: [
      LoadingRotateDashedComponent, NoDataAvailableComponent, RouterLink, PaginationComponent, 
      FormsModule, ReactiveFormsModule, MemberControlComponent, DecimalPipe, TranslateModule
    ]
})
export class GroupsComponent implements OnInit, OnDestroy {

  private subscriptions: Subscription[] = [];
  private _groupType: OrganisationGroupType | null = null;
  public groups: OrganisationGroup[] = [];
  public isEditMode: boolean = false;

  public editorForm!: UntypedFormGroup;
  readonly editorModal = viewChild<any>('editorModal');
  readonly viewGroupMembers = output<OrganisationGroup>();

  constructor(
    public groupService: OrganisationGroupService,
    public modalService: NgbModal,
    public currencyService: CurrencyService,
    public organisationService: OrganisationService,
    public groupTypeService: OrganisationGroupTypeService,
    public events: EventsService,
    public translate: TranslateService
  ) { }

  ngOnInit() {
    this.setupEvents();
  }

  ngOnDestroy(): void {
    this.removeEvents();
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  loadGroups(page = 1, limit = 10) {
    const sub = this.groupService.getAll({
      organisation_group_type_id: this.groupType?.id,
      count: ['organisationGroupMembers'].join(),
      sort: 'name:asc',
      limit,
      page
    }).subscribe(groups => this.groups = groups);

    this.subscriptions.push(sub);
  }

  groupDataAvailable() {
    return !this.groupService.fetching && this.groups.length > 0;
  }

  noDataAvailable() {
    return !this.groupService.fetching && this.groups.length == 0;
  }

  @Input()
  set groupType(value: OrganisationGroupType | null) {
    this._groupType = value;

    if (value) {
      this.loadGroups();
    }
  }

  get groupType(): OrganisationGroupType | null {
    return this._groupType;
  }

  get groupsArray(): UntypedFormArray {
    return (this.editorForm.controls.groups as UntypedFormArray);
  }

  getLeadersArray(groupIndex: number): UntypedFormArray {
    const groupControl = this.groupsArray.at(groupIndex) as UntypedFormGroup;
    return groupControl.controls.organisation_group_leaders as UntypedFormArray;
  }

  onPaginate(event: PageEvent) {
    this.loadGroups(event.page, event.limit);
  }

  setupEditorForm() {
    this.editorForm = new UntypedFormGroup({
      organisation_group_type_id: new UntypedFormControl(this.groupType?.id, this.isEditMode ? [] : [Validators.required]),
      groups: new UntypedFormArray([this.createGroupFormGroup()])
    });
  }

  createGroupFormGroup() {
    return new UntypedFormGroup({
      id: new UntypedFormControl(),
      organisation_id: new UntypedFormControl(this.organisationService.getActiveOrganisation()?.id),
      organisation_group_type_id: new UntypedFormControl(this.groupType?.id, this.isEditMode ? [Validators.required] : []),
      name: new UntypedFormControl('', Validators.required),
      organisation_group_leaders: new UntypedFormArray([this.createLeaderFormGroup()])
    });
  }

  createLeaderFormGroup() {
    return new UntypedFormGroup({
      id: new UntypedFormControl(''),
      organisation_id: new UntypedFormControl(this.organisationService.getActiveOrganisation()?.id),
      organisation_member_id: new UntypedFormControl(''),
      role: new UntypedFormControl('')
    });
  }

  addGroup() {
    this.groupsArray.push(this.createGroupFormGroup());
  }

  removeGroup(index: number) {
    this.groupsArray.removeAt(index);
    
    if (this.groupsArray.length === 0) {
      this.addGroup();
    }
  }

  addLeaderGroup(groupIndex: number) {
    const leadersArray = this.getLeadersArray(groupIndex);
    leadersArray.push(this.createLeaderFormGroup());
  }

  removeLeaderGroup(groupIndex: number, leaderIndex: number) {
    const leadersArray = this.getLeadersArray(groupIndex);
    leadersArray.removeAt(leaderIndex);

    if (leadersArray.length === 0) {
      this.addLeaderGroup(groupIndex);
    }
  }

  /**
   * Show editor modal for adding or editing groups
   */
  showEditorModal(group: OrganisationGroup | null = null) {
    this.isEditMode = !!group;
    this.setupEditorForm();

    if (group) {
      // Edit mode - single group
      const groupData = {
        ...group,
        organisation_group_type_id: group.organisation_group_type_id
      };

      // Add additional leader form groups if needed
      const leadersCount = group.organisation_group_leaders?.length || 0;
      for (let i = 1; i < leadersCount; i++) {
        this.addLeaderGroup(0);
      }

      // Patch the first (and only) group in edit mode
      this.groupsArray.at(0).patchValue(groupData);
    }

    this.modalService.open(this.editorModal(), { size: 'lg' });
  }

  /**
   * Handle form submission
   */
  onSubmit(e: Event) {
    e.preventDefault();

    if (!this.editorForm.valid) {
      return;
    }

    if (this.isEditMode) {
      // Edit mode - update single group
      const groupData = this.groupsArray.at(0).value;
      groupData.organisation_group_type_id = groupData.organisation_group_type_id || this.editorForm.value.organisation_group_type_id;
      const group = new OrganisationGroup(groupData);
      return this.groupService.update(group);
    } else {
      // Add mode - create multiple groups
      const groupsData = this.groupsArray.value;
      const groupTypeId = this.editorForm.value.organisation_group_type_id;
      
      // Create all groups
      groupsData.forEach((groupData: any) => {
        groupData.organisation_group_type_id = groupTypeId;
        const group = new OrganisationGroup(groupData);
        this.groupService.create(group);
      });
    }
  }

  /**
   * Setup listeners for model changes
   */
  setupEvents() {
    this.events.on('OrganisationGroup:created', () => {
      this.modalService.dismissAll();
      this.loadGroups();
    });
    this.events.on('OrganisationGroup:updated', () => {
      this.modalService.dismissAll();
      this.loadGroups();
    });
    this.events.on('OrganisationGroup:deleted', () => {
      Swal.close();
      this.loadGroups();
    });
  }

  /**
   * Removes event listeners
   */
  removeEvents() {
    this.events.off('OrganisationGroup:created');
    this.events.off('OrganisationGroup:updated');
    this.events.off('OrganisationGroup:deleted');
  }

  /**
   * Delete group record
   */
  deleteGroup(group: OrganisationGroup) {
    Swal.fire({
      title: this.translate.instant('Confirm Deletion'),
      text: this.translate.instant(`This action will delete record from the database. This action currently cannot be reverted`, { name: group.name }),
      icon: 'warning',
      showCancelButton: true,
    }).then((action) => {
      if (action.value) {
        Swal.fire(
          this.translate.instant('Deleting Group'),
          this.translate.instant('Please wait') + ' ...',
          'error'
        );
        Swal.showLoading();
        this.groupService.remove(group);
      }
    });
  }

  viewMembers(group: OrganisationGroup) {
    this.viewGroupMembers.emit(group);
  }
}