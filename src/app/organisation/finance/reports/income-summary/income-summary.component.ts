import { Component, OnInit, ViewChild, OnDestroy, AfterViewInit } from '@angular/core';
import { FinanceReportingService } from '../../../../shared/services/api/finance-reporting.services';
import { ContributionReceiptSettingService } from '../../../../shared/services/api/contribution-receipt-setting.service';
import { ContributionReceiptSetting } from '../../../../shared/model/api/contribution-receipt-setting';
import { UntypedFormControl, UntypedFormGroup, UntypedFormBuilder, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import moment from 'moment';
import { SelectCurrencyControlComponent } from '../../../../shared/components/forms/select-currency-control/select-currency-control.component';
import { NgxPrintDirective } from 'ngx-print';
import { CurrencyPipe } from '@angular/common';
import { LoadingRotateDashedComponent } from '../../../../shared/components/forms/loading-rotate-dashed/loading-rotate-dashed.component';
import { NoDataAvailableComponent } from '../../../../shared/components/forms/no-data-available/no-data-available.component';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ExcelService } from '../../../../shared/services/excel.service';


@Component({
    selector: 'app-income-summary',
    templateUrl: './income-summary.component.html',
    styleUrls: ['./income-summary.component.scss'],
    imports: [FormsModule, ReactiveFormsModule, SelectCurrencyControlComponent, NgxPrintDirective, LoadingRotateDashedComponent, NoDataAvailableComponent, CurrencyPipe, TranslateModule]
})
export class IncomeSummaryComponent implements OnInit, OnDestroy {

  public reportData: any[] = [];
  public rawData: any[] = [];
  public subscriptions: Subscription[] = [];
  public showData = false;
  public settings!: ContributionReceiptSetting;
  public default_currency!: number;
  public searchForm: UntypedFormGroup;
  public currency_code!: string;


  constructor(
    public reportingService: FinanceReportingService,
    public receiptSettingService: ContributionReceiptSettingService,
    private fb: UntypedFormBuilder,
    public excelService: ExcelService,
    private translate: TranslateService,
  ) {
    this.searchForm = fb.group({
      start_date: new UntypedFormControl(moment().format('YYYY-MM-DD')),
      end_date: new UntypedFormControl(moment().format('YYYY-MM-DD')),
      currency_id: new UntypedFormControl(this.default_currency)
    });
  }

  ngOnInit(): void {
    this.fetchReceiptSettings();
  }

  ngOnDestroy() {
    this.subscriptions.forEach((sub) => sub.unsubscribe());
  }

  fetchReportData() {
    this.showData = false;
    const sub = this.reportingService.getIncomeSummary(this.searchForm.value).subscribe({
      next: (data: any): void => {
        this.showData = true;
        this.reportData = data;
        this.rawData = data;
        if (data.length > 0) {
          this.processData(data);
        }
      },
      error: () => {
        this.showData = false;
      }
    });

    this.subscriptions.push(sub);
  }

  processData(data: any[]) {
    let contributionTypes = new Set;
    this.reportData = [];
    this.currency_code = data[0].currency_code;

    for (let d of data) {
      if (d.contribution_type_name != null) {
        contributionTypes.add(d.contribution_type_name);
      }
    }

    let contributionTypesArray = Array.from(contributionTypes);

    for (let contributiontype of contributionTypesArray) {
      let cashAmount = 0;
      let chequeAmount = 0;
      for (let d of data) {
        if (d.contribution_type_name == contributiontype && d.payment_type_name == "Cash") {
          cashAmount = d.amount;
        }

        if (d.contribution_type_name == contributiontype && d.payment_type_name == "Cheque") {
          chequeAmount = d.amount;
        }
      }

      this.reportData.push([contributiontype, cashAmount, chequeAmount, cashAmount + chequeAmount]);
    }

  }

  fetchReceiptSettings() {
    const sub = this.receiptSettingService.fetchSettings().subscribe(settings => {
      this.default_currency = settings.default_currency;

      this.searchForm.patchValue({
        currency_id: this.default_currency
      });
      this.fetchReportData();
    });

    this.subscriptions.push(sub);
  }

  exportToExcel(): void {
    const t = (k: string) => this.translate.instant(k);
    const rows: any[] = this.rawData.map(r => ({
    [t('Income Source')]: r.contribution_type_name,
    [t('Payment Type')]: r.payment_type_name,
    [t('Amount')]: Number(r.amount),
    [t('Currency')]: r.currency_code
    }));
    rows.push({ [t('Income Source')]: t('Total'), [t('Amount')]: this.grandTotal, [t('Currency')]: this.currency_code });
    const { start_date, end_date } = this.searchForm.value;
    this.excelService.generateExcel(rows, `income_summary_${start_date}_${end_date}`);
  }

  hasDataAvailable() {
    return this.reportData && this.reportData.length > 0;
  }

  get totalCash() {
    return this.rawData
      .filter(record => record.payment_type_name == 'Cash')
      .reduce((acc, record) => acc + record.amount, 0);
  }

  get totalCheques() {
    return this.rawData
      .filter(record => record.payment_type_name == 'Cheque')
      .reduce((acc, record) => acc + record.amount, 0);
  }

  get grandTotal() {
    return this.rawData.reduce((acc, record) => acc + record.amount, 0);
  }
}
