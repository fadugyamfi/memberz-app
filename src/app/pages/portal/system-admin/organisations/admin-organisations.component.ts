import { Component, OnInit } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule, ReactiveFormsModule, UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { AvatarModule } from 'ngx-avatars';
import { PageEvent, PaginationComponent } from '../../../../shared/components/pagination/pagination.component';
import { Organisation } from '../../../../shared/model/api/organisation';
import { SubscriptionType } from '../../../../shared/model/api/subscription-type';
import { AdminOrganisationService } from '../../../../shared/services/api/admin-organisation.service';
import { SubscriptionTypeService } from '../../../../shared/services/api/subscription-type.service';
import { StorageService } from '../../../../shared/services/storage.service';

@Component({
  selector: 'app-admin-organisations',
  standalone: true,
  imports: [AvatarModule, DatePipe, DecimalPipe, RouterLink, FormsModule, ReactiveFormsModule, TranslateModule, PaginationComponent],
  templateUrl: './admin-organisations.component.html'
})
export class AdminOrganisationsComponent implements OnInit {
  public organisations: Organisation[] | null = null;
  public plans: SubscriptionType[] = [];
  public searchForm: UntypedFormGroup;
  public failed = false;

  private readonly searchKey = 'admin_org_search';
  private readonly pagingKey = 'admin_org_paging';

  constructor(
    public adminOrganisationService: AdminOrganisationService,
    public subscriptionTypeService: SubscriptionTypeService,
    public storage: StorageService,
    public route: ActivatedRoute
  ) {
    this.searchForm = new UntypedFormGroup({
      term: new UntypedFormControl(''),
      active: new UntypedFormControl(''),
      verified: new UntypedFormControl(''),
      subscription_type_id: new UntypedFormControl('')
    });
  }

  ngOnInit(): void {
    this.subscriptionTypeService.getAll({ limit: 100 }).subscribe(plans => this.plans = plans);

    const cached = this.storage.isValid(this.searchKey) ? this.storage.get(this.searchKey) : null;
    const paging = this.storage.isValid(this.pagingKey) ? this.storage.get(this.pagingKey) : null;
    if (cached) {
      this.searchForm.patchValue(cached);
    }

    // The dashboard links here with ?subscription_type_id=, which wins over the cached search.
    const planId = this.route.snapshot.queryParamMap.get('subscription_type_id');
    if (planId) {
      this.searchForm.patchValue({ subscription_type_id: planId });
      this.find(1, paging?.limit || 15);
    } else {
      this.find(paging?.page || 1, paging?.limit || 15);
    }
  }

  find(page = 1, limit = 15) {
    this.organisations = null;
    this.failed = false;

    // Duration is minutes; survives a reload of the page.
    this.storage.set(this.searchKey, this.searchForm.value, 60, 'minutes');
    this.storage.set(this.pagingKey, { page, limit }, 60, 'minutes');

    this.adminOrganisationService.getAll({ ...this.searchForm.value, page, limit }).subscribe({
      next: organisations => this.organisations = organisations,
      error: () => {
        this.organisations = [];
        this.failed = true;
      }
    });
  }

  onSearch(e?: Event) {
    e?.preventDefault();
    this.find(1, this.storage.get(this.pagingKey)?.limit || 15);
  }

  reset() {
    this.searchForm.reset({ term: '', active: '', verified: '', subscription_type_id: '' });
    this.onSearch();
  }

  onPaginate(event: PageEvent) {
    this.find(event.page, event.limit);
  }

  smsBalance(org: Organisation): number {
    const sms = (org as any).sms_account;
    return sms ? Number(sms.account_balance) + Number(sms.bonus_balance) : 0;
  }
}
