import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Organisation } from '../../../shared/model/api/organisation';
import { SmsAccount } from '../../../shared/model/api/sms-account';
import { ContributionService } from '../../../shared/services/api/contribution.service';
import { OrganisationMemberService } from '../../../shared/services/api/organisation-member.service';
import { OrganisationSubscriptionService } from '../../../shared/services/api/organisation-subscription.service';
import { OrganisationService } from '../../../shared/services/api/organisation.service';
import { SmsAccountService } from '../../../shared/services/api/sms-account.service';
import * as chartData from './../../../shared/data/dashboard/university';
import { Configuration, ChartistModule } from 'ng-chartist';
import { AsyncPipe } from '@angular/common';
import { FeatherIconsComponent } from '../../../shared/components/feather-icons/feather-icons.component';
import { CountToDirective } from '../../../shared/directives/count-to.directive';
import { TranslateModule } from '@ngx-translate/core';
import { Observable } from 'rxjs';
import { SubscriptionStatusComponent } from '../subscription-status/subscription-status.component';

@Component({
    selector: 'app-general-statistics',
    templateUrl: './general-statistics.component.html',
    styleUrls: ['./general-statistics.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FeatherIconsComponent, CountToDirective, ChartistModule, AsyncPipe, TranslateModule, SubscriptionStatusComponent]
})
export class GeneralStatisticsComponent implements OnInit {

  public chart4 = chartData.chart4;
  public organisation: Organisation | null = null;
  public smsAccount: SmsAccount | null = null;
  public currentYear: number = new Date().getFullYear();

  public unapprovedMemberships$!: Observable<object>;
  public contributionSummary$!: Observable<object>;

  public configuration: Configuration = {
    type: chartData.chart4.type,
    data: chartData.chart4.data,
    options: chartData.chart4.options,
    responsiveOptions: chartData.chart4.responsiveOptions
  };

  constructor(
    public organisationService: OrganisationService,
    public orgSubscriptionService: OrganisationSubscriptionService,
    public smsAccountService: SmsAccountService,
    public membershipService: OrganisationMemberService,
    public contributionService: ContributionService,
    public router: Router
  ) { }

  ngOnInit(): void {
    this.currentYear = new Date().getFullYear();
    this.organisation = this.organisationService.getActiveOrganisation();
    this.smsAccount = this.smsAccountService.getOrganisationAccount();

    this.fetchUnapprovedMemberships();
    this.fetchContributionSummary();
  }

  fetchUnapprovedMemberships() {
    this.unapprovedMemberships$ = this.membershipService.count({
      organisation_id: this.organisation?.id,
      approved: 0
    });
  }

  fetchContributionSummary() {
    this.contributionSummary$ = this.contributionService.getSummary({ year: this.currentYear });
  }

  navigateToPendingApprovals() {
    this.router.navigate(['/organisation/memberships/pending-approvals']);
  }
}
