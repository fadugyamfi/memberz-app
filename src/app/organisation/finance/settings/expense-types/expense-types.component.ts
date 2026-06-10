import { Component, OnDestroy, OnInit, viewChild } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { Subscription } from 'rxjs';
import Swal from 'sweetalert2';
import { PageEvent, PaginationComponent } from '../../../../shared/components/pagination/pagination.component';
import { ExpenseType } from '../../../../shared/model/api/expense-type';
import { ExpenseTypeService } from '../../../../shared/services/api/expense-type.service';
import { OrganisationService } from '../../../../shared/services/api/organisation.service';
import { EventsService } from '../../../../shared/services/events.service';
import { UiSwitchModule } from 'ngx-ui-switch';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-expense-types',
  templateUrl: './expense-types.component.html',
  styleUrls: ['./expense-types.component.scss'],
  imports: [PaginationComponent, FormsModule, ReactiveFormsModule, UiSwitchModule, TranslateModule]
})
export class ExpenseTypesComponent implements OnInit, OnDestroy {

  private subscriptions: Subscription[] = [];
  public editorForm!: UntypedFormGroup;
  readonly editorModal = viewChild<any>('editorModal');

  constructor(
    public expenseTypeService: ExpenseTypeService,
    public events: EventsService,
    public modalService: NgbModal,
    public organisationService: OrganisationService,
    public translate: TranslateService
  ) { }

  ngOnInit(): void {
    this.fetchExpenseTypes();
    this.setupEditorForm();
    this.setupEvents();
  }

  ngOnDestroy() {
    this.subscriptions.forEach(sub => sub.unsubscribe());
    this.removeEvents();
  }

  setupEvents() {
    this.events.on('ExpenseType:created', () => this.modalService.dismissAll());
    this.events.on('ExpenseType:updated', () => this.modalService.dismissAll());
    this.events.on('ExpenseType:deleted', () => Swal.close());
  }

  removeEvents() {
    this.events.off('ExpenseType:created');
    this.events.off('ExpenseType:updated');
    this.events.off('ExpenseType:deleted');
  }

  fetchExpenseTypes(page = 1, limit = 30) {
    const sub = this.expenseTypeService.getAll({
      sort: 'name:asc',
      page,
      limit
    }).subscribe();

    this.subscriptions.push(sub);
  }

  onPaginate(event: PageEvent) {
    this.fetchExpenseTypes(event.page, event.limit);
  }

  setupEditorForm() {
    this.editorForm = new UntypedFormGroup({
      id: new UntypedFormControl(),
      organisation_id: new UntypedFormControl(this.organisationService.getActiveOrganisation()?.id),
      name: new UntypedFormControl('', Validators.required),
      description: new UntypedFormControl(),
      member_required: new UntypedFormControl(false),
    });
  }

  showEditorModal(expenseType: ExpenseType | null = null) {
    this.setupEditorForm();

    if (expenseType) {
      expenseType.member_required = expenseType.member_required == 'Required' ? 'true' : 'false';
      this.editorForm.patchValue(expenseType);
    }

    this.modalService.open(this.editorModal(), { size: 'lg' });
  }

  onSubmit(e: Event) {
    e.preventDefault();

    if (!this.editorForm.valid) {
      return;
    }

    const expenseType = new ExpenseType(this.editorForm.value);
    expenseType.member_required = expenseType.member_required ? 'Required' : 'Not Required';

    if (expenseType.id) {
      return this.expenseTypeService.update(expenseType);
    }

    return this.expenseTypeService.create(expenseType);
  }

  deleteType(expenseType: ExpenseType) {
    Swal.fire({
      title: this.translate.instant('Confirm Deletion'),
      text: this.translate.instant('This action will delete "{{name}}" from the database. This action currently cannot be reverted', { name: expenseType.name }),
      icon: 'warning',
      showCancelButton: true,
    }).then((action) => {
      if (action.value) {
        Swal.fire(
          this.translate.instant('Deleting Expense Type'),
          this.translate.instant('Please wait') + ' ...',
          'error'
        );
        Swal.showLoading();
        this.expenseTypeService.remove(expenseType);
      }
    });
  }
}