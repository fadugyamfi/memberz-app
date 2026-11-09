import { Component, OnDestroy, OnInit } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { FormsModule, ReactiveFormsModule, UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { NgxPrintDirective } from 'ngx-print';
import { Subscription } from 'rxjs';
import { ContributionService } from '../../../../shared/services/api/contribution.service';
import { OrganisationMemberService } from '../../../../shared/services/api/organisation-member.service';
import { OrganisationService } from '../../../../shared/services/api/organisation.service';
import { OrganisationMember } from '../../../../shared/model/api/organisation-member';
import { ExcelService } from '../../../../shared/services/excel.service';
import { MemberControlComponent } from '../../../../shared/components/forms/member-control/member-control.component';
import { SelectYearControlComponent } from '../../../../shared/components/forms/select-year-control/select-year-control.component';
import { LoadingRotateDashedComponent } from '../../../../shared/components/forms/loading-rotate-dashed/loading-rotate-dashed.component';
import { NoDataAvailableComponent } from '../../../../shared/components/forms/no-data-available/no-data-available.component';
import { Organisation } from '../../../../shared/model/api/organisation';

type CurrencyStatement = { code: string; rows: any[]; bySource: { name: string; total: number }[]; total: number };

@Component({
  selector: 'app-member-statement',
  templateUrl: './member-statement.component.html',
  styleUrls: ['./member-statement.component.scss'],
  imports: [FormsModule, ReactiveFormsModule, MemberControlComponent, SelectYearControlComponent, NgxPrintDirective, LoadingRotateDashedComponent, NoDataAvailableComponent, CurrencyPipe, DatePipe, TranslateModule]
})
export class MemberStatementComponent implements OnInit, OnDestroy {

  public searchForm!: UntypedFormGroup;
  public selectedMembership?: OrganisationMember;
  public currencies: CurrencyStatement[] = [];
  public statementMember?: OrganisationMember;
  public statementYear = new Date().getFullYear();
  public today = new Date();
  public showData = false;
  public loading = false;
  public organisation: Organisation | null;
  public subscriptions: Subscription[] = [];

  constructor(
    private contributionService: ContributionService,
    private memberService: OrganisationMemberService,
    private organisationService: OrganisationService,
    private route: ActivatedRoute,
    public excelService: ExcelService,
    private translate: TranslateService
  ) { 
    this.organisation = this.organisationService.getActiveOrganisation();
  }

  ngOnInit(): void {
    const q = this.route.snapshot.queryParamMap;

    this.searchForm = new UntypedFormGroup({
      organisation_member_id: new UntypedFormControl('', Validators.required),
      year: new UntypedFormControl(q.get('year') ? Number(q.get('year')) : new Date().getFullYear())
    });

    const id = q.get('membership_id');
    if (id) {
      this.subscriptions.push(this.memberService.getById(id, { contain: 'member' }).subscribe(m => {
        this.selectedMembership = m;
        this.searchForm.patchValue({ organisation_member_id: m.id });
        this.fetchReportData();
      }));
    }
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(s => s.unsubscribe());
  }

  fetchReportData() {
    if (this.searchForm.invalid) { return; }
    const { organisation_member_id, year } = this.searchForm.value;

    this.loading = true;
    this.showData = false;

    // ponytail: single request, limit 1000 (API has no max cap); page through results if one member ever exceeds it
    this.subscriptions.push(this.contributionService.getAll({
      organisation_member_id,
      year,
      contain: 'contribution_receipt,contribution_type,currency,contribution_payment_type',
      limit: 1000
    }).subscribe({
      next: (contributions: any[]) => {
        this.bindData(contributions, year);
        this.loading = false;
        this.showData = true;
      },
      error: () => this.loading = false
    }));

    this.subscriptions.push(this.memberService.getById(organisation_member_id, { contain: 'member' }).subscribe(m => this.statementMember = m));
  }

  private bindData(contributions: any[], year: number) {
    this.statementYear = Number(year);
    const dateOf = (c: any) => c.contribution_receipt?.receipt_dt || c.receipt_dt || c.created || '';
    const sorted = [...contributions].sort((a, b) => String(dateOf(a)).localeCompare(String(dateOf(b))));

    const byCode = new Map<string, any[]>();
    for (const c of sorted) {
      const code = c.currency?.currency_code ?? c.currency_code ?? '';
      byCode.set(code, [...(byCode.get(code) ?? []), c]);
    }

    this.currencies = Array.from(byCode, ([code, rows]) => {
      const sources = new Map<string, number>();
      for (const r of rows) {
        const name = r.contribution_type?.name ?? '';
        sources.set(name, (sources.get(name) ?? 0) + Number(r.amount || 0));
      }
      return {
        code, rows,
        bySource: Array.from(sources, ([name, total]) => ({ name, total })),
        total: rows.reduce((t, r) => t + Number(r.amount || 0), 0)
      };
    });
  }

  dateOf(c: any) { return c.contribution_receipt?.receipt_dt || c.receipt_dt || c.created; }
  receiptOf(c: any) { return c.contribution_receipt?.receipt_no || c.receipt_no; }
  methodOf(c: any) { return c.contribution_payment_type?.name || c.payment_type_name; }
  descriptionOf(c: any) { 
    // {{ 'Wk' | translate }} {{ contribution.week }},
              // {{ contribution.month_name.substring(0,3) | translate }}
              // {{ contribution.year }}
    return c.description || `Wk ${c.week} ${c.month_name?.substring(0,3) ?? ''} ${c.year ?? ''}`; 
  }

  hasDataAvailable() {
    return this.currencies.length > 0;
  }

  exportToExcel(): void {
    const t = (k: string) => this.translate.instant(k);
    const out: any[] = [];

    for (const cur of this.currencies) {
      for (const r of cur.rows) {
        out.push({
          [t('Date')]: this.dateOf(r), [t('Receipt #')]: this.receiptOf(r), [t('Income Source')]: r.contribution_type?.name,
          [t('Payment Method')]: this.methodOf(r), [t('Description')]: r.description, [t('Amount')]: Number(r.amount), [t('Currency')]: cur.code
        });
      }
      out.push({ [t('Description')]: t('Total'), [t('Amount')]: cur.total, [t('Currency')]: cur.code });
    }

    const last = (this.statementMember?.member?.last_name || 'member').toLowerCase().replace(/\s+/g, '_');
    this.excelService.generateExcel(out, `contribution_statement_${last}_${this.statementYear}`);
  }
}
