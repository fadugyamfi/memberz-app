import { Component, OnDestroy, viewChild } from '@angular/core';
import { OrganisationBranchService } from '../../../shared/services/api/organisation-branch.service';
import { Subscription } from 'rxjs';
import { OrganisationBranch } from '../../../shared/model/api/organisation-branch';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { NgbDropdownModule } from '@ng-bootstrap/ng-bootstrap';
import { TranslateService, TranslateModule } from '@ngx-translate/core';
import { EventsService } from '../../../shared/services/events.service';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { LoadingRotateDashedComponent } from '../../../shared/components/forms/loading-rotate-dashed/loading-rotate-dashed.component';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import Swal from 'sweetalert2';
import { BranchEditorComponent } from './components/branch-editor/branch-editor.component';
import { ExcelService } from '../../../shared/services/excel.service';
import { BranchGridViewComponent } from './components/branch-grid-view/branch-grid-view.component';
import { BranchTableViewComponent } from './components/branch-table-view/branch-table-view.component';

type BranchViewMode = 'grid' | 'table';
type BranchSortOption = 'name' | 'members' | 'contributions';

@Component({
    selector: 'app-branch-list',
    templateUrl: './branch-list.component.html',
    styleUrl: './branch-list.component.scss',
    imports: [
      BranchGridViewComponent,
      BranchTableViewComponent,
      BranchEditorComponent,
        LoadingRotateDashedComponent,
        PaginationComponent,
        FormsModule,
        ReactiveFormsModule,
        NgbDropdownModule,
        TranslateModule,
    ]
})
export class BranchListComponent implements OnDestroy {

  readonly branchEditor = viewChild(BranchEditorComponent);

  public branches: OrganisationBranch[] = [];
  public searchTerm = new FormControl('');
  public viewMode: BranchViewMode = 'table';
  public sortBy: BranchSortOption = 'name';
  private subscriptions: Subscription[] = [];

  public constructor(
    public branchService: OrganisationBranchService,
    public events: EventsService,
    public modalService: NgbModal,
    public excelService: ExcelService,
    public translate: TranslateService,
  ) {

  }

  get rowOffset(): number {
    return Number(this.branchService?.pagingMeta?.from || 1);
  }

  get displayedBranches(): OrganisationBranch[] {
    const branches = [...this.filteredBranches];

    if (this.sortBy === 'members') {
      return branches.sort((a, b) => this.getMembershipCount(b) - this.getMembershipCount(a));
    }

    if (this.sortBy === 'contributions') {
      return branches.sort((a, b) => this.getContributionsTotal(b) - this.getContributionsTotal(a));
    }

    return branches.sort((a, b) => this.getBranchName(a).localeCompare(this.getBranchName(b)));
  }

  get filteredBranches(): OrganisationBranch[] {
    const term = (this.searchTerm.value || '').toLowerCase().trim();
    if (!term) return this.branches;

    return this.branches.filter(branch => {
      const branchData = (branch as any)?.branch || branch.branch_organisation;
      const branchName = (branch?.name || branchData?.name || '').toLowerCase();
      const location = (branch?.location || '').toLowerCase();
      const contacts = Array.isArray((branch as any)?.contacts) ? (branch as any).contacts : [branch?.primary_contact];
      const contactText = contacts
        .filter(Boolean)
        .map((contact: any) => {
          if (typeof contact?.name === 'function') {
            return contact.name();
          }

          return contact?.name || contact?.full_name || [contact?.first_name, contact?.last_name].filter(Boolean).join(' ');
        })
        .join(' ')
        .toLowerCase();

      return branchName.includes(term) || location.includes(term) || contactText.includes(term);
    });
  }

  public ngOnInit() {
    this.fetchBranches();
    this.setupEvents();
  }

  public ngOnDestroy() {
    this.subscriptions.forEach(s => s.unsubscribe());
  }

  public fetchBranches(page = 0, limit = 15) {
    const sub = this.branchService.getAll({ page, limit, contain: 'contacts' }).subscribe(branches => {
      this.branches = branches;
    });
    this.subscriptions.push(sub);
  }

  public showEditorModal(branch?: OrganisationBranch) {
    if (this.branchEditor()) {
      this.branchEditor()!.branch = branch;
      this.branchEditor()!.ngOnChanges();
      this.branchEditor()!.openModal();
    }
  }

  public setupEvents() {
    this.events.on('OrganisationBranch:created', () => {
      if (this.branchEditor()) {
        this.branchEditor()!.hideModal();
      }
      this.fetchBranches();
    });

    this.events.on('OrganisationBranch:updated', () => {
      if (this.branchEditor()) {
        this.branchEditor()!.hideModal();
      }
      this.fetchBranches();
    });

    this.events.on('OrganisationBranch:deleted', () => {
      Swal.close();
      this.fetchBranches();
    });
  }
  
  
  /**
   * Clears the search filter
   */
  clearSearch() {
    this.searchTerm.setValue('');
  }

  setViewMode(mode: BranchViewMode) {
    this.viewMode = mode;
  }

  setSortBy(option: BranchSortOption) {
    this.sortBy = option;
  }

