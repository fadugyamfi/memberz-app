import { Component, OnDestroy, OnInit, viewChild } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule, ReactiveFormsModule, UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { NgbModal, NgbModule } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import Swal from 'sweetalert2';
import { Organisation } from '../../../../shared/model/api/organisation';
import { OrganisationInvoice } from '../../../../shared/model/api/organisation-invoice';
import { SubscriptionType } from '../../../../shared/model/api/subscription-type';
import { OrganisationType } from '../../../../shared/model/api/organisation-type';
import { AdminInvoiceService } from '../../../../shared/services/api/admin-invoice.service';
import { AdminOrganisationService } from '../../../../shared/services/api/admin-organisation.service';
import { CountryService } from '../../../../shared/services/api/country.service';
import { AuthService } from '../../../../shared/services/api/auth.service';
import { EventsService } from '../../../../shared/services/events.service';
import { OrganisationTypeService } from '../../../../shared/services/api/organisation-type.service';
import { SubscriptionTypeService } from '../../../../shared/services/api/subscription-type.service';
import { AvatarModule } from 'ngx-avatars';

@Component({
  selector: 'app-admin-organisation-detail',
  standalone: true,
  imports: [DatePipe, DecimalPipe, RouterLink, FormsModule, ReactiveFormsModule, NgbModule, TranslateModule, AvatarModule],
  templateUrl: './admin-organisation-detail.component.html'
})
export class AdminOrganisationDetailComponent implements OnInit, OnDestroy {
  readonly editorModal = viewChild<any>('editorModal');
  readonly planModal = viewChild<any>('planModal');
  readonly creditsModal = viewChild<any>('creditsModal');

  public organisation: Organisation | null = null;
  public loadFailed = false;
  public activeTabId = 1;
  public plans: SubscriptionType[] = [];
  public organisationTypes: OrganisationType[] = [];
  public countries: any[] = [];
  public invoices: OrganisationInvoice[] | null = null;
  public fieldErrors: { [field: string]: string[] } = {};
  public modalError = '';

  public editForm: UntypedFormGroup;
  public planForm: UntypedFormGroup;
  public creditsForm: UntypedFormGroup;

  private organisationId: number;

  constructor(
    public adminOrganisationService: AdminOrganisationService,
    public adminInvoiceService: AdminInvoiceService,
    public subscriptionTypeService: SubscriptionTypeService,
    public organisationTypeService: OrganisationTypeService,
    public countryService: CountryService,
    public modalService: NgbModal,
    public translate: TranslateService,
    public events: EventsService,
    public authService: AuthService,
    public route: ActivatedRoute,
    public router: Router
  ) {
    this.organisationId = Number(this.route.snapshot.paramMap.get('id'));

    this.editForm = new UntypedFormGroup({
      name: new UntypedFormControl(''),
      slug: new UntypedFormControl(''),
      organisation_type_id: new UntypedFormControl(''),
      email: new UntypedFormControl(''),
      phone: new UntypedFormControl(''),
      website: new UntypedFormControl(''),
      address: new UntypedFormControl(''),
      city: new UntypedFormControl(''),
      state: new UntypedFormControl(''),
      post_code: new UntypedFormControl(''),
      country_id: new UntypedFormControl(''),
      discoverable: new UntypedFormControl(false),
      verified: new UntypedFormControl(false)
    });
    this.planForm = new UntypedFormGroup({
      subscription_type_id: new UntypedFormControl(''),
      end_dt: new UntypedFormControl('')
    });
    this.creditsForm = new UntypedFormGroup({
      credits: new UntypedFormControl(1),
      is_bonus: new UntypedFormControl(false)
    });
  }

  ngOnInit(): void {
    this.setupEvents();
    this.load();
    this.subscriptionTypeService.getAll({ limit: 100 }).subscribe(plans => this.plans = plans);
    this.organisationTypeService.getAll({ limit: 100 }).subscribe(types => this.organisationTypes = types);
    this.countryService.getAll({ limit: 300 }).subscribe(countries => this.countries = countries);
  }

  setupEvents() {
    this.events.on('AdminOrganisation:updated', () => this.onChanged());
    this.events.on('AdminOrganisation:deleted', () => this.router.navigate(['/portal/admin/organisations']));
    this.events.on('AdminOrganisation:update:error', (error: HttpErrorResponse) => {
      this.fieldErrors = error?.error?.errors || {};
      this.modalError = error?.error?.errors ? '' : (error?.error?.message || '');
    });
  }

  ngOnDestroy(): void {
    this.events.off(['AdminOrganisation:updated', 'AdminOrganisation:deleted', 'AdminOrganisation:update:error']);
  }

