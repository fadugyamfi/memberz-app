import { Component, OnDestroy, viewChild } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { OrganisationBranchService } from '../../../shared/services/api/organisation-branch.service';
import { Subscription } from 'rxjs';
import { OrganisationBranch } from '../../../shared/model/api/organisation-branch';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { TranslateService, TranslateModule } from '@ngx-translate/core';
import { EventsService } from '../../../shared/services/events.service';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { LoadingRotateDashedComponent } from '../../../shared/components/forms/loading-rotate-dashed/loading-rotate-dashed.component';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import Swal from 'sweetalert2';
import { BranchCardComponent } from './components/branch-card/branch-card.component';
import { BranchEditorComponent } from './components/branch-editor/branch-editor.component';

@Component({
    selector: 'app-branch-list',
    templateUrl: './branch-list.component.html',
    styleUrl: './branch-list.component.scss',
    imports: [
      BranchCardComponent,
      BranchEditorComponent,
        LoadingRotateDashedComponent,
        PaginationComponent,
        FormsModule,
        ReactiveFormsModule,
        AsyncPipe,
        TranslateModule,
    ]
})
export class BranchListComponent implements OnDestroy {

  readonly branchEditor = viewChild(BranchEditorComponent);

  public branches: OrganisationBranch[] = [];
  public searchTerm = new FormControl('');
  private subscriptions: Subscription[] = [];

  public constructor(
    public branchService: OrganisationBranchService,
    public events: EventsService,
    public modalService: NgbModal,
    public translate: TranslateService,
  ) {

  }

  get filteredBranches(): OrganisationBranch[] {
    const term = (this.searchTerm.value || '').toLowerCase().trim();
    if (!term) return this.branches;
    return this.branches.filter(branch => {
      const branchData = (branch as any)?.branch || branch.branch_organisation;
      return (branchData?.name || '').toLowerCase().includes(term);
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
}
