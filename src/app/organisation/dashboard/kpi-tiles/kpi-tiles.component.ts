import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AsyncPipe, DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import moment from 'moment';
import { catchError, forkJoin, map, Observable, of, shareReplay } from 'rxjs';
import { FeatherIconsComponent } from '../../../shared/components/feather-icons/feather-icons.component';
import { AdminHasPermissionDirective } from '../../../shared/directives/admin-has-permission.directive';
import { CountToDirective } from '../../../shared/directives/count-to.directive';
import { ContributionService } from '../../../shared/services/api/contribution.service';
import { FinanceDashboardService } from '../../../shared/services/api/finance-dashboard.service';
import { OrganisationEventService } from '../../../shared/services/api/organisation-event.service';
import { OrganisationGroupService } from '../../../shared/services/api/organisation-group.service';
import { OrganisationMemberService } from '../../../shared/services/api/organisation-member.service';
import { OrganisationService } from '../../../shared/services/api/organisation.service';
import { SmsAccountMessageService } from '../../../shared/services/api/sms-account-message.service';
import { SmsAccountService } from '../../../shared/services/api/sms-account.service';

const safe = <T>(o: Observable<T>) => o.pipe(catchError(() => of(null)));

@Component({
  selector: 'app-dashboard-kpi-tiles',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AsyncPipe, DatePipe, DecimalPipe, RouterLink, TranslateModule, FeatherIconsComponent, AdminHasPermissionDirective, CountToDirective],
  template: `
<div class="row dashboard-grid">
  <div class="col-xl-3 col-sm-6">
    <div class="card">
      <div class="card-body d-flex align-items-start gap-3">
        <span class="icon-chip chip-primary"><app-feather-icons [icon]="'users'"></app-feather-icons></span>
        <div style="min-width: 0">
          <p class="small text-muted text-uppercase fw-semibold mb-1">{{ 'Members' | translate }}</p>
          <h3 class="fw-bold mb-0 text-nowrap"><span [CountTo]="$any(members$ | async)?.count || 0" [from]="0" [duration]="1"></span></h3>
        </div>
      </div>
      <div class="card-footer d-flex justify-content-between align-items-center gap-2 small text-muted py-3">
        <span>{{ 'Pending approval' | translate }}: {{ $any(pending$ | async)?.count || 0 }}</span>
        <a [routerLink]="['/organisation/memberships/pending-approvals']" class="fw-semibold"
           adminHasPermission="memberships:registrations:approve">{{ 'Review' | translate }}</a>
      </div>
    </div>
  </div>

  <div class="col-xl-3 col-sm-6">
    <div class="card">
      <div class="card-body d-flex align-items-start gap-3">
        <span class="icon-chip chip-secondary"><app-feather-icons [icon]="'calendar'"></app-feather-icons></span>
        <div style="min-width: 0">
          <p class="small text-muted text-uppercase fw-semibold mb-1">{{ 'Upcoming events' | translate }}</p>
          <h3 class="fw-bold mb-0 text-nowrap"><span [CountTo]="$any(events$ | async)?.count || 0" [from]="0" [duration]="1"></span></h3>
        </div>
      </div>
      <div class="card-footer d-flex justify-content-between align-items-center gap-2 small text-muted py-3">
        @if (nextEvent$ | async; as next) {
          <span>{{ 'Next' | translate }}: {{ next.start_dt | date: 'EEE d MMM' }}</span>
        } @else {
          <span>{{ 'Nothing scheduled' | translate }}</span>
        }
        <a [routerLink]="['/organisation/events/calendar']" class="fw-semibold"
           adminHasPermission="events:calendar:view">{{ 'Calendar' | translate }}</a>
      </div>
    </div>
  </div>

  <div class="col-xl-3 col-sm-6">
    <div class="card">
      <div class="card-body d-flex align-items-start gap-3">
        <span class="icon-chip chip-warning"><app-feather-icons [icon]="'smartphone'"></app-feather-icons></span>
        <div style="min-width: 0">
          <p class="small text-muted text-uppercase fw-semibold mb-1">{{ 'SMS credits' | translate }}</p>
          <h3 class="fw-bold mb-0 text-nowrap"><span [CountTo]="smsBalance" [from]="0" [duration]="1"></span></h3>
        </div>
      </div>
      <div class="card-footer d-flex justify-content-between align-items-center gap-2 small text-muted py-3">
        <span>{{ (smsSent$ | async) || 0 }} {{ 'sent this month' | translate }}</span>
        <a [routerLink]="['/organisation/messaging/purchase-credits']" class="fw-semibold"
           adminHasPermission="messaging:purchase-credits:view">{{ 'Buy credits' | translate }}</a>
      </div>
    </div>
  </div>

  <div class="col-xl-3 col-sm-6">
    <div class="card">
      @if (financeEnabled) {
        <div class="card-body d-flex align-items-start gap-3">
          <span class="icon-chip chip-success"><app-feather-icons [icon]="'trending-up'"></app-feather-icons></span>
          <div style="min-width: 0">
            <p class="small text-muted text-uppercase fw-semibold mb-1">{{ 'Income' | translate }} {{ year }}</p>
            <h3 class="fw-bold mb-0 text-nowrap">
              @if (finance$ | async; as f) { {{ f.code }} {{ f.income | number: '1.0-0' }} } @else { — }
            </h3>
          </div>
        </div>
        <div class="card-footer d-flex justify-content-between align-items-center gap-2 small text-muted py-3">
          @if (finance$ | async; as f) { <span>{{ 'Expenses' | translate }}: {{ f.code }} {{ f.expenses | number: '1.0-0' }}</span> } @else { <span></span> }
          <a [routerLink]="['/organisation/finance/dashboard']" class="fw-semibold"
             adminHasPermission="finance:dashboard:view">{{ 'Finance' | translate }}</a>
        </div>
      } @else {
        <div class="card-body d-flex align-items-start gap-3">
          <span class="icon-chip chip-success"><app-feather-icons [icon]="'layers'"></app-feather-icons></span>
          <div style="min-width: 0">
            <p class="small text-muted text-uppercase fw-semibold mb-1">{{ 'Groups' | translate }}</p>
            <h3 class="fw-bold mb-0 text-nowrap"><span [CountTo]="$any(groups$ | async)?.count || 0" [from]="0" [duration]="1"></span></h3>
          </div>
        </div>
        <div class="card-footer small text-muted py-3">
          <a [routerLink]="['/organisation/memberships/groups']" class="fw-semibold"
             adminHasPermission="settings:groups:view">{{ 'Manage groups' | translate }}</a>
        </div>
      }
    </div>
  </div>
</div>`
})
export class KpiTilesComponent {
  public year = new Date().getFullYear();
  public financeEnabled: boolean;
  public smsBalance: number;

