import { Component, OnDestroy, OnInit } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { FormsModule, ReactiveFormsModule, UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { NgxPrintDirective } from 'ngx-print';
import { Subscription } from 'rxjs';
import { FinanceReportingService } from '../../../../shared/services/api/finance-reporting.services';
import { ContributionReceiptSettingService } from '../../../../shared/services/api/contribution-receipt-setting.service';
import { ExpenseTypeService } from '../../../../shared/services/api/expense-type.service';
import { ExpenseAccountService } from '../../../../shared/services/api/expense-account.service';
import { ExcelService } from '../../../../shared/services/excel.service';
import { SelectCurrencyControlComponent } from '../../../../shared/components/forms/select-currency-control/select-currency-control.component';
import { LoadingRotateDashedComponent } from '../../../../shared/components/forms/loading-rotate-dashed/loading-rotate-dashed.component';
import { NoDataAvailableComponent } from '../../../../shared/components/forms/no-data-available/no-data-available.component';

type LedgerGroup = { typeName: string; rows: any[]; subtotal: number };

@Component({
  selector: 'app-expense-ledger',
  templateUrl: './expense-ledger.component.html',
  styleUrls: ['./expense-ledger.component.scss'],
  imports: [FormsModule, ReactiveFormsModule, SelectCurrencyControlComponent, NgxPrintDirective, LoadingRotateDashedComponent, NoDataAvailableComponent, CurrencyPipe, DatePipe, TranslateModule]
})
export class ExpenseLedgerComponent implements OnInit, OnDestroy {

  public searchForm!: UntypedFormGroup;
  public rows: any[] = [];
  public groups: LedgerGroup[] = [];
  public grandTotal = 0;
  public currencyCode = '';
  public showData = false;
  public expenseTypes: any[] = [];
  public accounts: any[] = [];
  public subscriptions: Subscription[] = [];

  constructor(
    public reportingService: FinanceReportingService,
    public receiptSettingService: ContributionReceiptSettingService,
    private expenseTypeService: ExpenseTypeService,
    private accountService: ExpenseAccountService,
    private route: ActivatedRoute,
    public excelService: ExcelService,
    private translate: TranslateService
  ) { }

  ngOnInit(): void {
    const now = new Date();
    this.searchForm = new UntypedFormGroup({
      start_date: new UntypedFormControl(new Date(now.getFullYear(), now.getMonth(), 1).toLocaleDateString('en-CA')),
      end_date: new UntypedFormControl(now.toLocaleDateString('en-CA')),
      currency_id: new UntypedFormControl(''),
      expense_type_id: new UntypedFormControl(''),
      account_id: new UntypedFormControl('')
    });

    this.subscriptions.push(
      this.expenseTypeService.getAll({ sort: 'name:asc' }).subscribe(t => this.expenseTypes = t),
      this.accountService.getAll({ sort: 'name:asc' }).subscribe(a => this.accounts = a)
    );

    const q = this.route.snapshot.queryParamMap;
    const keys = ['start_date', 'end_date', 'currency_id', 'expense_type_id', 'account_id'];
    const fromQuery = keys.filter(k => q.has(k));

    if (fromQuery.length) {
      this.searchForm.patchValue(Object.fromEntries(fromQuery.map(k => [k, q.get(k)])));
    }

    this.subscriptions.push(this.receiptSettingService.fetchSettings().subscribe(settings => {
      if (!q.has('currency_id')) {
        this.searchForm.patchValue({ currency_id: settings.default_currency });
      }
      this.fetchReportData();
    }));
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(s => s.unsubscribe());
  }

  fetchReportData() {
    this.showData = false;
    const v = this.searchForm.value;
    this.subscriptions.push(this.reportingService.getExpenseLedger({
      ...v,
      expense_type_id: v.expense_type_id || null,
      account_id: v.account_id || null
    }).subscribe((data: any) => {
      this.bindData(data as any[]);
      this.showData = true;
    }));
  }

  private bindData(data: any[]) {
    this.rows = data;
    this.currencyCode = data[0]?.currency_code ?? this.currencyCode;
    const byType = new Map<string, any[]>();
    for (const r of data) {
      const name = r.expense_type_name || this.translate.instant('Uncategorised');
      byType.set(name, [...(byType.get(name) ?? []), r]);
    }
    this.groups = Array.from(byType, ([typeName, rows]) => ({
      typeName, rows, subtotal: rows.reduce((t, r) => t + Number(r.amount || 0), 0)
    })).sort((a, b) => a.typeName.localeCompare(b.typeName));
    this.grandTotal = this.groups.reduce((t, g) => t + g.subtotal, 0);
  }

  hasDataAvailable() {
    return this.rows.length > 0;
  }

  exportToExcel(): void {
    const t = (k: string) => this.translate.instant(k);
    const code = this.currencyCode;
    const out: any[] = [];

    for (const g of this.groups) {
      for (const r of g.rows) {
        out.push({
          [t('Type')]: g.typeName, [t('Date')]: r.transaction_dt, [t('Description')]: r.description, [t('Payee')]: r.payee,
          [t('Account')]: r.account_name, [t('Cheque #')]: r.cheque_number, [t('Amount')]: Number(r.amount), [t('Currency')]: r.currency_code
        });
      }
      out.push({ [t('Type')]: g.typeName, [t('Description')]: t('Subtotal'), [t('Amount')]: g.subtotal, [t('Currency')]: code });
    }
    out.push({ [t('Type')]: t('Total'), [t('Amount')]: this.grandTotal, [t('Currency')]: code });

    const { start_date, end_date } = this.searchForm.value;
    this.excelService.generateExcel(out, `expense_ledger_${start_date}_${end_date}`);
  }
}
