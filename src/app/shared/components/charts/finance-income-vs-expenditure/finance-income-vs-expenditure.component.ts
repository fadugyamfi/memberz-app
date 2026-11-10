import { Component, OnDestroy, OnInit } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule, ReactiveFormsModule, UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { ChartData, ChartOptions } from 'chart.js';
import { NgChartsModule } from 'ng2-charts';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { Subscription } from 'rxjs';
import { FinanceReportingService } from '../../../services/api/finance-reporting.services';
import { ContributionReceiptSettingService } from '../../../services/api/contribution-receipt-setting.service';
import * as chartData from '../../../data/chart/chartjs';
import { SelectYearControlComponent } from '../../forms/select-year-control/select-year-control.component';
import { SelectCurrencyControlComponent } from '../../forms/select-currency-control/select-currency-control.component';
import { LoadingRotateDashedComponent } from '../../forms/loading-rotate-dashed/loading-rotate-dashed.component';
import { NoDataAvailableComponent } from '../../forms/no-data-available/no-data-available.component';

const sumMonth = (map: any, key: number) =>
  ((map?.[key] ?? []) as any[]).reduce((t, r) => t + (Number(r.amount) || 0), 0);

@Component({
  selector: 'app-finance-income-vs-expenditure',
  templateUrl: './finance-income-vs-expenditure.component.html',
  imports: [FormsModule, ReactiveFormsModule, SelectYearControlComponent, SelectCurrencyControlComponent, LoadingRotateDashedComponent, NoDataAvailableComponent, NgChartsModule, TranslateModule, CurrencyPipe]
})
export class FinanceIncomeVsExpenditureComponent implements OnInit, OnDestroy {

  public chartData: ChartData<'bar' | 'line'> = { labels: [], datasets: [] };
  public chartOptions: ChartOptions<'bar' | 'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: { legend: { display: false } },
    scales: { y: { beginAtZero: true } }
  };
  public totals = { income: 0, expenses: 0, net: 0 };
  public currencyCode = '';
  public showChart = false;
  public hasData = false;
  public chartForm!: UntypedFormGroup;
  private sub?: Subscription;
  private subs: Subscription[] = [];

  constructor(
    private reportingService: FinanceReportingService,
    private receiptSettingService: ContributionReceiptSettingService,
    private translate: TranslateService
  ) { }

  ngOnInit(): void {
    this.chartForm = new UntypedFormGroup({
      year: new UntypedFormControl(new Date().getFullYear()),
      currency_id: new UntypedFormControl('')
    });

    // Wait for the default currency before the first fetch, then react to filter changes.
    this.subs.push(this.receiptSettingService.fetchSettings().subscribe(settings => {
      this.chartForm.patchValue({ currency_id: settings.default_currency }, { emitEvent: false });
      this.fetchData();
      this.subs.push(this.chartForm.valueChanges.subscribe(() => this.fetchData()));
    }));
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    this.subs.forEach(s => s.unsubscribe());
  }

  fetchData() {
    const { year, currency_id } = this.chartForm.value;
    if (!currency_id) { return; }

    this.showChart = false;
    this.sub?.unsubscribe();
    this.sub = this.reportingService
      .getIncomeAndExpenditureReport({ group_by: 'month', year: year ? Number(year) : undefined, currency_id })
      .subscribe((data: any) => this.processChartData(data, Number(year)));
  }

  processChartData(data: any, year: number) {
    const now = new Date();
    const last = year === now.getFullYear() ? now.getMonth() + 1 : 12;
    const months = Array.from({ length: last }, (_, i) => i + 1);

    const income = months.map(m => sumMonth(data?.income, m));
    const expenses = months.map(m => sumMonth(data?.expenses, m));

    const sum = (a: number[]) => a.reduce((t, v) => t + v, 0);
    this.totals = { income: sum(income), expenses: sum(expenses), net: sum(income) - sum(expenses) };
    const firstRow = [data?.income, data?.expenses].flatMap(m => Object.values(m ?? {}).flat() as any[]).find(r => r?.currency_code);
    this.currencyCode = firstRow?.currency_code ?? '';

    this.hasData = [...income, ...expenses].some(v => v !== 0);
    this.chartData = {
      labels: months.map(m => chartData.monthObjLabels[m]),
      datasets: [
        { type: 'bar', label: this.translate.instant('Income'), data: income, ...chartData.barChartColors[0], borderRadius: 4 },
        { type: 'bar', label: this.translate.instant('Expenditure'), data: expenses, ...chartData.expenseChartColors, borderRadius: 4 },
        { type: 'line', label: this.translate.instant('Net'), data: income.map((v, i) => v - expenses[i]), borderColor: '#22af47', backgroundColor: '#22af47', borderWidth: 2, pointRadius: 3, tension: 0.3 }
      ]
    };
    this.showChart = true;
  }
}
