import { Component, OnInit } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ExcelService } from '../../../../shared/services/excel.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { NgxPrintDirective } from 'ngx-print';
import { ContributionReceiptSettingService } from '../../../../shared/services/api/contribution-receipt-setting.service';
import { FinanceReportingService } from '../../../../shared/services/api/finance-reporting.services';
import { SelectCurrencyControlComponent } from '../../../../shared/components/forms/select-currency-control/select-currency-control.component';
import { LoadingRotateDashedComponent } from '../../../../shared/components/forms/loading-rotate-dashed/loading-rotate-dashed.component';
import { NoDataAvailableComponent } from '../../../../shared/components/forms/no-data-available/no-data-available.component';
import { ContributionService } from '../../../../shared/services/api/contribution.service';
import { SelectYearControlComponent } from '../../../../shared/components/forms/select-year-control/select-year-control.component';
import { SelectMonthControlComponent } from '../../../../shared/components/forms/select-month-control/select-month-control.component';
import { monthObjLabels } from '../../../../shared/data/chart/chartjs';
import { NgChartsModule } from 'ng2-charts';
import { ChartData, ChartOptions } from 'chart.js';
import { Select2, Select2Data, Select2UpdateEvent } from 'ng-select2-component';

type ReportPeriodMap = Record<number, any[]>;
type ReportRow = { label: string; amounts: number[]; total: number; expenseTypeId?: number };

@Component({
    selector: 'app-income-and-expenditure-report',
    templateUrl: './income-and-expenditure-report.component.html',
    styleUrls: ['./income-and-expenditure-report.component.scss'],
    imports: [RouterLink, FormsModule, ReactiveFormsModule, Select2, SelectYearControlComponent, SelectMonthControlComponent, NgChartsModule, SelectCurrencyControlComponent, NgxPrintDirective, LoadingRotateDashedComponent, NoDataAvailableComponent, CurrencyPipe, TranslateModule]
})
export class IncomeAndExpenditureReportComponent implements OnInit {

