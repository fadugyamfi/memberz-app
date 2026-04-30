import { Component, EventEmitter, Input, OnDestroy, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import { NgbDropdownModule, NgbModal } from "@ng-bootstrap/ng-bootstrap";
import { TranslateModule } from "@ngx-translate/core";
import { OrganisationMember } from "../../../model/api/organisation-member";
import { OrganisationMemberCategory } from "../../../model/api/organisation-member-category";
import { ChangeCategoryModalComponent } from "../../../../organisation/memberships/profiles/change-category-modal.component";
import { AssignGroupsModalComponent } from "../../../../organisation/memberships/profiles/assign-groups-modal.component";
import Swal from "sweetalert2";
import { TranslateService } from "@ngx-translate/core";
import { OrganisationMemberService } from "../../../services/api/organisation-member.service";
import { Subscription } from "rxjs";
import { OrganisationMemberCategoryService } from "../../../services/api/organisation-member-category.service";
import { EventsService } from "../../../services/events.service";

@Component({
  selector: "app-bulk-actions-bar",
  standalone: true,
  imports: [CommonModule, NgbDropdownModule, TranslateModule],
  template: `
    @if (!showCards && selectedMembers.length > 0) {
    <div
      class="position-fixed bottom-0 mb-4 w-100 m-auto"
      style="z-index: 1030;"
    >
      <div class="row">
        <div class="col-10 offset-1 col-lg-8 offset-md-2 col-xl-7 offset-xl-3">
          <div class="alert alert-dark p-2 dark rounded" role="alert">
            <div class="row d-flex align-items-center">

              <span class="col-12 col-md-3 mb-2 mb-md-0">
                <section class="ms-3">
                  <span class="badge bg-light text-dark me-2">{{ selectedMembers.length }}</span>
                  
                  {{ "Selected" | translate }}
                </section>
              </span>

              <span class="col-10 col-md-9 text-md-end">
                <span>|</span>
                <button
                      class="btn px-3 text-light"
                      (click)="showChangeCategoryModal()"
                    >
                      <i class="fa fa-fw fa-repeat"></i>
                      {{ "Change Category" | translate }}
                    </button>

                    <button
                      class="btn px-3 text-light"
                      (click)="showAssignGroupsModal()"
                    >
                      <i class="fa fa-fw fa-users"></i>
                      {{ "Assign Group(s)" | translate }}
                    </button>

                    <button
                      class="btn px-3 text-light"
                      (click)="deleteSelected()"
                    >
                      <i class="fa fa-fw fa-trash-o"></i>
                      {{ "Delete" | translate }}
                    </button>

                    <span>|</span>

                    <button
                    class="btn ms-3 px-1"
                    (click)="clearSelections()"
                    [disabled]="selectedMembers.length === 0"
                  >
                    <i class="fa fa-fw fa-times text-white"></i>
                  </button>


                <!-- <div
                  ngbDropdown
                  class="d-inline-block m-r-15"
                  placement="top-left"
                >
                  <button
                    class="btn btn-sm btn-light"
                    id="withSelectedMenu"
                    ngbDropdownToggle
                    [disabled]="selectedMembers.length === 0"
                  >
                    {{ "With Selected" | translate }}
                  </button>

                  <div
                    class="dropdown-menu"
                    ngbDropdownMenu
                    aria-labelledby="withSelectedMenu"
                  >
                    <button
                      class="dropdown-item"
                      (click)="showChangeCategoryModal()"
                    >
                      <i class="fa fa-fw fa-repeat"></i>
                      {{ "Change Category" | translate }}
                    </button>
                    <span><hr class="dropdown-divider" /></span>
                    <button
                      class="dropdown-item"
                      (click)="showAssignGroupsModal()"
                    >
                      <i class="fa fa-fw fa-users"></i>
                      {{ "Assign Group(s)" | translate }}
                    </button>
                    <span><hr class="dropdown-divider" /></span>
                    <button
                      class="dropdown-item text-danger"
                      (click)="deleteSelected()"
                    >
                      <i class="fa fa-fw fa-trash-o"></i>
                      {{ "Delete" | translate }}
                    </button>
                  </div>

                  <button
                    class="btn btn-sm ms-3 px-1"
                    (click)="clearSelections()"
                    [disabled]="selectedMembers.length === 0"
                  >
                    <i class="fa fa-fw fa-times text-white"></i>
                  </button>
                </div> -->
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
    }
  `,
})
export class BulkActionsBarComponent implements OnInit, OnDestroy {

  private subscriptions: Subscription[] = [];
  private categories: OrganisationMemberCategory[] = [];

  public cleared = new EventEmitter<void>();

  constructor(
    private modalService: NgbModal,
    private translate: TranslateService,
    private organisationMemberService: OrganisationMemberService,
    private categoryService: OrganisationMemberCategoryService,
    private events: EventsService
  ) {}

  ngOnInit() {
    this.fetchMemberCategories();
  }

  ngOnDestroy() {
    this.subscriptions.forEach((sub) => sub.unsubscribe());
  }

  get showCards(): boolean {
    return this.organisationMemberService.showCards;
  }

  get selectedMembers(): OrganisationMember[] {
    return this.organisationMemberService
      .getItems()
      .filter((member) => member.selected);
  }

  private fetchMemberCategories(): void {
    this.subscriptions.push(
      this.categoryService
        .getAll({
          active: 1,
          limit: "100",
          sort: "default:desc,name:asc",
        })
        .subscribe((categories: OrganisationMemberCategory[]) => {
          this.categories = categories;
        })
    );
  }

  getSelectedMembers(): OrganisationMember[] {
    return this.organisationMemberService
      .getItems()
      .filter((member) => member.selected);
  }

  /**
   * Opens the change category modal component
   */
  showChangeCategoryModal() {
    if (!this.selectedMembers.length) {
      return;
    }
    const modalRef = this.modalService.open(ChangeCategoryModalComponent, {
      size: "md",
    });
    const instance: any = modalRef.componentInstance;
    instance.categories = this.categories;
    instance.selectedMembers = this.selectedMembers;
    modalRef.result.then(() => {}).catch(() => {});
  }

  /**
   * Opens the assign groups modal component
   */
  showAssignGroupsModal() {
    if (!this.selectedMembers.length) {
      return;
    }
    const modalRef = this.modalService.open(AssignGroupsModalComponent, {
      size: "lg",
    });
    const instance: any = modalRef.componentInstance;
    instance.selectedMembers = this.selectedMembers;
    modalRef.result.then(() => {}).catch(() => {});
  }

  /**
   * Batch delete selected member records
   */
  deleteSelected() {
    if (!this.selectedMembers.length) {
      return;
    }

    Swal.fire({
      title: this.translate.instant("Confirm Deletion"),
      text: this.translate.instant(
        "This action will delete the selected members from the database and currently cannot be reverted"
      ),
      icon: "warning",
      showCancelButton: true,
      cancelButtonColor: "#d33",
    }).then((action) => {
      if (action.value) {
        Swal.fire(
          this.translate.instant("Deleting Selected Profiles"),
          this.translate.instant("Please wait") + " ...",
          "warning"
        );
        Swal.showLoading();

        this.organisationMemberService.batchDelete(this.selectedMembers);
      }
    });
  }

  clearSelections() {
    this.organisationMemberService.clearSelections();
    this.cleared.emit();
    this.events.trigger('OrganisationMember:selections:cleared', {});
  }
}
