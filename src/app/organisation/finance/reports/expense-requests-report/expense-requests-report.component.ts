import { Component, OnDestroy, OnInit } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule, ReactiveFormsModule, UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { NgxPrintDirective } from 'ngx-print';
import { Subscription } from 'rxjs';
import { FinanceReportingService } from '../../../../shared/services/api/finance-reporting.services';
import { ContributionReceiptSettingService } from '../../../../shared/services/api/contribution-receipt-setting.service';
import { ExcelService } from '../../../../shared/services/excel.service';
import { SelectCurrencyControlComponent } from '../../../../shared/components/forms/select-currency-control/select-currency-control.component';
import { LoadingRotateDashedComponent } from '../../../../shared/components/forms/loading-rotate-dashed/loading-rotate-dashed.component';
import { NoDataAvailableComponent } from '../../../../shared/components/forms/no-data-available/no-data-available.component';

const BADGES: Record<string, string> = { pending: 'warning', approved: 'info', rejected: 'danger', posted: 'success' };

@Component({
  selector: 'app-expense-requests-report',
  templateUrl: './expense-requests-report.component.html',
  styleUrls: ['./expense-requests-report.component.scss'],
  imports: [FormsModule, ReactiveFormsModule, RouterLink, SelectCurrencyControlComponent, NgxPrintDirective, LoadingRotateDashedComponent, NoDataAvailableComponent, CurrencyPipe, DatePipe, TranslateModule]
})
export class ExpenseRequestsReportComponent implements OnInit, OnDestroy {

  public searchForm!: UntypedFormGroup;
  public report: any = null;
  public showData = false;
  public currencyCode = '';
  public badges = BADGES;
  public subscriptions: Subscription[] = [];

  constructor(
    public reportingService: FinanceReportingService,
    public receiptSettingService: ContributionReceiptSettingService,
    public excelService: ExcelService,
    private translate: TranslateService
  ) { }

  ngOnInit(): void {
    const now = new Date();
    this.searchForm = new UntypedFormGroup({
      start_date: new UntypedFormControl(`${now.getFullYear()}-01-01`),
      end_date: new UntypedFormControl(now.toLocaleDateString('en-CA')),
      currency_id: new UntypedFormControl('')
    });

    this.subscriptions.push(this.receiptSettingService.fetchSettings().subscribe(settings => {
      this.currencyCode = settings.default_currency_code;
      this.searchForm.patchValue({ currency_id: settings.default_currency });
      this.fetchReportData();
    }));
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(s => s.unsubscribe());
  }

  fetchReportData() {
    this.showData = false;
    this.subscriptions.push(this.reportingService.getExpenseRequestsReport(this.searchForm.value).subscribe((data: any) => {
      this.report = data;
      this.showData = true;
    }));
  }

  hasDataAvailable() {
    return !!this.report && this.report.summary?.some((s: any) => s.count > 0);
  }

  total(key: string) {
    return (this.report?.by_type ?? []).reduce((t: number, r: any) => t + Number(r[key] || 0), 0);
  }

  exportToExcel(): void {
    const t = (k: string) => this.translate.instant(k);
    const code = this.currencyCode;
    const rows: any[] = [
      { [t('Item')]: t('Summary') },
      ...this.report.summary.map((s: any) => ({
        [t('Item')]: t(s.status), [t('Count')]: s.count, [t('Amount')]: Number(s.amount), [t('Currency')]: code
      })),
      {},
      { [t('Item')]: t('By expense type') },
      ...this.report.by_type.map((r: any) => ({
        [t('Item')]: r.expense_type_name === 'Uncategorised' ? t('Uncategorised') : r.expense_type_name,
        [t('Requested')]: Number(r.requested), [t('Approved')]: Number(r.approved), [t('Rejected')]: Number(r.rejected), [t('Posted')]: Number(r.posted), [t('Currency')]: code
      })),
      {},
      { [t('Item')]: t('Pending requests') },
      ...this.report.pending.map((p: any) => ({
        [t('Item')]: p.voucher_no, [t('Date')]: p.request_dt, [t('Requested by')]: p.requested_by,
        [t('Amount')]: Number(p.amount), [t('Age (days)')]: p.age_days, [t('Currency')]: code
      }))
    ];
    const { start_date, end_date } = this.searchForm.value;
    this.excelService.generateExcel(rows, `expense_requests_${start_date}_${end_date}`);
  }
}
