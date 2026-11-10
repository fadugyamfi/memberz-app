import { Component } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { DatePipe } from '@angular/common';
import { MembershipOverviewComponent } from './membership-overview/membership-overview.component';
import { SmsSummaryComponent } from '../../shared/components/charts/sms-summary/sms-summary.component';
import { FinanceIncomeVsExpenditureComponent } from '../../shared/components/charts/finance-income-vs-expenditure/finance-income-vs-expenditure.component';
import { FinanceAccountBalancesComponent } from '../../shared/components/charts/finance-account-balances/finance-account-balances.component';
import { UpcomingEventsComponent } from '../../shared/components/upcoming-events/upcoming-events.component';
import { AdminHasPermissionDirective } from '../../shared/directives/admin-has-permission.directive';
import { AuthService } from '../../shared/services/api/auth.service';
import { OrganisationService } from '../../shared/services/api/organisation.service';
import { SubscriptionStatusComponent } from './subscription-status/subscription-status.component';
import { KpiTilesComponent } from './kpi-tiles/kpi-tiles.component';
import { QuickActionsComponent } from './quick-actions/quick-actions.component';
import { CelebrationsComponent } from './celebrations/celebrations.component';
import { RecentActivityComponent } from './recent-activity/recent-activity.component';
import { Organisation } from '../../shared/model/api/organisation';

@Component({
    selector: 'app-dashboard',
    templateUrl: './dashboard.component.html',
    imports: [
      DatePipe, TranslateModule, MembershipOverviewComponent, SmsSummaryComponent, FinanceIncomeVsExpenditureComponent,
      FinanceAccountBalancesComponent, UpcomingEventsComponent, AdminHasPermissionDirective, SubscriptionStatusComponent,
      KpiTilesComponent, QuickActionsComponent, CelebrationsComponent, RecentActivityComponent
    ]
})
export class DashboardComponent {

  public organisation: Organisation | null;
  public financeEnabled = false;
  public today = new Date();

  constructor(
    public authService: AuthService,
    public organisationService: OrganisationService
  ) {
    this.organisation = this.organisationService.getActiveOrganisation();
    this.financeEnabled = !!this.organisation?.active_subscription?.canAccessFinance();
  }

  greeting(): string {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  }
}
