import { Component, OnDestroy, OnInit, viewChild } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { Subscription, forkJoin } from 'rxjs';
import Swal from 'sweetalert2';
import { PageEvent } from '../../../../shared/components/pagination/pagination.component';
import { Expense } from '../../../../shared/model/api/expense';
import { BankService } from '../../../../shared/services/api/bank.service';
import { CurrencyService } from '../../../../shared/services/api/currency.service';
import { ExpenseAccountService } from '../../../../shared/services/api/expense-account.service';
import { ExpenseService } from '../../../../shared/services/api/expense.service';
import { ExpenseTypeService } from '../../../../shared/services/api/expense-type.service';
import { OrganisationService } from '../../../../shared/services/api/organisation.service';
import { EventsService } from '../../../../shared/services/events.service';
import { ExpenditureDepositModalComponent } from './expenditure-deposit-modal/expenditure-deposit-modal.component';
import { ExpenditureExpenseModalComponent } from './expenditure-expense-modal/expenditure-expense-modal.component';
import { ExpenditureSearchModalComponent } from './expenditure-search-modal/expenditure-search-modal.component';
import { ExpenditureTransferModalComponent } from './expenditure-transfer-modal/expenditure-transfer-modal.component';
import { RequestReviewModalComponent } from '../expense-requests/request-review-modal/request-review-modal.component';
import { ExpenseRequestService } from '../../../../shared/services/api/expense-request.service';

@Component({
  selector: 'app-expenditure',
  templateUrl: './expenditure.component.html',
  styleUrls: ['./expenditure.component.scss'],
  standalone: false
})
export class ExpenditureComponent implements OnInit, OnDestroy {

  readonly searchModal = viewChild(ExpenditureSearchModalComponent);
  readonly depositModal = viewChild(ExpenditureDepositModalComponent);
  readonly expenseModal = viewChild(ExpenditureExpenseModalComponent);
  readonly transferModal = viewChild(ExpenditureTransferModalComponent);
  readonly requestReviewModal = viewChild(RequestReviewModalComponent);

  private subscriptions: Subscription[] = [];
  public searchForm!: UntypedFormGroup;

  public expenses: Expense[] = [];
  public currentYear = new Date().getFullYear();

  public expenseTotalsByCurrency: Array<{ currencyCode: string; credit: number; debit: number; net: number }> = [];

  constructor(
    public expenseService: ExpenseService,
    public expenseTypeService: ExpenseTypeService,
    public expenseAccountService: ExpenseAccountService,
    public bankService: BankService,
    public currencyService: CurrencyService,
    public organisationService: OrganisationService,
    public events: EventsService,
    public modalService: NgbModal,
    public expenseRequestService: ExpenseRequestService,
  ) { }

  ngOnInit(): void {
    this.setupSearchForm();
    this.fetchFilterData();
    this.fetchExpenses(this.searchForm.value);
    this.setupEvents();
  }

