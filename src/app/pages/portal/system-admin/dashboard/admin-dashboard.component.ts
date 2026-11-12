import { Component, OnInit } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { FeatherIconsComponent } from '../../../../shared/components/feather-icons/feather-icons.component';
import { CountToDirective } from '../../../../shared/directives/count-to.directive';
import { AdminOrganisationService } from '../../../../shared/services/api/admin-organisation.service';

interface AdminStats {
  members: number;
  member_accounts: number;
  organisations: { active: number; inactive: number };
  subscriptions_by_plan: { subscription_type_id: number; name: string; count: number }[];
  sms: { instant: number; broadcast_pages: number };
  invoices: { unpaid_count: number; unpaid_by_currency: { currency_id: number; code: string; total_due: number }[] };
  new_last_30_days: { organisations: number; member_accounts: number };
}

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [DecimalPipe, RouterLink, TranslateModule, FeatherIconsComponent, CountToDirective],
  templateUrl: './admin-dashboard.component.html'
})
export class AdminDashboardComponent implements OnInit {
  public stats: AdminStats | null = null;
  public loading = false;
  public failed = false;

  constructor(public adminOrganisationService: AdminOrganisationService) { }

  ngOnInit(): void {
    this.load();
  }

  // Retry is user-driven only (the button); never re-subscribe from catchError.
  load() {
    this.loading = true;
    this.failed = false;

    this.adminOrganisationService.stats().subscribe({
      next: (stats) => {
        this.stats = stats as AdminStats;
        this.loading = false;
      },
      error: () => {
        this.failed = true;
        this.loading = false;
      }
    });
  }
}