  public availableYears: number[] = [];
  public yearOptions: Select2Data = [];
  public columns: { key: number; label: string }[] = [];
  public incomeByPeriod: ReportPeriodMap = {};
  public expenseByPeriod: ReportPeriodMap = {};
  public incomeRows: ReportRow[] = [];
  public expenseRows: ReportRow[] = [];
  public incomeTotals: number[] = [];
  public expenseTotals: number[] = [];
  public netTotals: number[] = [];
  public reportTitle = '';
  public showCharts = false;
  private reportSub?: Subscription;
  private lastParamsKey = '';
  private autoRun = false;
  public chartData: ChartData<'bar' | 'line'> = { labels: [], datasets: [] };
  public chartOptions: ChartOptions<'bar' | 'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: { legend: { position: 'bottom' } },
    scales: { y: { beginAtZero: true } }
  };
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
    public contributionService: ContributionService,
    public excelService: ExcelService,
    private translate: TranslateService
  ) { }

  ngOnInit(): void {
    this.setupSearchForm();
    this.fetchAvailableYears();
    this.fetchReceiptSettings();
  }

  setupSearchForm() {
    const currentYear = new Date().getFullYear();

    this.searchForm = new UntypedFormGroup({
      view: new UntypedFormControl('month'),
      year: new UntypedFormControl(currentYear),
      month: new UntypedFormControl(''),
      years: new UntypedFormControl([currentYear]),
      currency_id: new UntypedFormControl(this.default_currency)
    });

    // Re-run whenever a filter actually changes so the table never disagrees with the controls.
    this.subscriptions.push(this.searchForm.valueChanges.subscribe(() => {
      if (this.autoRun && this.paramsKey() !== this.lastParamsKey) {
        this.fetchReportData();
      }
    }));
  }

  private paramsKey() {
    const { view, currency_id, year, month, years } = this.searchForm.value;
    return JSON.stringify(view === 'month' ? [view, currency_id, year, month] : [view, currency_id, this.getSelectedYears()]);
  }

  fetchReportData() {
    this.showData = false;
    this.lastParamsKey = this.paramsKey();
    this.reportSub?.unsubscribe();

    const { view, currency_id, year, month } = this.searchForm.value;
    let params: any;

    if (view === 'month') {
      params = { currency_id, group_by: 'month', year, month: month || null };
    } else {
      const years = this.getSelectedYears();
      params = { currency_id, years };

      if (years.length === 1) {
        params.year = years[0];
      }
    }

    this.reportSub = this.reportingService.getIncomeAndExpenditureReport(params)
      .subscribe((data: any) => {
        this.showData = true;
        this.bindReportData(data);
      });
  }

  fetchReceiptSettings() {
    const sub = this.receiptSettingService.fetchSettings().subscribe(settings => {
      this.default_currency = settings.default_currency;
      this.currencyCode = settings.default_currency_code;

      this.searchForm.patchValue({
        currency_id: this.default_currency
      }, { emitEvent: false });

      this.fetchReportData();
      this.autoRun = true;
    });

    this.subscriptions.push(sub);
  }

  hasDataAvailable() {
    return this.getPeriodMapCount(this.incomeByPeriod) > 0 || this.getPeriodMapCount(this.expenseByPeriod) > 0;
  }

  get totalIncome() {
    return this.sum(this.incomeTotals);
  }

  get totalExpenditure() {
    return this.sum(this.expenseTotals);
  }

  get netBalance() {
    return this.totalIncome - this.totalExpenditure;
  }

  get summaryCurrencyCode() {
    return this.getCurrencyCode(this.incomeByPeriod)
      || this.getCurrencyCode(this.expenseByPeriod)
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

    if (this.autoRun && this.paramsKey() !== this.lastParamsKey) {
      this.fetchReportData();
    }
  }

  ledgerParams(row: ReportRow) {
    const { view, year, month, currency_id } = this.searchForm.value;
    const pad = (n: number) => String(n).padStart(2, '0');
    let start_date: string;
    let end_date: string;

    if (view === 'month') {
      const y = Number(year);
      const m = Number(month);
      start_date = m ? `${y}-${pad(m)}-01` : `${y}-01-01`;
      end_date = m ? `${y}-${pad(m)}-${pad(new Date(y, m, 0).getDate())}` : `${y}-12-31`;
    } else {
      const years = this.getSelectedYears();
      start_date = `${years[0]}-01-01`;
      end_date = `${years[years.length - 1]}-12-31`;
    }

    return { expense_type_id: row.expenseTypeId, currency_id, start_date, end_date };
  }

  exportToExcel(): void {
    const t = (k: string) => this.translate.instant(k);
    const toRow = (section: string, label: string, amounts: number[], total: number) => {
      const out: any = { [t('Section')]: t(section), [t('Type')]: label };
      this.columns.forEach((c, i) => out[c.label] = amounts[i]);
      out[t('Total')] = total;
      return out;
    };

    const rows = [
      ...this.incomeRows.map((r) => toRow('Income', r.label, r.amounts, r.total)),
      toRow('Income', t('Total'), this.incomeTotals, this.totalIncome),
      ...this.expenseRows.map((r) => toRow('Expenditure', r.label, r.amounts, r.total)),
      toRow('Expenditure', t('Total'), this.expenseTotals, this.totalExpenditure),
      toRow('Net', t('Net'), this.netTotals, this.netBalance)
    ];

    const { view, year } = this.searchForm.value;
    const period = view === 'month' ? `${year}` : this.getSelectedYears().join('_');
    this.excelService.generateExcel(rows, `income_and_expenditure_${period}`);
  }

  ngOnDestroy() {
    this.reportSub?.unsubscribe();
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
    this.incomeByPeriod = this.normalizePeriodMap(data?.income);
    this.expenseByPeriod = this.normalizePeriodMap(data?.expenses);
    this.columns = this.getColumns();

    this.incomeRows = this.buildRows(this.incomeByPeriod, this.collectLabels(this.incomeByPeriod));
    this.expenseRows = this.buildRows(this.expenseByPeriod, this.collectLabels(this.expenseByPeriod));
    this.incomeTotals = this.columns.map((c) => this.columnTotal(this.incomeByPeriod, c.key));
    this.expenseTotals = this.columns.map((c) => this.columnTotal(this.expenseByPeriod, c.key));
    this.netTotals = this.incomeTotals.map((total, i) => total - this.expenseTotals[i]);

    this.currencyCode = this.summaryCurrencyCode;
    this.reportTitle = this.buildTitle();
    this.chartData = {
      labels: this.columns.map((c) => c.label),
      datasets: [
        { type: 'bar', label: this.translate.instant('Income'), data: this.incomeTotals, backgroundColor: 'rgba(40, 167, 69, 0.75)' },
        { type: 'bar', label: this.translate.instant('Expenditure'), data: this.expenseTotals, backgroundColor: 'rgba(220, 53, 69, 0.75)' },
        { type: 'line', label: this.translate.instant('Net'), data: this.netTotals, borderColor: '#4466f2', backgroundColor: '#4466f2', tension: 0.25 }
      ]
    };
  }

  private buildRows(periodMap: ReportPeriodMap, labels: string[]): ReportRow[] {
    return labels.map((label) => {
      const amounts = this.columns.map((c) =>
        (periodMap[c.key] || [])
          .filter((row) => this.getRowLabel(row) === label)
          .reduce((total, row) => total + this.getRowAmount(row), 0));
      const expenseTypeId = Object.values(periodMap).flat().find((row) => this.getRowLabel(row) === label)?.expense_type_id;
      return { label, amounts, total: this.sum(amounts), expenseTypeId };
    });
  }

  private columnTotal(periodMap: ReportPeriodMap, key: number) {
    return (periodMap[key] || []).reduce((total, row) => total + this.getRowAmount(row), 0);
  }

  private sum(values: number[]) {
    return values.reduce((total, value) => total + value, 0);
  }

  private buildTitle() {
    const base = this.translate.instant('Income & Expenditure');
    const code = this.currencyCode ? ` (${this.currencyCode})` : '';

    if (this.searchForm.value.view !== 'month') {
      return `${base} — ${this.columns.map((c) => c.label).join(', ')}${code}`;
    }

    const { year, month } = this.searchForm.value;
    const first = this.columns[0]?.label;
    const last = this.columns[this.columns.length - 1]?.label;
    const range = first === last ? first : `${first}–${last}`;
    const period = month ? new Date(2000, Number(month) - 1, 1).toLocaleString('en', { month: 'long' }) : range;

    return `${base} — ${period} ${year}${code}`;
  }

  private normalizePeriodMap(source: any): ReportPeriodMap {
    const periodMap: ReportPeriodMap = {};

    if (!source || typeof source !== 'object') {
      return periodMap;
    }

    Object.entries(source).forEach(([period, rows]) => {
      const numericPeriod = Number(period);
      if (!Number.isFinite(numericPeriod)) {
        return;
      }

      periodMap[numericPeriod] = Array.isArray(rows) ? rows : [];
    });

    return periodMap;
  }

  private getCurrencyCode(yearMap: ReportPeriodMap) {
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

  private getColumns() {
    const payloadKeys = [
      ...Object.keys(this.incomeByPeriod),
      ...Object.keys(this.expenseByPeriod)
    ].map((key) => Number(key)).filter((key) => Number.isFinite(key));

    if (this.searchForm.value.view === 'month') {
      const now = new Date();
      const lastMonth = Number(this.searchForm.value.year) === now.getFullYear() ? now.getMonth() + 1 : 12;

      return Array.from(new Set(payloadKeys))
        .sort((a, b) => a - b)
        .filter((key) => key <= lastMonth)
        .map((key) => ({ key, label: monthObjLabels[key] }));
    }

    return Array.from(new Set([...this.getSelectedYears(), ...payloadKeys]))
      .sort((a, b) => a - b)
      .map((key) => ({ key, label: `${key}` }));
  }

  private collectLabels(yearMap: ReportPeriodMap) {
    const labels = Object.values(yearMap)
      .flat()
      .map((row) => this.getRowLabel(row))
      .filter((label) => !!label);

    return Array.from(new Set(labels)).sort((a, b) => a.localeCompare(b));
  }

  private getPeriodMapCount(periodMap: ReportPeriodMap) {
    return Object.values(periodMap).reduce((total, rows) => total + rows.length, 0);
  }

  private toNumber(value: any) {
    const numericValue = Number(value);
    return Number.isFinite(numericValue) ? numericValue : null;
  }
}