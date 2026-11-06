import { RouterLink } from '@angular/router';
import { Component, OnDestroy, OnInit, viewChild } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { Subscription } from 'rxjs';
import Swal from 'sweetalert2';
import { PageEvent, PaginationComponent } from '../../../../shared/components/pagination/pagination.component';
import { ExpenseAccount } from '../../../../shared/model/api/expense-account';
import { BankService } from '../../../../shared/services/api/bank.service';
import { groupBanksByCategory } from '../../../../shared/model/api/bank';
import { CurrencyService } from '../../../../shared/services/api/currency.service';
import { ExpenseAccountService } from '../../../../shared/services/api/expense-account.service';
import { OrganisationService } from '../../../../shared/services/api/organisation.service';
import { EventsService } from '../../../../shared/services/events.service';
import { DecimalPipe } from '@angular/common';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-expense-accounts',
  templateUrl: './expense-accounts.component.html',
  styleUrls: ['./expense-accounts.component.scss'],
  imports: [RouterLink, PaginationComponent, FormsModule, ReactiveFormsModule, DecimalPipe, TranslateModule]
})
export class ExpenseAccountsComponent implements OnInit, OnDestroy {
  public readonly groupBanks = groupBanksByCategory;

  private subscriptions: Subscription[] = [];
  public editorForm!: UntypedFormGroup;
  readonly editorModal = viewChild<any>('editorModal');

  public accountTypes = ['Current', 'Savings', 'Investment', 'Other'];

  constructor(
    public expenseAccountService: ExpenseAccountService,
    public bankService: BankService,
    public currencyService: CurrencyService,
    public events: EventsService,
    public modalService: NgbModal,
    public organisationService: OrganisationService,
    public translate: TranslateService
  ) { }

  ngOnInit(): void {
    this.fetchBanks();
    this.fetchCurrencies();
    this.fetchExpenseAccounts();
    this.setupEditorForm();
    this.setupEvents();
  }

  ngOnDestroy() {
    this.subscriptions.forEach(sub => sub.unsubscribe());
    this.removeEvents();
  }

  setupEvents() {
    this.events.on('ExpenseAccount:created', () => this.modalService.dismissAll());
    this.events.on('ExpenseAccount:updated', () => this.modalService.dismissAll());
    this.events.on('ExpenseAccount:deleted', () => Swal.close());
  }

  removeEvents() {
    this.events.off('ExpenseAccount:created');
    this.events.off('ExpenseAccount:updated');
    this.events.off('ExpenseAccount:deleted');
  }

  fetchBanks() {
    const sub = this.bankService.getAll({ sort: 'name:asc' }).subscribe();
    this.subscriptions.push(sub);
  }

  fetchCurrencies() {
    const sub = this.currencyService.getAll({ sort: 'currency_code:asc' }).subscribe();
    this.subscriptions.push(sub);
  }

  fetchExpenseAccounts(page = 1, limit = 30) {
    const sub = this.expenseAccountService.getAll({
      sort: 'name:asc',
      contain: ['bank', 'currency'].join(),
      page,
      limit
    }).subscribe();

    this.subscriptions.push(sub);
  }

  onPaginate(event: PageEvent) {
    this.fetchExpenseAccounts(event.page, event.limit);
  }

  setupEditorForm() {
    this.editorForm = new UntypedFormGroup({
      id: new UntypedFormControl(),
      organisation_id: new UntypedFormControl(this.organisationService.getActiveOrganisation()?.id),
      name: new UntypedFormControl('', Validators.required),
      description: new UntypedFormControl(),
      account_type: new UntypedFormControl('', Validators.required),
      bank_id: new UntypedFormControl('', Validators.required),
      currency_id: new UntypedFormControl('', Validators.required),
      balance: new UntypedFormControl(0)
    });
  }

  showEditorModal(expenseAccount: ExpenseAccount | null = null) {
    this.setupEditorForm();

    if (expenseAccount) {
      this.editorForm.patchValue(expenseAccount);
    }

    this.modalService.open(this.editorModal(), { size: 'lg' });
  }

  onSubmit(e: Event) {
    e.preventDefault();

    if (!this.editorForm.valid) {
      return;
    }

    const expenseAccount = new ExpenseAccount(this.editorForm.value);
    const queryParams = {
      contain: ['bank', 'currency'].join()
    };

    if (expenseAccount.id) {
      return this.expenseAccountService.update(expenseAccount, queryParams);
    }

    return this.expenseAccountService.create(expenseAccount, queryParams);
  }

  deleteAccount(expenseAccount: ExpenseAccount) {
    Swal.fire({
      title: this.translate.instant('Confirm Deletion'),
      text: this.translate.instant('This action will delete "{{name}}" from the database. This action currently cannot be reverted', { name: expenseAccount.name }),
      icon: 'warning',
      showCancelButton: true,
    }).then((action) => {
      if (action.value) {
        Swal.fire(
          this.translate.instant('Deleting Expense Account'),
          this.translate.instant('Please wait') + ' ...',
          'error'
        );
        Swal.showLoading();
        this.expenseAccountService.remove(expenseAccount);
      }
    });
  }
}