  load() {
    this.loadFailed = false;

    this.adminOrganisationService.getById(this.organisationId).subscribe({
      next: organisation => {
        this.organisation = organisation;
        this.loadInvoices();
      },
      error: () => this.loadFailed = true
    });
  }

  loadInvoices() {
    this.adminInvoiceService.getAll({ organisation_id: this.organisationId, limit: 50 })
      .subscribe(invoices => this.invoices = invoices);
  }

  onChanged() {
    this.modalService.dismissAll();
    this.fieldErrors = {};
    this.modalError = '';
    this.load();
  }

  get org(): any {
    return this.organisation as any;
  }

  get address(): string {
    const o = this.org;
    return [o?.address, o?.city, o?.state, o?.post_code].filter(part => part).join(', ');
  }

  get smsAccount(): any {
    return this.org?.sms_account;
  }

  smsBalance(): number {
    return this.smsAccount ? Number(this.smsAccount.account_balance) + Number(this.smsAccount.bonus_balance) : 0;
  }

  fieldError(field: string): string {
    return (this.fieldErrors[field] || []).join(' ');
  }

  confirm(title: string, text: string, confirmButtonText: string): Promise<boolean> {
    return Swal.fire({
      title: this.translate.instant(title),
      text: this.translate.instant(text),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: this.translate.instant(confirmButtonText)
    }).then(action => !!action.value);
  }

  impersonate(seat: any) {
    this.authService.impersonate({ id: seat.member_account_id }, seat.member_account?.member?.full_name || seat.member_account?.username);
  }

  showEditor() {
    const o = this.org;
    this.fieldErrors = {};
    this.editForm.patchValue({
      name: o.name, slug: o.slug, organisation_type_id: o.organisation_type_id, email: o.email, phone: o.phone,
      website: o.website, address: o.address, city: o.city, state: o.state, post_code: o.post_code,
      country_id: o.country_id, discoverable: !!o.discoverable, verified: !!o.verified
    });
    this.modalService.open(this.editorModal(), { size: 'lg' });
  }

  saveEdit(e: Event) {
    e.preventDefault();
    this.fieldErrors = {};
    this.adminOrganisationService.update(new Organisation({ id: this.organisationId, ...this.editForm.value }));
  }

  toggleActive() {
    const activate = !this.org.active;

    this.confirm(
      activate ? 'Activate organisation?' : 'Deactivate organisation?',
      activate ? 'Users will be able to access this organisation again.' : 'Users of this organisation will no longer be able to access it. Seat statuses are not changed.',
      activate ? 'Activate' : 'Deactivate'
    ).then(ok => {
      if (ok) {
        this.adminOrganisationService.setActive(this.organisation!, activate).subscribe();
      }
    });
  }

  deleteOrganisation() {
    this.confirm(
      'Delete organisation?',
      'The organisation will be hidden from every user. This cannot be undone from the portal.',
      'Delete'
    ).then(ok => {
      if (ok) {
        this.adminOrganisationService.remove(this.organisation!);
      }
    });
  }

  showPlanModal() {
    this.modalError = '';
    this.planForm.reset({ subscription_type_id: '', end_dt: '' });
    this.modalService.open(this.planModal());
  }

  savePlan(e: Event) {
    e.preventDefault();
    const { subscription_type_id, end_dt } = this.planForm.value;
    const params: { subscription_type_id?: number; end_dt?: string } = {};
    if (subscription_type_id) { params.subscription_type_id = Number(subscription_type_id); }
    if (end_dt) { params.end_dt = end_dt; }

    if (!params.subscription_type_id && !params.end_dt) {
      this.modalError = this.translate.instant('Choose a plan and/or an end date.');
      return;
    }

    this.adminOrganisationService.updateSubscription(this.organisation!, params).subscribe({
      error: (error: HttpErrorResponse) => this.modalError = error?.error?.message || this.translate.instant('Could not update the subscription.')
    });
  }

  showCreditsModal() {
    this.modalError = '';
    this.creditsForm.reset({ credits: 1, is_bonus: false });
    this.modalService.open(this.creditsModal());
  }

  saveCredits(e: Event) {
    e.preventDefault();
    const { credits, is_bonus } = this.creditsForm.value;

    this.adminOrganisationService.addSmsCredits(this.organisation!, Number(credits), !!is_bonus).subscribe({
      next: () => this.onChanged(),
      error: (error: HttpErrorResponse) => this.modalError = error?.error?.message || this.translate.instant('Could not add credits.')
    });
  }
}
