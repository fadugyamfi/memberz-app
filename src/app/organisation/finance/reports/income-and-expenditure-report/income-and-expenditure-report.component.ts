import { Component, OnInit } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { CurrencyPipe } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';
import { NgxPrintDirective } from 'ngx-print';
import { ContributionReceiptSettingService } from '../../../../shared/services/api/contribution-receipt-setting.service';
import { FinanceReportingService } from '../../../../shared/services/api/finance-reporting.services';
import { SelectCurrencyControlComponent } from '../../../../shared/components/forms/select-currency-control/select-currency-control.component';
import { LoadingRotateDashedComponent } from '../../../../shared/components/forms/loading-rotate-dashed/loading-rotate-dashed.component';
import { NoDataAvailableComponent } from '../../../../shared/components/forms/no-data-available/no-data-available.component';
import { ContributionService } from '../../../../shared/services/api/contribution.service';
import { Select2, Select2Data, Select2UpdateEvent } from 'ng-select2-component';

type ReportYearMap = Record<number, any[]>;

@Component({
    selector: 'app-income-and-expenditure-report',
    templateUrl: './income-and-expenditure-report.component.html',
    styleUrls: ['./income-and-expenditure-report.component.scss'],
    imports: [FormsModule, ReactiveFormsModule, Select2, SelectCurrencyControlComponent, NgxPrintDirective, LoadingRotateDashedComponent, NoDataAvailableComponent, CurrencyPipe, TranslateModule]
})
export class IncomeAndExpenditureReportComponent implements OnInit {

  public availableYears: number[] = [];
  public yearOptions: Select2Data = [];
  public comparisonYears: number[] = [];
  public incomeByYear: ReportYearMap = {};
  public expenseByYear: ReportYearMap = {};
  public incomeLabels: string[] = [];
  public expenseLabels: string[] = [];
  public subscriptions: Subscription[] = [];
  public showData = false;
  public default_currency = 80;
  public currencyCode = '';
  public searchForm!: UntypedFormGroup;

  constructor(
    public reportingService: FinanceReportingService,
    public receiptSettingService: ContributionReceiptSettingService,
    public contributionService: ContributionService
  ) { }

  ngOnInit(): void {
    this.setupSearchForm();
    this.fetchAvailableYears();
    this.fetchReceiptSettings();
  }

  setupSearchForm() {
    const currentYear = new Date().getFullYear();

    this.searchForm = new UntypedFormGroup({
      years: new UntypedFormControl([currentYear]),
      currency_id: new UntypedFormControl(this.default_currency)
    });
  }

  fetchReportData() {
    this.showData = false;

    const years = this.getSelectedYears();
    const params: {
      year?: number;
      years?: number[];
      currency_id: number;
    } = {
      currency_id: this.searchForm.value.currency_id,
      years
    };

    if (years.length === 1) {
      params.year = years[0];
    }

    const sub = this.reportingService.getIncomeAndExpenditureReport(params)
      .subscribe((data: any) => {
        this.showData = true;
        this.bindReportData(data);
      });

    this.subscriptions.push(sub);
  }

  fetchReceiptSettings() {
    const sub = this.receiptSettingService.fetchSettings().subscribe(settings => {
      this.default_currency = settings.default_currency;
      this.currencyCode = settings.default_currency_code;

      this.searchForm.patchValue({
        currency_id: this.default_currency
      });

      this.fetchReportData();
    });

    this.subscriptions.push(sub);
  }

  hasDataAvailable() {
    return this.getYearMapCount(this.incomeByYear) > 0 || this.getYearMapCount(this.expenseByYear) > 0;
  }

  get totalIncome() {
    return this.getGrandTotal(this.incomeByYear);
  }

  get totalExpenditure() {
    return this.getGrandTotal(this.expenseByYear);
  }

  get netBalance() {
    return this.totalIncome - this.totalExpenditure;
  }

  get summaryCurrencyCode() {
    return this.getCurrencyCode(this.incomeByYear)
      || this.getCurrencyCode(this.expenseByYear)
      || this.currencyCode;
  }

  getRowLabel(row: any) {
    return row?.contribution_type_name
      || row?.income_source_name
      || row?.payment_type_name
      || row?.expense_type_name
      || row?.expense_account_name
      || row?.category_name
      || row?.name
      || row?.title
      || row?.description
      || '-';
  }