  public members$: Observable<any>;
  public pending$: Observable<any>;
  public events$: Observable<any>;
  public nextEvent$: Observable<any>;
  public smsSent$: Observable<number>;
  public groups$: Observable<any>;
  public finance$: Observable<{ code: string; income: number; expenses: number } | null>;

  constructor(
    organisationService: OrganisationService,
    membershipService: OrganisationMemberService,
    eventService: OrganisationEventService,
    smsAccountService: SmsAccountService,
    smsMessageService: SmsAccountMessageService,
    contributionService: ContributionService,
    financeDashboardService: FinanceDashboardService,
    groupService: OrganisationGroupService
  ) {
    this.financeEnabled = !!organisationService.getActiveOrganisation()?.active_subscription?.canAccessFinance();
    this.smsBalance = smsAccountService.getOrganisationAccount()?.balance || 0;

    this.members$ = safe(membershipService.count({ approved: 1 }));
    this.pending$ = safe(membershipService.count({ approved: 0 }));
    this.events$ = safe(eventService.count({ start_dt_gte: moment().utc().format('YYYY-MM-DD') }));
    this.nextEvent$ = eventService.getAll({
      page: 1, limit: 1, sort: 'start_dt:asc', start_dt_gt: moment().utc().format('YYYY-MM-DD HH:00')
    }).pipe(map((e: any[]) => e?.[0] ?? null), catchError(() => of(null)));
    this.smsSent$ = smsMessageService.summary({ year: this.year }).pipe(
      map((s: any) => s?.trend?.find((t: any) => Number(t.month) === new Date().getMonth() + 1)?.messages_sent || 0),
      catchError(() => of(0))
    );

    // Finance and group requests are only made for the tile that is shown.
    this.groups$ = this.financeEnabled ? of(null) : safe(groupService.count({}));

    // Expenses are summed only in the income currency — never mix currencies.
    this.finance$ = !this.financeEnabled ? of(null) : forkJoin({
      income: contributionService.getSummary({ year: this.year }),
      expenses: financeDashboardService.getExpenseTrend(this.year)
    }).pipe(
      map(({ income, expenses }: any) => {
        const code = income?.currency?.currency_code;
        return {
          code,
          income: Number(income?.year) || 0,
          expenses: (expenses || []).filter((r: any) => r.currency_code === code)
            .reduce((t: number, r: any) => t + (Number(r.amount) || 0), 0)
        };
      }),
      catchError(() => of(null)),
      shareReplay(1)
    );
  }
}