  exportAsCsv() {
    const rows = this.getExportRows();

    if (!rows.length) {
      return;
    }

    const headers = Object.keys(rows[0]);
    const csvContent = [
      headers.join(','),
      ...rows.map((row) => headers.map((header) => this.escapeCsvValue((row as Record<string, string | number>)[header])).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', `branches_${new Date().getTime()}.csv`);
    link.click();
    URL.revokeObjectURL(link.href);
  }

  exportAsExcel() {
    const rows = this.getExportRows();

    if (!rows.length) {
      return;
    }

    this.excelService.generateExcel(rows, 'branches');
  }

  onEditorSubmitted(branch: OrganisationBranch) {
    if (branch.id) {
      return this.branchService.update(branch);
    }
    return this.branchService.create(branch);
  }

  onEditorDismissed() {
    // Handle modal dismissal if needed
  }

  onPaginate(_event: any) {
    this.fetchBranches(_event.page, _event.limit);
  }

  deleteBranch(branch: OrganisationBranch) {
    Swal.fire({
      title: this.translate.instant("Confirm Deletion"),
      text: this.translate.instant(
        "This action will delete the branch record from the database and currently cannot be reverted"
      ),
      icon: "warning",
      showCancelButton: true,
      cancelButtonColor: "#d33",
    }).then((action) => {
      if (action.value) {
        Swal.fire(
          this.translate.instant("Deleting Branch"),
          this.translate.instant("Please wait") + ' ...',
          'error'
        );
        Swal.showLoading();
        this.branchService.remove(branch);
      } else {
        // close the confirmation modal
        Swal.close();
      }
    });
  }

  private getExportRows(): Array<Record<string, string | number>> {
    return this.displayedBranches.map((branch) => ({
      Branch: this.getBranchName(branch),
      Location: this.getBranchLocation(branch),
      Events: this.getUpcomingEventsCount(branch),
      Contributions_YTD: this.getContributionsLabel(branch),
      Members: this.getMembershipCount(branch),
      Primary_Contact: this.getPrimaryContactName(branch),
      Primary_Contact_Role: this.getPrimaryContactRole(branch),
    }));
  }

  private getBranchName(branch: OrganisationBranch): string {
    const branchData = (branch as any)?.branch || branch.branch_organisation;
    return branch?.name || (branchData as any)?.name || this.translate.instant('Unnamed Branch');
  }

  private getBranchLocation(branch: OrganisationBranch): string {
    if (branch?.location) {
      return branch.location;
    }

    const branchData: any = (branch as any)?.branch || branch.branch_organisation;
    const region = branchData?.region?.name || branchData?.region;
    const city = branchData?.city?.name || branchData?.city || branchData?.town;
    const derived = [city, region].filter(Boolean).join(', ');
    return derived || this.translate.instant('N/A');
  }

  private getUpcomingEventsCount(branch: OrganisationBranch): number {
    return Number((branch as any)?.summary?.upcoming_events_count || 0);
  }

  private getMembershipCount(branch: OrganisationBranch): number {
    return Number((branch as any)?.summary?.membership_count || 0);
  }

  private getContributionsTotal(branch: OrganisationBranch): number {
    const contributions = (branch as any)?.summary?.contributions_ytd;

    if (!Array.isArray(contributions)) {
      return 0;
    }

    return contributions.reduce((sum: number, item: any) => sum + Number(item?.total || 0), 0);
  }

  private getContributionsLabel(branch: OrganisationBranch): string {
    const contributions = (branch as any)?.summary?.contributions_ytd;

    if (!Array.isArray(contributions) || !contributions.length) {
      return this.translate.instant('N/A');
    }

    return contributions
      .map((item: any) => `${item?.currency_code || ''} ${Number(item?.total || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`.trim())
      .join(', ');
  }

  private getPrimaryContact(branch: OrganisationBranch): any {
    const contacts = (branch as any)?.contacts;

    if (Array.isArray(contacts) && contacts.length) {
      const explicitPrimary = contacts.find((contact: any) => this.isPrimaryContact(branch, contact));
      if (explicitPrimary) {
        return explicitPrimary;
      }

      return contacts[0];
    }

    return branch?.primary_contact || null;
  }

  private getPrimaryContactName(branch: OrganisationBranch): string {
    const contact = this.getPrimaryContact(branch);

    if (!contact) {
      return this.translate.instant('N/A');
    }

    if (typeof contact?.name === 'function') {
      return contact.name();
    }

    return contact?.name || this.translate.instant('N/A');
  }

  private getPrimaryContactRole(branch: OrganisationBranch): string {
    const contact = this.getPrimaryContact(branch);

    if (!contact) {
      return this.translate.instant('N/A');
    }

    return contact?.role || this.translate.instant('N/A');
  }

  private isPrimaryContact(branch: OrganisationBranch, contact: any): boolean {
    if (!contact) {
      return false;
    }

    const explicitPrimary = contact?.is_primary ?? contact?.primary ?? contact?.isPrimary;
    if (explicitPrimary !== undefined && explicitPrimary !== null) {
      return Boolean(explicitPrimary);
    }

    const type = String(contact?.type || contact?.contact_type || '').toLowerCase();
    if (type === 'primary') {
      return true;
    }

    const primary = branch?.primary_contact;
    if (!primary) {
      return false;
    }

    if (contact?.member_id && (primary as any)?.member_id && contact.member_id === (primary as any).member_id) {
      return true;
    }

    if (contact?.member_id && primary?.id && contact.member_id === primary.id) {
      return true;
    }

    const contactEmail = String(contact?.email || '').toLowerCase().trim();
    const primaryEmail = String((primary as any)?.email || '').toLowerCase().trim();
    return !!contactEmail && !!primaryEmail && contactEmail === primaryEmail;
  }

  private escapeCsvValue(value: any): string {
    const normalized = String(value ?? '');

    if (normalized.includes(',') || normalized.includes('"') || normalized.includes('\n')) {
      return `"${normalized.replace(/"/g, '""')}"`;
    }

    return normalized;
  }
}