  ngOnDestroy() {
    this.removeEvents();
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  fetchFilterData() {
    const bankSub = this.bankService.getAll({ sort: 'name:asc' }).subscribe();
    const currencySub = this.currencyService.getAll({ sort: 'currency_code:asc' }).subscribe();
    const accountSub = this.expenseAccountService.getAll({ sort: 'name:asc', contain: ['bank', 'currency'].join() }).subscribe();
    const typeSub = this.expenseTypeService.getAll({ sort: 'name:asc' }).subscribe();

    this.subscriptions.push(bankSub, currencySub, accountSub, typeSub);
  }

  fetchExpenses(options = {}, page = 1, limit = 50) {
    const sub = this.expenseService.getAll({
      ...options,
      page,
      limit,
      sort: 'latest',
      contain: ['account.bank', 'account.currency', 'expense_type', 'currency', 'organisation_member.member'].join()
    }).subscribe(expenses => {
      this.expenses = expenses;
      this.updateSummaryWidgets();
    });

    this.subscriptions.push(sub);
  }

  setupSearchForm() {
    const defaults = this.getDefaultSearchValues();

    this.searchForm = new UntypedFormGroup({
      transaction_type: new UntypedFormControl(defaults.transaction_type),
      account_id: new UntypedFormControl(defaults.account_id),
      expense_type_id: new UntypedFormControl(defaults.expense_type_id),
      bank_id: new UntypedFormControl(defaults.bank_id),
      currency_id: new UntypedFormControl(defaults.currency_id),
      amount: new UntypedFormControl(defaults.amount),
      description_like: new UntypedFormControl(defaults.description_like),
      transaction_dt: new UntypedFormControl(defaults.transaction_dt),
      created_gte: new UntypedFormControl(defaults.created_gte),
      created_lte: new UntypedFormControl(defaults.created_lte),
      year: new UntypedFormControl(defaults.year)
    });
  }

  getDefaultSearchValues() {
    return {
      transaction_type: '',
      account_id: '',
      expense_type_id: '',
      bank_id: '',
      currency_id: '',
      amount: '',
      description_like: '',
      transaction_dt: '',
      created_gte: '',
      created_lte: '',
      year: this.currentYear
    };
  }

  onQuickFilterChange() {
    this.fetchExpenses(this.searchForm.value);
  }

  resetQuickFilters() {
    this.searchForm.patchValue({
      year: this.currentYear,
      expense_type_id: '',
      account_id: '',
      transaction_type: ''
    });

    this.fetchExpenses(this.searchForm.value);
  }

  showSearchModal() {
    this.searchModal()?.open();
  }

  showDepositModal(expense: Expense | null = null) {
    this.depositModal()?.open(expense);
  }

  showExpenseModal(expense: Expense | null = null) {
    this.expenseModal()?.open(expense);
  }

  showTransferModal() {
    this.transferModal()?.open();
  }

  showExpenseRequestDetails(expenseRequestId: number) {
    const sub = this.expenseRequestService.getById(expenseRequestId, {
      contain: ['currency', 'requester.member', 'items'].join()
    }).subscribe(request => {
      this.requestReviewModal()?.open(request);
    });

    this.subscriptions.push(sub);
  }

  onSearch(filters: any) {
    this.searchForm.patchValue(filters || {});
    this.fetchExpenses(this.searchForm.value);
  }

  onSave(values: any) {
    const expense = new Expense({
      organisation_id: this.organisationService.getActiveOrganisation()?.id,
      ...values
    });
    const queryParams = {
      contain: ['account.bank', 'account.currency', 'expense_type', 'currency', 'organisation_member.member'].join()
    };

    if (expense.id) {
      return this.expenseService.update(expense, queryParams);
    }

    return this.expenseService.create(expense, queryParams);
  }

  onTransferFunds(values: any) {
    const sourceAccountId = Number(values.source_account_id);
    const targetAccountId = Number(values.destination_account_id);

    if (sourceAccountId === targetAccountId) {
      Swal.fire('Invalid Transfer', 'Source and target accounts must be different.', 'warning');
      return;
    }

    const organisationId = this.organisationService.getActiveOrganisation()?.id;

    const basePayload = {
      organisation_id: organisationId,
      expense_type_id: null,
      organisation_member_id: null,
      description: values.description,
      cheque_number: values.cheque_number,
      transaction_dt: values.transaction_dt,
      amount: values.amount,
      currency_id: values.currency_id,
      active: true
    };

    const debitPayload = {
      ...basePayload,
      account_id: sourceAccountId,
      transaction_type: 'Debit'
    };

    const creditPayload = {
      ...basePayload,
      account_id: targetAccountId,
      transaction_type: 'Credit'
    };

    const sub = forkJoin([
      this.expenseService.post(this.expenseService.url, debitPayload),
      this.expenseService.post(this.expenseService.url, creditPayload)
    ]).subscribe({
      next: () => {
        this.modalService.dismissAll();
        this.fetchExpenses(this.searchForm.value);
        Swal.fire('Transfer Complete', 'Funds transfer has been recorded successfully.', 'success');
      },
      error: () => {
        Swal.fire('Transfer Failed', 'Unable to complete transfer. Please try again.', 'error');
      }
    });

    this.subscriptions.push(sub);
  }

  onPaginate(event: PageEvent): void {
    this.fetchExpenses(this.searchForm.value, event.page, event.limit);
  }

  setupEvents() {
    this.events.on('Expense:created', (expense: Expense) => {
      this.expenses.unshift(expense);
      this.modalService.dismissAll();
      this.updateSummaryWidgets();
    });

    this.events.on('Expense:updated', (expense: Expense) => {
      const index = this.expenses.findIndex(e => e.id == expense.id);
      if (index !== -1) {
        this.expenses[index] = expense;
      }

      this.modalService.dismissAll();
      this.updateSummaryWidgets();
    });

    this.events.on('Expense:deleted', (expense: Expense) => {
      this.expenses = this.expenses.filter(e => e.id != expense.id);
      this.updateSummaryWidgets();
      Swal.close();
    });
  }

  removeEvents() {
    this.events.off(['Expense:created', 'Expense:updated', 'Expense:deleted']);
  }

  updateSummaryWidgets() {
    const totals: Record<string, { credit: number; debit: number }> = {};

    for (const expense of this.expenses) {
      const currencyCode = expense.currency?.currency_code || expense.currency_id?.toString() || 'N/A';
      const amount = Number(expense.amount || 0);

      if (!totals[currencyCode]) {
        totals[currencyCode] = { credit: 0, debit: 0 };
      }

      if ((expense.transaction_type || '').toLowerCase() === 'credit') {
        totals[currencyCode].credit += amount;
      } else {
        totals[currencyCode].debit += amount;
      }
    }

    this.expenseTotalsByCurrency = Object.keys(totals)
      .sort()
      .map((currencyCode) => ({
        currencyCode,
        credit: totals[currencyCode].credit,
        debit: totals[currencyCode].debit,
        net: totals[currencyCode].credit - totals[currencyCode].debit
      }));
  }

  deleteExpense(expense: Expense) {
    Swal.fire({
      title: 'Confirm Deletion',
      text: `This action will delete this ${expense.amount} expense record from the database. This action currently cannot be reverted`,
      icon: 'warning',
      showCancelButton: true,
    }).then((action) => {
      if (action.value) {
        Swal.fire('Deleting Expense Record', 'Please wait ...', 'error');
        Swal.showLoading();
        this.expenseService.remove(expense);
      }
    });
  }
}
