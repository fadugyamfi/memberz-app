import { Component, signal } from '@angular/core';
import { NgClass } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import moment from 'moment';
import { catchError, of } from 'rxjs';
import { FeatherIconsComponent } from '../../../shared/components/feather-icons/feather-icons.component';
import { AdminHasPermissionDirective } from '../../../shared/directives/admin-has-permission.directive';
import { ExpenseRequestService } from '../../../shared/services/api/expense-request.service';
import { OrganisationEventService } from '../../../shared/services/api/organisation-event.service';
import { OrganisationService } from '../../../shared/services/api/organisation.service';

interface QuickAction {
  label: string; icon: string; tone: string; permission?: string; finance?: boolean;
  link: () => any[]; title?: () => string | null; badge?: () => number;
}

@Component({
  selector: 'app-dashboard-quick-actions',
  imports: [NgClass, RouterLink, TranslateModule, FeatherIconsComponent, AdminHasPermissionDirective],
  template: `
<div class="card">
  <div class="card-header d-flex flex-wrap justify-content-between align-items-baseline gap-2">
    <h5 class="mb-0">{{ 'Quick Actions' | translate }}</h5>
    <span class="small text-muted">{{ 'Only actions your role can use are shown' | translate }}</span>
  </div>
  <div class="card-body">
    <nav class="quick-actions-grid" [attr.aria-label]="'Quick Actions' | translate">
      @for (a of actions; track a.label) {
        <a class="quick-action" [routerLink]="a.link()" [adminHasPermission]="a.permission" [attr.title]="a.title ? a.title() : null">
          <span class="icon-chip d-flex align-items-center round" [ngClass]="'chip-' + a.tone"><app-feather-icons [icon]="a.icon"></app-feather-icons></span>
          <span>{{ a.label | translate }}</span>
          @if (a.badge && a.badge() > 0) {
            <span class="badge rounded-pill bg-danger">{{ a.badge() }}<span class="visually-hidden"> {{ 'pending' | translate }}</span></span>
          }
        </a>
      }
    </nav>
  </div>
</div>`
})
export class QuickActionsComponent {
  private todayEvent = signal<any>(null);
  private pendingRequests = signal(0);
  public actions: QuickAction[];

  constructor(organisationService: OrganisationService, eventService: OrganisationEventService, expenseRequestService: ExpenseRequestService) {
    const finance = !!organisationService.getActiveOrganisation()?.active_subscription?.canAccessFinance();
    const to = (url: string) => () => [url];

    this.actions = ([
      { label: 'Add Member', icon: 'user-plus', tone: 'primary', permission: 'memberships:profiles:add', link: to('/organisation/memberships/add') },
      { label: 'Broadcast SMS', icon: 'send', tone: 'secondary', permission: 'messaging:broadcast:view', link: to('/organisation/messaging/broadcast') },
      { label: 'New Event', icon: 'calendar', tone: 'purple', permission: 'events:manage:add', link: to('/organisation/events/list') },
      {
        label: 'Record Attendance', icon: 'check-square', tone: 'success', permission: 'events:manage:edit',
        link: () => this.todayEvent() ? ['/organisation/events/record-attendance', this.todayEvent().id] : ['/organisation/events/list'],
        title: () => this.todayEvent()?.event_name ?? null
      },
      { label: 'Record Income', icon: 'plus-circle', tone: 'success', permission: 'finance:income:view', finance: true, link: to('/organisation/finance/income') },
      { label: 'Record Expense', icon: 'minus-circle', tone: 'warning', finance: true, link: to('/organisation/finance/expenses') },
      { label: 'Expense Requests', icon: 'file-text', tone: 'warning', finance: true, link: to('/organisation/finance/expenses/requests'), badge: () => this.pendingRequests() },
      { label: 'Bulk Upload', icon: 'upload', tone: 'primary', permission: 'memberships:bulk_upload:view', link: to('/organisation/memberships/bulk-upload') },
      { label: 'Buy Credits', icon: 'smartphone', tone: 'secondary', permission: 'messaging:purchase-credits:view', link: to('/organisation/messaging/purchase-credits') },
      { label: 'Reports', icon: 'bar-chart-2', tone: 'purple', permission: 'finance:reports:view', finance: true, link: to('/organisation/finance/reports/income-and-expenditure') },
    ] as QuickAction[]).filter(a => finance || !a.finance);

    eventService.getAll({
      page: 1, limit: 1, sort: 'start_dt:asc',
      start_dt_gte: moment().startOf('day').utc().format('YYYY-MM-DD HH:mm'),
      start_dt_lte: moment().endOf('day').utc().format('YYYY-MM-DD HH:mm'),
    }).pipe(catchError(() => of([]))).subscribe((e: any[]) => this.todayEvent.set(e?.[0] ?? null));

    if (finance) {
      expenseRequestService.count({ approved_at_isNull: 1, rejected_at_isNull: 1 })
        .pipe(catchError(() => of({ count: 0 })))
        .subscribe((r: any) => this.pendingRequests.set(Number(r?.count) || 0));
    }
  }
}
