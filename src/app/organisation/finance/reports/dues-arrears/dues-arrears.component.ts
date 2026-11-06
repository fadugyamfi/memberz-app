import { Component, OnDestroy, OnInit, viewChild } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule, ReactiveFormsModule, UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { NgxPrintDirective } from 'ngx-print';
import { Subscription } from 'rxjs';
import { FinanceReportingService } from '../../../../shared/services/api/finance-reporting.services';
import { ContributionTypeService } from '../../../../shared/services/api/contribution-type.service';
import { ContributionType } from '../../../../shared/model/api/contribution-type';
import { OrganisationMember } from '../../../../shared/model/api/organisation-member';
import { ExcelService } from '../../../../shared/services/excel.service';
import { SelectYearControlComponent } from '../../../../shared/components/forms/select-year-control/select-year-control.component';
import { SelectMembershipCategoryControlComponent } from '../../../../shared/components/forms/select-membership-category-control/select-membership-category-control.component';
import { LoadingRotateDashedComponent } from '../../../../shared/components/forms/loading-rotate-dashed/loading-rotate-dashed.component';
import { NoDataAvailableComponent } from '../../../../shared/components/forms/no-data-available/no-data-available.component';
import { ViewProfileDirective } from '../../../../shared/directives/view-profile.directive';
import { SmsMessengerComponent } from '../../../../shared/components/messaging/sms-messenger/sms-messenger.component';

@Component({
  selector: 'app-dues-arrears',
  templateUrl: './dues-arrears.component.html',
  styleUrls: ['./dues-arrears.component.scss'],
  imports: [FormsModule, ReactiveFormsModule, RouterLink, SelectYearControlComponent, SelectMembershipCategoryControlComponent, NgxPrintDirective, LoadingRotateDashedComponent, NoDataAvailableComponent, ViewProfileDirective, SmsMessengerComponent, CurrencyPipe, DatePipe, TranslateModule]
})
export class DuesArrearsComponent implements OnInit, OnDestroy {

  readonly smsMessenger = viewChild.required<SmsMessengerComponent>('smsMessenger');

  public searchForm!: UntypedFormGroup;
  public fixedTypes: ContributionType[] = [];
  public typesLoaded = false;
  public report: any = null;
  public showData = false;
  public arrearsOnly = true;
  public subscriptions: Subscription[] = [];

  constructor(
    public reportingService: FinanceReportingService,
    private contributionTypeService: ContributionTypeService,
    public excelService: ExcelService,
    private translate: TranslateService
  ) { }

  ngOnInit(): void {
    this.searchForm = new UntypedFormGroup({
      contribution_type_id: new UntypedFormControl(''),
      year: new UntypedFormControl(new Date().getFullYear()),
      organisation_member_category_id: new UntypedFormControl('')
    });

    this.subscriptions.push(this.contributionTypeService.getAll({ sort: 'name:asc' }).subscribe(types => {
      this.fixedTypes = types.filter(t => t.fix_amount_per_period);
      this.typesLoaded = true;
      if (this.fixedTypes.length) {
        this.searchForm.patchValue({ contribution_type_id: this.fixedTypes[0].id });
        this.fetchReportData();
      }
    }));
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(s => s.unsubscribe());
  }

  fetchReportData() {
    const v = this.searchForm.value;
    if (!v.contribution_type_id || !v.year) { return; }

    this.showData = false;
    this.subscriptions.push(this.reportingService.getDuesArrears({
      contribution_type_id: Number(v.contribution_type_id),
      year: Number(v.year),
      organisation_member_category_id: v.organisation_member_category_id ? Number(v.organisation_member_category_id) : null
    }).subscribe({
      next: (data: any) => { this.report = data; this.showData = true; },
      error: () => { this.report = null; this.showData = true; }
    }));
  }

  /** Rows after the client-side arrears toggle. */
  get rows(): any[] {
    const all: any[] = this.report?.rows ?? [];
    return this.arrearsOnly ? all.filter(r => r.outstanding > 0) : all;
  }

  hasDataAvailable() {
    return this.rows.length > 0;
  }

  get collectionRate(): string {
    const s = this.report?.summary;
    return s && s.expected > 0 ? `${((s.paid / s.expected) * 100).toFixed(1)}%` : '—';
  }

  get smsContacts(): any[] {
    return this.rows.filter(r => r.outstanding > 0 && r.mobile_number);
  }

  sendReminder() {
    const contacts = this.smsContacts.map(r => new OrganisationMember({
      id: r.organisation_member_id,
      member_id: r.member_id,
      member: { id: r.member_id, first_name: r.first_name, last_name: r.last_name, mobile_number: r.mobile_number },
    }));
    const messenger = this.smsMessenger();
    messenger.selectedContacts = contacts;
    messenger.show();
  }

  exportToExcel(): void {
    const t = (k: string) => this.translate.instant(k);
    const rows = this.rows.map(r => ({
      [t('Member')]: `${r.first_name} ${r.last_name}`,
      [t('Mobile Number')]: r.mobile_number,
      [t('Email')]: r.email,
      [t('Category')]: r.membership_category,
      [t('Periods due')]: r.periods_due,
      [t('Periods paid')]: r.periods_paid,
      [t('Expected')]: Number(r.expected),
      [t('Paid')]: Number(r.paid),
      [t('Outstanding')]: Number(r.outstanding),
      [t('Credit')]: Number(r.credit),
      [t('Last paid')]: r.last_paid,
      [t('Currency')]: this.report.contribution_type.currency_code
    }));
    const name = String(this.report.contribution_type.name).replace(/\s+/g, '_').toLowerCase();
    this.excelService.generateExcel(rows, `dues_arrears_${name}_${this.searchForm.value.year}`);
  }
}