  getAmountForYear(yearMap: ReportYearMap, label: string, year: number) {
    const row = yearMap[year]?.find((item) => this.getRowLabel(item) === label);
    return row ? this.getRowAmount(row) : 0;
  }

  getTotalForYear(yearMap: ReportYearMap, year: number) {
    return (yearMap[year] || []).reduce((total, row) => total + this.getRowAmount(row), 0);
  }

  getRowAmount(row: any) {
    return this.toNumber(
      row?.total_amount
      ?? row?.amount
      ?? row?.total
      ?? row?.net_amount
      ?? row?.value
      ?? 0
    ) || 0;
  }

  onYearsChange(event: Select2UpdateEvent) {
    const values = Array.isArray(event.value) ? event.value : [event.value];
    const years = values
      .map((value) => Number(value))
      .filter((year) => Number.isFinite(year));

    this.searchForm.patchValue({
      years: years.length ? years : [new Date().getFullYear()]
    }, { emitEvent: false });
  }

  ngOnDestroy() {
    this.subscriptions.forEach((sub) => sub.unsubscribe());
  }

  private fetchAvailableYears() {
    const sub = this.contributionService.getAvailableYears().subscribe((years: number[]) => {
      this.availableYears = [...years].map((year) => Number(year)).filter((year) => Number.isFinite(year)).sort((a, b) => b - a);
      this.yearOptions = this.availableYears.map((year) => ({
        value: year,
        label: `${year}`
      }));

      if (!this.getSelectedYears().length) {
        this.searchForm.patchValue({
          years: [this.availableYears[0] || new Date().getFullYear()]
        }, { emitEvent: false });
      }
    });

    this.subscriptions.push(sub);
  }

  private bindReportData(data: any) {
    this.incomeByYear = this.normalizeYearMap(data?.income);
    this.expenseByYear = this.normalizeYearMap(data?.expenses);
    this.comparisonYears = this.getComparisonYears();
    this.incomeLabels = this.collectLabels(this.incomeByYear);
    this.expenseLabels = this.collectLabels(this.expenseByYear);

    this.currencyCode = this.summaryCurrencyCode;
  }

  private normalizeYearMap(source: any): ReportYearMap {
    const yearMap: ReportYearMap = {};

    if (!source || typeof source !== 'object') {
      return yearMap;
    }

    Object.entries(source).forEach(([year, rows]) => {
      const numericYear = Number(year);
      if (!Number.isFinite(numericYear)) {
        return;
      }

      yearMap[numericYear] = Array.isArray(rows) ? rows : [];
    });

    return yearMap;
  }

  private getCurrencyCode(yearMap: ReportYearMap) {
    return Object.values(yearMap)
      .flat()
      .find((row) => !!row?.currency_code)?.currency_code;
  }

  private getSelectedYears() {
    const selectedYears = this.searchForm.value.years;

    const yearsArray = Array.isArray(selectedYears) ? selectedYears : [selectedYears];

    return yearsArray
      .map((year: any) => Number(year))
      .filter((year: number) => Number.isFinite(year))
      .sort((a: number, b: number) => a - b);
  }

  private getComparisonYears() {
    const payloadYears = [
      ...Object.keys(this.incomeByYear),
      ...Object.keys(this.expenseByYear)
    ].map((year) => Number(year)).filter((year) => Number.isFinite(year));

    return Array.from(new Set([...this.getSelectedYears(), ...payloadYears])).sort((a, b) => a - b);
  }

  private collectLabels(yearMap: ReportYearMap) {
    const labels = Object.values(yearMap)
      .flat()
      .map((row) => this.getRowLabel(row))
      .filter((label) => !!label);

    return Array.from(new Set(labels)).sort((a, b) => a.localeCompare(b));
  }

  private getYearMapCount(yearMap: ReportYearMap) {
    return Object.values(yearMap).reduce((total, rows) => total + rows.length, 0);
  }

  private getGrandTotal(yearMap: ReportYearMap) {
    return this.comparisonYears.reduce((total, year) => total + this.getTotalForYear(yearMap, year), 0);
  }

  private toNumber(value: any) {
    const numericValue = Number(value);
    return Number.isFinite(numericValue) ? numericValue : null;
  }
}