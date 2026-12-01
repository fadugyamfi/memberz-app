import { Component, OnInit, AfterViewInit, OnDestroy, viewChild, HostListener } from '@angular/core';
import { OrganisationMemberService } from '../../../shared/services/api/organisation-member.service';
import { OrganisationMember } from '../../../shared/model/api/organisation-member';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbDropdownConfig, NgbDropdownModule, NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';
import { UntypedFormGroup, UntypedFormControl, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { OrganisationMemberCategoryService } from '../../../shared/services/api/organisation-member-category.service';
import { OrganisationMemberCategory } from '../../../shared/model/api/organisation-member-category';
import { PageEvent, PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { EventsService } from '../../../shared/services/events.service';
import Swal from 'sweetalert2';
import { StorageService } from '../../../shared/services/storage.service';
import { Subscription } from 'rxjs';
import { OrganisationGroupTypeService } from '../../../shared/services/api/organisation-group-type.service';
import { OrganisationAnniversaryService } from '../../../shared/services/api/organisation-anniversary.service';
import { ExcelService } from '../../../shared/services/excel.service';
import { TranslateService, TranslateModule } from '@ngx-translate/core';
import { PrintService } from '../../../shared/services/print.service';
import { OrganisationGroupType } from '../../../shared/model/api/organisation-group-type';
import moment from 'moment';
import { NgClass, CurrencyPipe, DatePipe, TitleCasePipe } from '@angular/common';
import { PrintContentDirective } from '../../../shared/directives/print-content.directive';
import { MembershipCardComponent, MembershipCardLayout } from '../../../shared/components/profile-view/membership-card/membership-card.component';
import { ProfileImageComponent } from '../../../shared/components/profile-view/profile-image/profile-image.component';
import { OrganisationService } from '../../../shared/services/api/organisation.service';
import { ColumnSelectorModalComponent } from './column-selector-modal.component';
import { OrganisationMemberGroup } from '../../../shared/model/api/organisation-member-group';
import { ChangeCategoryModalComponent } from './change-category-modal.component';
import { SearchMembersModalComponent } from './search-members-modal.component';
import { AssignGroupsModalComponent } from './assign-groups-modal.component';
import { OrganisationAnniversary } from '../../../shared/model/api/organisation-anniversary';
import { OrganisationMemberAnniversary } from '../../../shared/model/api/organisation-member-anniversary';
import { AdminHasPermissionDirective } from '../../../shared/directives/admin-has-permission.directive';
import { ViewProfileDirective } from '../../../shared/directives/view-profile.directive';
import { OrganisationSettingType } from '../../../shared/model/api/organisation-setting-type';
import { OrganisationSettingService } from '../../../shared/services/api/organisation-setting.services';

export interface TableColumn<T> {
  field: keyof T | string | Function;
  header: string;
  selectable?: boolean;
}

export interface TableColumnGroup {
  header: string;
  columns: TableColumn<any>[];
}

@Component({
    selector: 'app-profiles',
    templateUrl: './profiles.component.html',
    styleUrls: ['./profiles.component.scss'],
    providers: [NgbDropdownConfig],
    imports: [
      NgbDropdownModule, NgClass, PrintContentDirective, MembershipCardComponent, 
      ProfileImageComponent, NgbTooltipModule, PaginationComponent, FormsModule, 
      ReactiveFormsModule, CurrencyPipe, DatePipe, TranslateModule, TitleCasePipe,
      ViewProfileDirective, AdminHasPermissionDirective
    ]
})
export class ProfilesComponent implements OnInit, AfterViewInit, OnDestroy {

  // removed inline searchModal template
  // removed inline changeCategoryModal template

  public members: OrganisationMember[] = [];
  public categories: OrganisationMemberCategory[] = [];
  public searchForm: UntypedFormGroup = new UntypedFormGroup({});
  public allSelected = false;

  public cacheDataKey = 'searched_members';
  public cachePagingKey = 'searched_members_paging';
  public cacheOptionsKey = 'searched_members_options';
  public cacheAdvancedToggleKey = 'searched_members_advanced';

  public subscriptions: Subscription[] = [];

  public showAdvanced = false;
  public selectedGroupType?: OrganisationGroupType;
  
  public columnOptions: TableColumnGroup[] = [];

  private defaultColumns: string[] = [
    'member.name', 
    'organisation_no', 
    'organisation_member_category.name', 
    'member.mobile_number', 
    'last_attendance', 
    'last_contribution'
  ];

  public displayedColumns: TableColumn<OrganisationMember>[] = [];

  public screenWidth = window.innerWidth;

  constructor(
    public organisationMemberService: OrganisationMemberService,
    public categoryService: OrganisationMemberCategoryService,
    public router: Router,
    public modalService: NgbModal,
    public dropdownConfig: NgbDropdownConfig,
    public events: EventsService,
    public storage: StorageService,
    public groupTypeService: OrganisationGroupTypeService,
    public anniversaryService: OrganisationAnniversaryService,
    public excelService: ExcelService,
    public organisationSettingService: OrganisationSettingService,
    public translate: TranslateService,
    public printService: PrintService,
    public route: ActivatedRoute,
    public organisationService: OrganisationService
  ) {
    dropdownConfig.placement = 'bottom';
    dropdownConfig.autoClose = true;
  }

  @HostListener('window:resize', ['$event'])
  onResize(event: Event) {
    this.screenWidth = (event.target as Window).innerWidth;
  }

  ngOnInit() {
    
    this.fetchMemberCategories();
    this.setupSearchForm();
  // change category form now handled in ChangeCategoryModalComponent
    this.setupEvents();
    this.fetchGroupTypes();
    this.fetchAnniversaryTypes();
    
    if (this.route.snapshot.data['printing']) {
      this.loadMemberships(this.printService.params);
    }

    this.setInitialDisplayColumns();
  }

  ngAfterViewInit() {
    // Arriving via ?add=1 (e.g. dashboard "Add Member"): open the add flyout and
    // drop the param so a refresh doesn't reopen it.
    const adding = this.route.snapshot.queryParamMap.has('add');

    if (adding) {
      setTimeout(() => {
        this.addProfile();
        this.router.navigate([], { relativeTo: this.route, queryParams: { add: null }, queryParamsHandling: 'merge', replaceUrl: true });
      });
    }

    if (this.storage.isValid(this.cacheDataKey)) {
      setTimeout(() => this.loadDataFromCache())
    } else if (!adding) {
      this.showSearchModal();
    }
  }

  ngOnDestroy() {
    // Hide the bulk actions bar when leaving the page
    this.organisationMemberService.clearSelections();
    this.removeEvents();
    this.subscriptions.forEach((sub) => sub.unsubscribe());
  }

  get activeOrganisation() {
    return this.organisationService.getActiveOrganisation();
  }

  getOrganisationColumnsCacheKey() {
    const organisation = this.organisationService.getActiveOrganisation();
    return organisation ? `organisation_member_profiles_columns_${organisation.id}` : 'organisation_member_profiles_columns';
  }

  getCategoryBadgeClass(category: OrganisationMemberCategory | undefined): string {
    if (!category) {
      return 'bg-secondary';
    } 

    if( category.default ) {
      return 'bg-primary text-white fw-normal'; // Badge class for default category
    }

    return 'bg-light text-dark'; // Default badge class for categories
  }

  setInitialDisplayColumns() {
    const cacheKey = this.getOrganisationColumnsCacheKey();
    this.columnOptions = this.buildColumnGroups();

    if (this.storage.isValid(cacheKey)) {
      const cols = this.storage.get(cacheKey) as string[];
      this.displayedColumns = this.buildColumnGroups()
        .map(g => g.columns).flat()
        .filter(col => cols.includes(col.field as string));

      this.storage.untrack(cacheKey);
    } 
    
    else {      
      this.displayedColumns = this.columnOptions
        .map(g => g.columns)
        .flat()
        .filter(col => this.defaultColumns.includes(col.field as string));
    }
  }

  buildColumnGroups() {
    const groups: TableColumnGroup[] = [
      {
        header: 'Personal Info',
        columns: [
          { field: 'member.name', header: 'Name', selectable: false },
          { field: 'organisation_no', header: 'Membership No.', selectable: false },
          { field: 'organisation_member_category.name', header: 'Category' },
          { field: 'member.email', header: 'Email' },
          { field: 'member.mobile_number', header: 'Phone Number' },
          { field: 'member.dob', header: 'Date of Birth' },
          { field: 'member.gender', header: 'Gender' },
          { field: 'member.marital_status', header: 'Marital Status' },
          { field: 'member.occupation', header: 'Occupation' },
          { field: 'member.business_name', header: 'Place of Work' },
          { field: 'member.age', header: 'Age' },
          { field: 'member.nationality', header: 'Nationality' },
          { field: 'member.place_of_birth', header: 'Place of Birth' },
          { field: 'last_attendance', header: 'Last Attended On' },
          { field: 'last_contribution', header: 'Last Payment Date' }
        ]
      },
    ];

    // Add a new group for organisation groups if any group types exist
    if (this.groupTypeService.getItems().length) {
      const columns = this.groupTypeService.getItems().map(type => {
        return {
          field: `organisation_group.${type.id}.name`,
          header: type.name
        };
      });

      groups.push({
        header: 'Groups',
        columns
      });
    }

    // Add a new group for organisation anniversaries if any anniversary types exist
    if (this.anniversaryService.getItems().length) {
      const columns = this.anniversaryService.getItems().map(type => {
        return {
          field: `organisation_anniversary.${type.id}.name`,
          header: type.name
        };
      });

      groups.push({
        header: 'Anniversaries',
        columns
      });
    }

    // Add custom attributes as a separate group
    const orgSettings = this.organisationSettingService.getOrganisationSettings();

    if( orgSettings && orgSettings.length > 0 ) {
      const customFieldSettings = orgSettings.find((setting: any) => setting.organisation_setting_type_id ===  OrganisationSettingType.CUSTOM_FIELDS);
      const customFields = customFieldSettings ? JSON.parse(customFieldSettings.value) : [];
      
      if (customFields.length) {
        const columns = customFields.map((field: any) => {
          return {
            field: `custom_attributes.${field.name}`,
            header: field.label || this.translate.instant(field.name.replaceAll('_', ' ')),
            type: field.type
          };
        });
        groups.push({
          header: 'Custom Attributes',
          columns
        });
      }
    }

    return groups;
  }

  /**
   * Loads the list of member categories to display on the form
   */
  fetchMemberCategories() {
    const sub = this.categoryService.getAll({
      active: 1, limit: '100', sort: 'default:desc,name:asc'
    }).subscribe((categories: OrganisationMemberCategory[]) => {
      this.categories = categories;
    });

    this.subscriptions.push(sub);
  }

  /**
   * Load all available groups
   */
  fetchGroupTypes() {
    const sub = this.groupTypeService.getAll({
      contain: ['organisation_groups'].join(),
      limit: 100
    }).subscribe(() => {
      if (this.searchForm.value.organisation_group_type_id) {
        this.setSelectedGroupType(this.searchForm.value.organisation_group_type_id);
      }
    });

    this.subscriptions.push(sub);
  }

  fetchAnniversaryTypes() {
    const sub = this.anniversaryService.getAll({ limit: 100 }).subscribe();
    this.subscriptions.push(sub);
  }

  loadDataFromCache() {
    this.members = this.storage.get(this.cacheDataKey).map((data: any) => new OrganisationMember(data));
    this.organisationMemberService.results = this.members;
    this.organisationMemberService.pagination.next(this.storage.get(this.cachePagingKey));
    this.searchForm.patchValue(this.storage.get(this.cacheOptionsKey));
    this.showAdvanced = this.storage.get(this.cacheAdvancedToggleKey);
  }

  clearCacheData() {
    this.storage.remove(this.cacheDataKey);
    this.storage.remove(this.cachePagingKey);
    this.storage.remove(this.cacheOptionsKey);
    this.storage.remove(this.cacheAdvancedToggleKey);
  }

  storeCacheData() {
    const duration = 10;
    const unit = 'minutes';
    this.storage.set(this.cacheDataKey, this.members, duration, unit);
    this.storage.set(this.cacheOptionsKey, this.searchForm.value, duration, unit);
    this.storage.set(this.cachePagingKey, this.organisationMemberService.pagingMeta, duration, unit);
    this.storage.set(this.cacheAdvancedToggleKey, this.showAdvanced, duration, unit);
  }

  /**
   * Loads the list of members from the backend
   *
   * @param options Configuration options
   * @param page Page number
   * @param limit Total records to load
   */
  loadMemberships(options: object, page = 1, limit = 15) {
    this.members = [];
    this.clearCacheData();

    options = Object.assign({}, this.withJoinedTagIds(options), {
      contain: [
        'organisation_member_group.organisation_group',
        'organisation_member_anniversary.organisation_anniversary',
      ].join()
    });

    const sub = this.organisationMemberService.findMembers(options, page, limit).subscribe((members: OrganisationMember[]) => {
      this.members = members;
      this.storeCacheData();
      this.allSelected = false;
    });

    this.subscriptions.push(sub);
  }

  /**
   * The backend expects `tag_ids` as a comma-separated string ("1,2"), while
   * the search form (and select2) work with an array of ids so the modal can
   * round-trip the selection like any other filter.
   */
  private withJoinedTagIds(options: any) {
    return Object.assign({}, options, {
      tag_ids: Array.isArray(options?.tag_ids) ? options.tag_ids.join() : options?.tag_ids
    });
  }

  /**
   * Returns true if data has been loaded from the search
   */
  dataAvailable() {
    return this.members && this.members.length > 0;
  }

  /**
   * Returns true if no data is available
   */
  emptyDataset() {
    return this.members && this.members.length === 0;
  }

  /**
   * Sets the member profile to view and navigates to the details page
   *
   * @param profile OrganisationMember
   */
  viewProfile(profile: OrganisationMember) {
    this.organisationMemberService.setSelectedModel(profile);
    this.router.navigate(['/organisation/memberships/view', profile.id]);
  }

  /**
   * Sets the member profile to edit and navigates to the editor page
   */
  editProfile(profile: OrganisationMember) {
    this.organisationMemberService.setSelectedModel(profile);
    this.router.navigate(['/organisation/memberships/edit', profile.id]);
  }

  /**
   * Sets up the search form group and validations
   */
  setupSearchForm() {
    this.searchForm = new UntypedFormGroup({
      organisation_member_category_id: new UntypedFormControl(''),
      organisation_no: new UntypedFormControl(''),
      first_name_like: new UntypedFormControl(),
      last_name_like: new UntypedFormControl(),
      email_like: new UntypedFormControl(),
      mobile_number_like: new UntypedFormControl(),
      created_gte: new UntypedFormControl(),
      created_lte: new UntypedFormControl(),

      // advanced options
      dob_gte: new UntypedFormControl(''),
      dob_lte: new UntypedFormControl(''),
      gender: new UntypedFormControl(''),
      marital_status: new UntypedFormControl(''),
      dayname: new UntypedFormControl(''),
      monthname: new UntypedFormControl(''),
      age_gte: new UntypedFormControl('', [Validators.min(0), Validators.max(150)]),
      age_lte: new UntypedFormControl('', [Validators.min(0), Validators.max(150)]),
      occupation_like: new UntypedFormControl(''),
      business_name_like: new UntypedFormControl(''),
      organisation_group_type_id: new UntypedFormControl(''),
      organisation_group_id: new UntypedFormControl(''),
      organisation_anniversary_id: new UntypedFormControl(''),
      anniversary_start_date: new UntypedFormControl(''),
      anniversary_end_date: new UntypedFormControl(''),
      tag_ids: new UntypedFormControl([])
    });

    this.searchForm.valueChanges.subscribe(values => {
      this.setSelectedGroupType(values.organisation_group_type_id);
    });
  }

  /**
   * Setup listeners for model changes
   */
  setupEvents() {
    this.events.on('switching_organisation', () => this.clearCacheData());

    this.events.on('OrganisationMember:updated', () => {
      this.loadMemberships(this.searchForm.value);
    });

    this.events.on('OrganisationMember:deleted', () => {
      Swal.close();
      this.storeCacheData();
    });

    // Refresh an existing result list so a newly added profile shows up
    this.events.on('OrganisationMember:created', () => {
      if (this.dataAvailable()) {
        this.loadMemberships(this.searchForm.value);
      }
    });

    this.events.on('OrganisationGroupType:all:fetched', () => {
      this.setInitialDisplayColumns();
    });

    this.events.on('OrganisationAnniversary:all:fetched', () => {
      this.setInitialDisplayColumns();
    });

    this.events.on('OrganisationMember:selections:cleared', () => {
      this.allSelected = false;
    });
  }

  sortAlpha() {
    this.organisationMemberService.sortedAlpha = true;
    this.loadMemberships(this.searchForm.value);
  }

  sortRecent() {
    this.organisationMemberService.sortedAlpha = false;
    this.loadMemberships(this.searchForm.value);
  }

  /**
   * Remove listeners waiting on model changes
   */
  removeEvents() {
    this.events.off('switching_organisation');
    this.events.off('OrganisationMember:updated');
    this.events.off('OrganisationMember:deleted');
    this.events.off('OrganisationMember:created');
  }

  /**
   * Opens the layout flyout with the profile editor to create a new profile
   */
  addProfile() {
    this.events.trigger('open:membership:flyout:add');
  }

  get showCards(): boolean {
    return this.organisationMemberService.showCards;
  }

  get sortedAlpha(): boolean {
    return this.organisationMemberService.sortedAlpha;
  }

  showCardsView(state: boolean) {
    this.organisationMemberService.showCards = state;
  }

  get cardLayout(): MembershipCardLayout {
    return this.organisationMemberService.cardLayout;
  }

  setCardLayout(layout: MembershipCardLayout) {
    this.organisationMemberService.cardLayout = layout;
  }

  /**
   * Shows the search modal
   */
  showSearchModal() {
    const modalRef = this.modalService.open(SearchMembersModalComponent, { size: 'lg' });
    const instance: any = modalRef.componentInstance;
    instance.form = this.searchForm;
    instance.selectedGroupType = this.selectedGroupType;
    instance.showAdvanced = this.showAdvanced;
    modalRef.result.then((values: any) => {
      if (values) {
        this.loadMemberships(this.searchForm.value);
      }
    }).catch(() => {});
  }

  /**
   * Handles the searching functionality
   *
   * @param e Event
   */
  onSearch(e: Event) {
    e.preventDefault();

    const data = this.searchForm.value;

    this.loadMemberships(data);
    this.modalService.dismissAll();
  }

  /**
   * Handles the pagination events
   *
   * @param event PageEvent
   */
  onPaginate(event: PageEvent) {
    this.loadMemberships(this.searchForm.value, event.page, event.limit);
  }

  /**
   * Toggles the selected state of members on the list
   */
  toggleAllSelected() {
    this.allSelected = !this.allSelected;
    this.members.forEach(profile => profile.selected = this.allSelected);
  }

  toggleSelected(profile: OrganisationMember) {
    profile.selected = !profile.selected;
  }

  /**
   * Returns are list of members selected from the list
   */
  getSelectedMembers(): OrganisationMember[] {
    return this.members.filter(profile => profile.selected);
  }

  /**
   * Returns true f any item in the HTML list is selected
   */
  itemSelected(): boolean {
    return this.members && this.members.some(profile => profile.selected);
  }

  /**
   * Batch delete a select list of member records
   */
  deleteSelected() {
    Swal.fire({
      title: this.translate.instant('Confirm Deletion'),
      text: this.translate.instant('This action will delete the selected members from the database and currently cannot be reverted'),
      icon: 'warning',
      showCancelButton: true,
      cancelButtonColor: '#d33'
    }).then((action) => {
      if (action.value) {
        Swal.fire(
          this.translate.instant('Deleting Selected Profiles'),
          this.translate.instant('Please wait') + ' ...',
          'warning'
        );
        Swal.showLoading();

        const selected = this.getSelectedMembers();

        this.organisationMemberService.batchDelete(selected);
      }
    });
  }

  /**
   * Batch delete a select list of member records
   */
  deleteProfile(profile: OrganisationMember) {
    Swal.fire({
      title: this.translate.instant('Confirm Deletion'),
      text: this.translate.instant('This action will delete this member from the database. This action currently cannot be reverted'),
      icon: 'warning',
      showCancelButton: true,
    }).then((action) => {
      if (action.value) {
        Swal.fire(
          this.translate.instant('Deleting Profile'),
          this.translate.instant('Please wait') + ' ...',
          'info'
        );
        Swal.showLoading();
        this.organisationMemberService.remove(profile);
      }
    });
  }

  /**
   * Opens the change category modal component
   */
  showChangeCategoryModal() {
    const selectedMembers = this.getSelectedMembers();
    if (!selectedMembers.length) { return; }
    const modalRef = this.modalService.open(ChangeCategoryModalComponent, { size: 'md' });
    const instance: any = modalRef.componentInstance;
    instance.categories = this.categories;
    instance.selectedMembers = selectedMembers;
    modalRef.result.then(() => {}).catch(() => {});
  }

  toggleAdvanced() {
    this.showAdvanced = !this.showAdvanced;
  }

  setSelectedGroupType(groupTypeId: number | string) {
    // tslint:disable-next-line: triple-equals
    this.selectedGroupType = this.groupTypeService.getItems().find(type => type.id == groupTypeId);
  }

  exportToExcel(type = "page"): void {

    if (type == 'page') {
      if (this.members.length == 0) {
        return;
      }

      return this.excelService.generateExcel(this.formatMembersDataForExport(this.members), 'members_data');

    }//end if page


    Swal.fire(
      this.translate.instant('Fetching all data'),
      this.translate.instant('Please wait as organisation data is being fetched') + '...',
      'info'
    );
    Swal.showLoading();

    const sub = this.organisationMemberService.findMembers(this.withJoinedTagIds(this.searchForm.value), 1, 99999).subscribe((members: OrganisationMember[]) => {
      this.excelService.generateExcel(this.formatMembersDataForExport(members), 'members_data');
      this.loadMemberships(this.searchForm.value);
    });

    this.subscriptions.push(sub);

  }

  /**
   * Opens modal to allow user select which columns to display
   */
  openColumnSelector() {
    const modalRef = this.modalService.open(ColumnSelectorModalComponent, { size: 'md' });
    const instance: any = modalRef.componentInstance;
    instance.availableColumns = this.columnOptions;
    instance.selectedColumns = this.displayedColumns;
    modalRef.result.then((result: TableColumn<OrganisationMember>[]) => {
      if (Array.isArray(result) && result.length) {
        this.displayedColumns = [...result];
        this.storage.set(this.getOrganisationColumnsCacheKey(), this.displayedColumns.map(c => c.field), 30, 'days');
        this.storage.untrack(this.getOrganisationColumnsCacheKey());
      }
    }).catch(() => {});
  }


  formatMembersDataForExport(members: OrganisationMember[]) {
    const columns = this.displayedColumns || [];

    return members.map((member) => {
      const row: Record<string, any> = {};

      columns.forEach((column) => {
        const header = this.translate.instant(column.header || '') || `${column.field}`;
        row[header] = this.resolveExportColumnValue(member, column);
      });

      return row;
    });
  }

  private resolveExportColumnValue(profile: OrganisationMember, column: TableColumn<OrganisationMember>) {
    const field = typeof column.field === 'string' ? column.field : '';

    if (!field) {
      return typeof column.field === 'function' ? column.field(profile) : 'N/A';
    }

    if (field === 'organisation_no') {
      return profile.organisation_no || 'N/A';
    }

    if (field === 'member.name') {
      return profile.member?.lastThenFirstName() || 'N/A';
    }

    if (field === 'organisation_member_category.name') {
      return profile.organisation_member_category?.name || 'N/A';
    }

    if (field === 'member.email') {
      return profile.member?.email || 'N/A';
    }

    if (field === 'member.mobile_number') {
      return profile.member?.mobile_number || 'N/A';
    }

    if (field === 'member.dob') {
      return profile.member?.dob ? moment(profile.member.dob).format('YYYY-MM-DD') : 'N/A';
    }

    if (field === 'member.age') {
      return profile.member?.age || 'N/A';
    }

    if (field === 'last_attendance') {
      return profile.last_attendance?.created ? moment(profile.last_attendance.created).format('YYYY-MM-DD') : 'N/A';
    }

    if (field === 'last_contribution') {
      if (!this.activeOrganisation?.active_subscription?.canAccessFinance()) {
        return 'N/A';
      }

      return profile.last_contribution?.created ? moment(profile.last_contribution.created).format('YYYY-MM-DD') : 'N/A';
    }

    if (field.includes('member.')) {
      const key = field.split('.')[1];
      return (profile.member as any)?.[key] || 'N/A';
    }

    if (field.includes('organisation_group.')) {
      const groupTypeId = Number(field.split('.')[1]);
      return this.getAssignedGroupName(profile, groupTypeId);
    }

    if (field.includes('organisation_anniversary.')) {
      const anniversaryId = Number(field.split('.')[1]);
      const date = this.getAssignedAnniversaryDate(profile, anniversaryId);
      return date ? moment(date).format('YYYY-MM-DD') : 'N/A';
    }

    if (field.includes('custom_attributes.')) {
      const key = field.split('.')[1];
      const attrs = this.resolveCustomAttributes(profile.custom_attributes);
      return attrs?.[key] ?? 'N/A';
    }

    return 'N/A';
  }

  private resolveCustomAttributes(value: any): Record<string, any> {
    if (!value) {
      return {};
    }

    try {
      return typeof value === 'string' ? JSON.parse(value) : value;
    } catch {
      return {};
    }
  }


  print(): void {
    this.printService.print({
      url: 'memberships/profiles',
      options: {
        title: "List Of Organisation Members Profiles"
      },
      params: Object.assign({}, this.searchForm.value, {
        limit: this.organisationMemberService.pagingMeta.total
      })
    });
  }

  public doPrinting() {
    if (this.route.snapshot.data['printing']) {
      this.printService.onDataReady();
    }
  }

  getAssignedGroupName(profile: OrganisationMember, groupTypeId: number): string {
    const group = profile.organisation_member_group
      .find((ga: OrganisationMemberGroup) => ga.organisation_group?.organisation_group_type_id == groupTypeId);

    return group?.organisation_group?.name || 'N/A';
  }

  getAssignedAnniversaryDate(profile: OrganisationMember, anniversaryId: number): string | null {
    const anniversary = profile.organisation_member_anniversary?.find(
      (aa: OrganisationMemberAnniversary) => aa.organisation_anniversary_id == anniversaryId
    );

    return anniversary?.value || null;
  }
}
