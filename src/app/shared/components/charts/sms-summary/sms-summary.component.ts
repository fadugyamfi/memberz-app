import { Component, OnDestroy, OnInit, input } from '@angular/core';
import { SmsAccountMessageService } from '../../../services/api/sms-account-message.service';
import * as chartData from '../../../data/chart/chartjs';
import { TranslateService, TranslateModule } from '@ngx-translate/core';
import { SelectYearControlComponent } from '../../forms/select-year-control/select-year-control.component';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';

import { LoadingRotateDashedComponent } from '../../forms/loading-rotate-dashed/loading-rotate-dashed.component';
import { NoDataAvailableComponent } from '../../forms/no-data-available/no-data-available.component';
import { NgChartsModule } from 'ng2-charts';

interface MessagingStats {
  trend: Array<any>,
  total_broadcasts: number,
  total_messages: number
}

@Component({
    selector: 'app-sms-summary',
    templateUrl: './sms-summary.component.html',
    styleUrls: ['./sms-summary.component.scss'],
    imports: [SelectYearControlComponent, ReactiveFormsModule, LoadingRotateDashedComponent, NoDataAvailableComponent, NgChartsModule, TranslateModule]
})
export class SmsSummaryComponent implements OnInit, OnDestroy {

  readonly title = input('SMS Messages Sent');

  private monthObjLabels = chartData.monthObjLabels;
  public labels: any[] = [];

  public barChartOptions = { ...chartData.barChartOptions, maintainAspectRatio: false, plugins: { legend: { display: false } } };
  public barChartType = chartData.barChartType;

  public chartData: any[] = [];
  public fetching = false;
  public yearControl = new FormControl<number | string>(new Date().getFullYear());
  private subs: Subscription[] = [];

  constructor(
    public messageService: SmsAccountMessageService,
    public translate: TranslateService
  ) { }

  ngOnInit(): void {
    this.loadSummary(new Date().getFullYear());
    this.subs.push(this.yearControl.valueChanges.subscribe(year => year && this.loadSummary(Number(year))));
  }

  ngOnDestroy(): void {
    this.subs.forEach(s => s.unsubscribe());
  }

  loadSummary(year: number) {
    this.fetching = true;
    this.chartData = [];

    this.subs.push(this.messageService.summary({ year }).subscribe({
      next: (response) => {
        const data = response as unknown as MessagingStats;
        this.fetching = false;
        if (!data.trend?.length) { return; }

        this.labels = data.trend.map(record => `${this.monthObjLabels[record.month]}`);
        this.chartData = [{
          data: data.trend.map(record => record.messages_sent),
          label: this.translate.instant('Messages Sent'),
          ...chartData.barChartColors[1],
          borderRadius: 4
        }];
      },
      error: () => { this.fetching = false; }
    }));
  }

  hasDataAvailable() {
    return this.chartData.length > 0;
  }
}
