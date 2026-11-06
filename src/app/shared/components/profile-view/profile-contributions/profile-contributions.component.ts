import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { PageEvent } from '../../../../shared/components/pagination/pagination.component';
import { OrganisationMember } from '../../../../shared/model/api/organisation-member';
import { ContributionService, ContributionListFilterOptions } from '../../../../shared/services/api/contribution.service';
import { Contribution } from '../../../model/api/contribution';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { PaginationComponent } from '../../pagination/pagination.component';
import { ContributionsFilterBarComponent, ContributionFilterOptions } from '../contributions-filter-bar/contributions-filter-bar.component';
import { TranslateModule } from '@ngx-translate/core';
import { RouterLink } from '@angular/router';
import { AdminHasPermissionDirective } from '../../../directives/admin-has-permission.directive';

@Component({
    selector: 'app-profile-contributions',
    templateUrl: './profile-contributions.component.html',
    styleUrls: ['./profile-contributions.component.scss'],
    imports: [RouterLink, AdminHasPermissionDirective, PaginationComponent, ContributionsFilterBarComponent, CurrencyPipe, DatePipe, TranslateModule]
})
export class ProfileContributionsComponent implements OnInit, OnDestroy {

  public currentYear = new Date().getFullYear();
  public mbsp: OrganisationMember | undefined;
  public subscriptions: Subscription[] = [];
  public contributions: Contribution[] = [];
  public currentFilters: ContributionFilterOptions = {};
  public filterOptions: ContributionListFilterOptions = {
    available_years: [],
    payment_types: [],
    currencies: []
  };

  get totalAmount(): number {
    return this.contributions.reduce((sum, contribution) => sum + Number(contribution.amount || 0), 0);
  }

  get summaryCurrencyCode(): string {
    return ((this.contributions[0] as any)?.currency?.currency_code || 'GHS');
  }

  constructor(
    public contributionService: ContributionService
  ) { }

  ngOnInit(): void {
    this.loadContributions();
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  loadContributions(page = 1, limit = 10) {
    if (!this.membership) return;

    const filterParams: any = {
      organisation_member_id: this.membership.id,
      contain: ['contribution_receipt', 'contribution_type', 'currency'].join(','),
      sort: 'latest',
      limit,
      page
    };

    // Add filter parameters if they exist
    if (this.currentFilters.contribution_type_id) {
      filterParams.module_contribution_type_id = this.currentFilters.contribution_type_id;
    }
    if (this.currentFilters.currency_id) {
      filterParams.currency_id = this.currentFilters.currency_id;
    }
    if (this.currentFilters.year) {
      filterParams.year = this.currentFilters.year;
    }

    const sub = this.contributionService.getAll(filterParams).subscribe((contributions) => {
      this.contributions = contributions;
      this.filterOptions = this.contributionService.filterOptions;
    });

    this.subscriptions.push(sub);
  }

  onFilterChange(filters: ContributionFilterOptions): void {
    this.currentFilters = filters;
    this.loadContributions();
  }

  onClearFilters(): void {
    this.currentFilters = {};
    this.loadContributions();
  }

  @Input()
  set membership(value: OrganisationMember | undefined) {
    this.mbsp = value;
  }

  get membership(): OrganisationMember | undefined {
    return this.mbsp;
  }

  onPaginate(event: PageEvent) {
    this.loadContributions(event.page, event.limit);
  }
}
