import { Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ChartConfiguration, ChartData, ChartType } from 'chart.js';
import { NgChartsModule } from 'ng2-charts';
import * as chartData from '../../../shared/data/chart/chartjs';
import { OrganisationMemberService } from '../../../shared/services/api/organisation-member.service';
import { OrganisationService } from '../../../shared/services/api/organisation.service';
import { LoadingRotateDashedComponent } from '../../../shared/components/forms/loading-rotate-dashed/loading-rotate-dashed.component';
import { NoDataAvailableComponent } from '../../../shared/components/forms/no-data-available/no-data-available.component';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'app-membership-overview',
    templateUrl: './membership-overview.component.html',
    styleUrls: ['./membership-overview.component.scss'],
    imports: [NgChartsModule, RouterLink, LoadingRotateDashedComponent, NoDataAvailableComponent, TranslateModule]
})
export class MembershipOverviewComponent implements OnInit {

  public doughnutChartData: ChartData<'doughnut'> = { labels: [], datasets: [] };
  public doughnutChartOptions: ChartConfiguration<'doughnut'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '70%',
    plugins: { legend: { display: false } }
  };
  public doughnutChartType: ChartType = 'doughnut';
  public renderChart = false;
  public total = 0;
  public legend: { name: string; n: number; color: string }[] = [];

  constructor(
    public organisationMemberService: OrganisationMemberService,
    public organisationService: OrganisationService
  ) { }

  ngOnInit(): void {
    if (!this.organisationService.getActiveOrganisation()) { return; }

    this.organisationMemberService.statistics().subscribe({
      next: (results: any[]) => {
        const colors = chartData.membershipDoughnutColors;
        this.legend = results.map((item, i) => ({ name: item.name, n: Number(item.value), color: colors[i % colors.length] }));
        this.total = this.legend.reduce((t, c) => t + c.n, 0);
        // A fresh object: ng2-charts doesn't see in-place mutation.
        this.doughnutChartData = {
          labels: this.legend.map(c => c.name),
          datasets: [{ data: this.legend.map(c => c.n), backgroundColor: this.legend.map(c => c.color), borderWidth: 2 }]
        };
        this.renderChart = true;
      },
      error: () => { this.renderChart = true; }
    });
  }
}
