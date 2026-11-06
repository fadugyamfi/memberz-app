import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule, ReactiveFormsModule, UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { ChartData } from 'chart.js';
import { NgChartsModule } from 'ng2-charts';
import { TranslateModule } from '@ngx-translate/core';
import { Subscription } from 'rxjs';
import { FinanceDashboardService } from '../../../services/api/finance-dashboard.service';
import * as chartData from '../../../data/chart/chartjs';
import { SelectYearControlComponent } from '../../forms/select-year-control/select-year-control.component';
import { LoadingRotateDashedComponent } from '../../forms/loading-rotate-dashed/loading-rotate-dashed.component';
import { NoDataAvailableComponent } from '../../forms/no-data-available/no-data-available.component';

@Component({
  selector: 'app-finance-expense-trend',
  templateUrl: './finance-expense-trend.component.html',
  styleUrls: ['./finance-expense-trend.component.scss'],
  imports: [FormsModule, ReactiveFormsModule, SelectYearControlComponent, LoadingRotateDashedComponent, NoDataAvailableComponent, NgChartsModule, TranslateModule]
})
export class FinanceExpenseTrendComponent implements OnInit, OnDestroy {

  public lineGraphOptions = chartData.lineGraphOptions;
  public chartData: ChartData<'line'> = { labels: [], datasets: [] };
  public showChart = true;
  public chartForm!: UntypedFormGroup;
  private sub?: Subscription;
  private formSub?: Subscription;

  constructor(public reportService: FinanceDashboardService) { }

  ngOnInit(): void {
    const year = new Date().getFullYear();
    this.chartForm = new UntypedFormGroup({ year: new UntypedFormControl(year) });
    this.formSub = this.chartForm.valueChanges.subscribe(v => this.fetchData(v.year));
    this.fetchData(year);
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    this.formSub?.unsubscribe();
  }

  fetchData(year: number | string | null) {
    this.showChart = false;
    this.sub?.unsubscribe();
    this.sub = this.reportService.getExpenseTrend(year ? Number(year) : null).subscribe((data: any) => {
      this.processChartData(data as any[]);
    });
  }

  processChartData(data: any[]) {
    const palette = chartData.expenseDoughnutColors;
    const months = Array.from(new Set(data.map(d => Number(d.month)))).sort((a, b) => a - b);
    const codes = Array.from(new Set(data.map(d => d.currency_code as string)));

    this.chartData = {
      labels: months.map(m => chartData.monthObjLabels[m]),
      datasets: codes.map((code, i) => ({
        label: code,
        tension: 0.4,
        borderColor: palette[i % palette.length],
        backgroundColor: palette[i % palette.length],
        data: months.map(m => Number(data.find(d => Number(d.month) === m && d.currency_code === code)?.amount ?? 0))
      }))
    };
    this.showChart = true;
  }

  hasDataAvailable() {
    return this.chartData.datasets.length > 0;
  }
}
