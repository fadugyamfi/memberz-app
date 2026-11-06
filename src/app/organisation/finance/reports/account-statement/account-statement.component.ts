import { Component, OnDestroy, OnInit } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { FormsModule, ReactiveFormsModule, UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { NgxPrintDirective } from 'ngx-print';
import { Subscription } from 'rxjs';
import { FinanceReportingService } from '../../../../shared/services/api/finance-reporting.services';
import { ExpenseAccountService } from '../../../../shared/services/api/expense-account.service';
import { ExpenseAccount } from '../../../../shared/model/api/expense-account';
import { ExcelService } from '../../../../shared/services/excel.service';
import { LoadingRotateDashedComponent } from '../../../../shared/components/forms/loading-rotate-dashed/loading-rotate-dashed.component';

@Component({
  selector: 'app-account-statement',
  templateUrl: './account-statement.component.html',
  styleUrls: ['./account-statement.component.scss'],
  imports: [FormsModule, ReactiveFormsModule, NgxPrintDirective, LoadingRotateDashedComponent, CurrencyPipe, DatePipe, TranslateModule]
})
export class AccountStatementComponent implements OnInit, OnDestroy {

  public searchForm!: UntypedFormGroup;
  public accounts: ExpenseAccount[] = [];
  public statement: any = null;
  public loading = false;
  public subscriptions: Subscription[] = [];

  constructor(
    public reportingService: FinanceReportingService,
    private accountService: ExpenseAccountService,
    private route: ActivatedRoute,
    public excelService: ExcelService,
    private translate: TranslateService
  ) { }

  ngOnInit(): void {
    const now = new Date();
    const q = this.route.snapshot.queryParamMap;

    this.searchForm = new UntypedFormGroup({
      account_id: new UntypedFormControl(q.get('account_id') ?? '', Validators.required),
      start_date: new UntypedFormControl(q.get('start_date') ?? new Date(now.getFullYear(), now.getMonth(), 1).toLocaleDateString('en-CA')),
      end_date: new UntypedFormControl(q.get('end_date') ?? now.toLocaleDateString('en-CA'))
    });

    this.subscriptions.push(this.accountService.getAll({ sort: 'name:asc', contain: 'currency,bank' }).subscribe(a => {
      this.accounts = a;
      if (q.has('account_id')) { this.fetchReportData(); }
    }));
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(s => s.unsubscribe());
  }

  fetchReportData() {
    if (this.searchForm.invalid) { return; }
    this.loading = true;
    this.subscriptions.push(this.reportingService.getAccountStatement(this.searchForm.value).subscribe({
      next: (data: any) => { this.statement = data; this.loading = false; },
      error: () => this.loading = false
    }));
  }

  typeLabel(tx: any) {
    return tx.expense_type_name || this.translate.instant(tx.transaction_type === 'Credit' ? 'Deposit' : 'Transfer');
  }

  exportToExcel(): void {
    const s = this.statement;
    const t = (k: string) => this.translate.instant(k);
    const rows: any[] = [
      { [t('Description')]: t('Opening balance'), [t('Balance')]: Number(s.opening_balance) },
      ...s.transactions.map((x: any) => ({
        [t('Date')]: x.transaction_dt, [t('Description')]: x.description, [t('Type')]: this.typeLabel(x), [t('Payee')]: x.payee,
        [t('Cheque #')]: x.cheque_number, [t('Credit')]: Number(x.credit), [t('Debit')]: Number(x.debit), [t('Balance')]: Number(x.running_balance)
      })),
      { [t('Description')]: t('Closing balance'), [t('Credit')]: Number(s.total_credits), [t('Debit')]: Number(s.total_debits), [t('Balance')]: Number(s.closing_balance) }
    ];
    this.excelService.generateExcel(rows, `account_statement_${s.account.name}_${s.start_date}_${s.end_date}`.replace(/\s+/g, '_'));
  }
}
