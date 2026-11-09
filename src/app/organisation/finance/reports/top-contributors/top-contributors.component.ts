import { Component, OnInit } from '@angular/core';
import { FinanceReportingService } from '../../../../shared/services/api/finance-reporting.services';
import { Subscription } from 'rxjs';
import { ContributionReceiptSettingService } from '../../../../shared/services/api/contribution-receipt-setting.service';
import { ContributionReceiptSetting } from '../../../../shared/model/api/contribution-receipt-setting';
import { UntypedFormControl, UntypedFormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { SelectYearControlComponent } from '../../../../shared/components/forms/select-year-control/select-year-control.component';
import { SelectCurrencyControlComponent } from '../../../../shared/components/forms/select-currency-control/select-currency-control.component';
import { NgxPrintDirective } from 'ngx-print';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { LoadingRotateDashedComponent } from '../../../../shared/components/forms/loading-rotate-dashed/loading-rotate-dashed.component';
import { NoDataAvailableComponent } from '../../../../shared/components/forms/no-data-available/no-data-available.component';
import { ViewProfileDirective } from '../../../../shared/directives/view-profile.directive';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ExcelService } from '../../../../shared/services/excel.service';

@Component({
    selector: 'app-top-contributors',
    templateUrl: './top-contributors.component.html',
    styleUrls: ['./top-contributors.component.scss'],
    imports: [FormsModule, ReactiveFormsModule, SelectYearControlComponent, SelectCurrencyControlComponent, NgxPrintDirective, LoadingRotateDashedComponent, NoDataAvailableComponent, ViewProfileDirective, CurrencyPipe, DatePipe, TranslateModule]
})
export class TopContributorsComponent implements OnInit {

  public reportData: any = [];
  public subscriptions: Subscription[] = [];
  public yearValue: number = new Date().getFullYear();
  public showData = false;
  public settings!: ContributionReceiptSetting;
  public default_currency = 80;
  public searchForm!: UntypedFormGroup;

  constructor(
    public reportingService: FinanceReportingService,
    public receiptSettingService: ContributionReceiptSettingService,
    public excelService: ExcelService,
    private translate: TranslateService
  ) { }

  ngOnInit(): void {
    this.setupSearchForm();
    this.fetchReceiptSettings();
  }

  setupSearchForm() {
    this.searchForm = new UntypedFormGroup({
      year: new UntypedFormControl( new Date().getFullYear() ),
      currency_id: new UntypedFormControl(this.default_currency)
    });
  }

  fetchReportData(){
    this.showData = false;

    const sub = this.reportingService.getTopContributors(
      this.searchForm.value.year,
      this.searchForm.value.currency_id
    ).subscribe({
      next: (data: any) => {
        this.showData = true;
        this.reportData = data;
      }
    });

    this.subscriptions.push(sub);
  }

  fetchReceiptSettings() {
    const sub = this.receiptSettingService.fetchSettings().subscribe((settings: ContributionReceiptSetting) => {
      this.default_currency = settings.default_currency;
      this.fetchReportData();
    });

    this.subscriptions.push(sub);
  }

  hasDataAvailable() {
    return this.reportData && this.reportData.length > 0;
  }

  exportToExcel(): void {
    const t = (key: string) => this.translate.instant(key);
    const rows = this.reportData.map((r: any, i: number) => ({
      [t('Rank')]: i + 1,
      [t('Member')]: r.member_name,
      [t('Mobile Number')]: r.mobile_number,
      [t('Total')]: Number(r.total_amount),
      [t('Average')]: Number(r.avg_amount),
      [t('Last Contribution')]: r.last_contribution_date,
      [t('Currency')]: r.currency_code,
    }));
    this.excelService.generateExcel(rows, `top_contributors_${this.searchForm.value.year}`);
  }

  ngOnDestroy() {
    this.subscriptions.forEach((sub) => sub.unsubscribe());
  }

}
