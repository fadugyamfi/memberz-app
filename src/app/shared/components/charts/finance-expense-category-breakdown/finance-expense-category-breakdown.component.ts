import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule, ReactiveFormsModule, UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { ChartData } from 'chart.js';
import { NgChartsModule } from 'ng2-charts';
import { TranslateModule } from '@ngx-translate/core';
import { Subscription } from 'rxjs';
import { FinanceDashboardService } from '../../../services/api/finance-dashboard.service';
import * as chartData from '../../../data/chart/chartjs';
import { SelectYearControlComponent } from '../../forms/select-year-control/select-year-control.component';
import { SelectMonthControlComponent } from '../../forms/select-month-control/select-month-control.component';
import { LoadingRotateDashedComponent } from '../../forms/loading-rotate-dashed/loading-rotate-dashed.component';
import { NoDataAvailableComponent } from '../../forms/no-data-available/no-data-available.component';

@Component({
  selector: 'app-finance-expense-category-breakdown',
  templateUrl: './finance-expense-category-breakdown.component.html',
  styleUrls: ['./finance-expense-category-breakdown.component.scss'],
  imports: [FormsModule, ReactiveFormsModule, SelectYearControlComponent, SelectMonthControlComponent, LoadingRotateDashedComponent, NoDataAvailableComponent, NgChartsModule, TranslateModule]
})
export class FinanceExpenseCategoryBreakdownComponent implements OnInit, OnDestroy {

  public doughnutChartOptions = chartData.doughnutChartOptions;
  public doughnutChartData: ChartData<'doughnut'> = { labels: [], datasets: [] };
  public currencyCodes: string[] = [];
  public showChart = true;
  public chartForm!: UntypedFormGroup;
  private sub?: Subscription;
  private formSub?: Subscription;

  constructor(public reportService: FinanceDashboardService) { }

  ngOnInit(): void {
    const now = new Date();
    this.chartForm = new UntypedFormGroup({
      month: new UntypedFormControl(now.getMonth() + 1),
      year: new UntypedFormControl(now.getFullYear())
    });
    this.formSub = this.chartForm.valueChanges.subscribe(v => this.fetchData(v.month, v.year));
    this.fetchData(now.getMonth() + 1, now.getFullYear());
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    this.formSub?.unsubscribe();
  }

  fetchData(month: number | string | null, year: number | string | null) {
    this.showChart = false;
    this.sub?.unsubscribe();
    this.sub = this.reportService
      .getExpenseCategoryBreakdown(month ? Number(month) : null, year ? Number(year) : null)
      .subscribe((data: any) => this.processChartData(data as any[]));
  }

  processChartData(data: any[]) {
    const labels = Array.from(new Set(data.map(d => d.expense_type_name as string)));
    this.currencyCodes = Array.from(new Set(data.map(d => d.currency_code as string)));

    this.doughnutChartData = {
      labels,
      datasets: this.currencyCodes.map(code => ({
        label: code,
        data: labels.map(l => Number(data.find(d => d.expense_type_name === l && d.currency_code === code)?.amount ?? 0)),
        backgroundColor: chartData.expenseDoughnutColors
      }))
    };
    this.showChart = true;
  }

  hasDataAvailable() {
    return this.doughnutChartData.datasets.length > 0;
  }
}
