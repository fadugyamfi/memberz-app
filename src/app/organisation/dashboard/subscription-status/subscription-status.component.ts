import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { NgClass } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';
import { FeatherIconsComponent } from '../../../shared/components/feather-icons/feather-icons.component';
import { AdminHasPermissionDirective } from '../../../shared/directives/admin-has-permission.directive';
import { Organisation } from '../../../shared/model/api/organisation';

@Component({
  selector: 'app-subscription-status',
  template: `
    @if (compact) {
      <a class="btn btn-sm rounded-pill d-inline-flex align-items-center gap-2 bg-white border"
         [ngClass]="pillClass()"
         [routerLink]="['/organisation/settings/subscription']" adminHasPermission="settings:subscriptions:view">
        @if (organisation?.active_subscription?.needsAttention()) { <i class="fa fa-exclamation-circle" [ngClass]="subscriptionExpired() ? 'text-danger' : 'text-warning'"></i> }
        @else { <app-feather-icons [icon]="'credit-card'"></app-feather-icons> }
        <span>{{ organisation?.active_subscription?.subscription_type?.description }} · {{ organisation?.active_subscription?.expiresIn() }}@if (!subscriptionExpired() && !subscriptionPaid()) { · {{ 'Payment due' | translate }} }</span>
      </a>
    } @else {
      <div class="card organisation-subscription-status" [ngClass]="planStatusIndicator()">
        <div class="card-body py-3">
          <div class="d-flex align-items-center chart-university">
            <div class="d-flex align-items-center flex-grow-1">
              <app-feather-icons [icon]="'credit-card'" class="me-3"></app-feather-icons>

              <section>
                <p class="mb-0 f-16 fw-bold" style="line-height: 16px">
                    {{ organisation?.active_subscription?.subscription_type?.description }}
                </p>
                <p [ngClass]="planStatusTextIndicator()" class="mt-0 text-muted">{{ organisation?.active_subscription?.expiresIn() }}</p>
              </section>
            </div>

            <div>
                <div class="btn-group">
                  @if (hasValidInvoice() && !subscriptionPaid()) {
                    <button class="btn btn-air-success btn-success px-2 py-1" (click)="paySubscription()">
                      <i class="fa fa-credit-card"></i> {{'Pay Now' | translate}}
                    </button>
                  }

                  @if (subscriptionPaid() && (subscriptionExpired() || subscriptionExpiring())) {
                    <button class="btn btn-air-success btn-warning px-2 py-1 me-2" (click)="renewSubscription()">
                      <i class="fa fa-recycle"></i> {{'Renew' | translate}}
                    </button>
                  }

                  @if (canUpgrade()) {
                    <button class="btn btn-secondary btn-air-secondary px-2 py-1 me-2" (click)="upgradeSubscription()">
                      <i class="fa fa-upload"></i> {{'Upgrade' | translate}}
                    </button>
                  }

                  @if (canChange()) {
                    <button class="btn btn-secondary btn-air-secondary px-2 py-1 me-2" (click)="changeSubscription()">
                      <i class="fa fa-exchange-alt"></i> {{'Change' | translate}}
                    </button>
                  }
                </div>
            </div>
          </div>
        </div>
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgClass, RouterLink, AdminHasPermissionDirective, FeatherIconsComponent, TranslateModule]
})
export class SubscriptionStatusComponent {
  @Input() organisation: Organisation | null = null;
  @Input() compact = false;

  constructor(private router: Router) {}

  planStatusIndicator() {
    const showBorder = this.organisation?.active_subscription?.needsAttention();

    return {
      'border-start': showBorder,
      'border': showBorder,
      'border-danger':  this.organisation?.active_subscription?.isExpired(),
      'bg-warning-subtle border-warning':  this.organisation?.active_subscription?.isExpiring() || ! this.organisation?.active_subscription?.invoicePaid()
    }
  }

  pillClass() {
    if (this.subscriptionExpired()) { return 'border-danger text-danger'; }
    return this.organisation?.active_subscription?.needsAttention() ? 'border-warning text-body' : 'border-primary text-primary';
  }

  planStatusTextIndicator() {
    return {
      'text-danger':  this.organisation?.active_subscription?.isExpired(),
      'text-warning':  this.organisation?.active_subscription?.isExpiring() || ! this.organisation?.active_subscription?.invoicePaid()
    }
  }

  subscriptionExpired() {
    return this.organisation?.active_subscription?.isExpired();
  }

  subscriptionExpiring() {
    return this.organisation?.active_subscription?.isExpiring();
  }

  subscriptionPaid() {
    return this.organisation?.active_subscription?.invoicePaid();
  }

  hasValidInvoice() {
    return this.organisation?.active_subscription?.organisation_invoice != null;
  }

  canUpgrade() {
    if (!this.organisation) {
      return false;
    }

    const subscription_type =  this.organisation.active_subscription?.subscription_type;
    if ( !subscription_type ) {
      return false;
    }

    return this.subscriptionPaid() && ['free', 'free2', 'sms_pro'].indexOf(subscription_type.name) > -1;
  }

  renewSubscription() {
    this.router.navigate(['/organisation/settings/subscription-renewal']);
  }

  upgradeSubscription() {
    this.router.navigate(['/organisation/settings/subscription-change']);
  }

  changeSubscription() {
    this.router.navigate(['/organisation/settings/subscription-change']);
  }

  paySubscription() {
    this.router.navigate(['/organisation/settings/invoice-payment', this.organisation?.active_subscription?.organisation_invoice?.id]);
  }

  canChange() {
    if (!this.organisation) {
      return false;
    }

    const subscription_type = this.organisation.active_subscription?.subscription_type;
    if ( !subscription_type ) {
      return false;
    }

    return this.subscriptionPaid() && ['sms_pro', 'premium', 'pro2'].indexOf(subscription_type.name) > -1;
  }
}