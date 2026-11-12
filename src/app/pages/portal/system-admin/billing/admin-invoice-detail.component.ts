import { Component, OnDestroy, OnInit, viewChild } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule, ReactiveFormsModule, UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import Swal from 'sweetalert2';
import { OrganisationInvoice } from '../../../../shared/model/api/organisation-invoice';
import { AdminInvoiceService } from '../../../../shared/services/api/admin-invoice.service';
import { AdminOrganisationService } from '../../../../shared/services/api/admin-organisation.service';
import { EventsService } from '../../../../shared/services/events.service';

@Component({
  selector: 'app-admin-invoice-detail',
  standalone: true,
  imports: [DatePipe, DecimalPipe, RouterLink, FormsModule, ReactiveFormsModule, TranslateModule],
  templateUrl: './admin-invoice-detail.component.html'
})
export class AdminInvoiceDetailComponent implements OnInit, OnDestroy {
  readonly paymentModal = viewChild<any>('paymentModal');

  public invoice: OrganisationInvoice | null = null;
  public loadFailed = false;
  public paymentTypes: { id: number; name: string; code: string }[] = [];
  public paymentForm: UntypedFormGroup;
  public modalError = '';
  public fieldErrors: { [field: string]: string[] } = {};

  private invoiceId: number;

  constructor(
    public adminInvoiceService: AdminInvoiceService,
    public adminOrganisationService: AdminOrganisationService,
    public modalService: NgbModal,
    public translate: TranslateService,
    public events: EventsService,
    public route: ActivatedRoute,
    public router: Router
  ) {
    this.invoiceId = Number(this.route.snapshot.paramMap.get('id'));

    this.paymentForm = new UntypedFormGroup({
      payment_type_id: new UntypedFormControl(''),
      amount: new UntypedFormControl(0),
      payment_date: new UntypedFormControl(''),
      payee_name: new UntypedFormControl(''),
      notes: new UntypedFormControl('')
    });
  }

  ngOnInit(): void {
    this.setupEvents();
    this.load();
    this.adminOrganisationService.paymentTypes().subscribe(types => this.paymentTypes = types);
  }

  setupEvents() {
    this.events.on('AdminInvoice:updated', () => {
      this.modalService.dismissAll();
      this.load();
    });

    this.events.on('AdminInvoice:deleted', (_invoice: OrganisationInvoice, response: any) => {
      Swal.fire(this.translate.instant('Invoice cancelled'), response?.message, 'info')
        .then(() => this.router.navigate(['/portal/admin/billing']));
    });
  }

  ngOnDestroy(): void {
    this.events.off(['AdminInvoice:updated', 'AdminInvoice:deleted']);
  }

  load() {
    this.loadFailed = false;

    this.adminInvoiceService.getById(this.invoiceId).subscribe({
      next: invoice => this.invoice = invoice,
      error: () => this.loadFailed = true
    });
  }

  get inv(): any {
    return this.invoice as any;
  }

  get payments(): any[] {
    return this.inv?.organisation_invoice_payments || [];
  }

  get currencyCode(): string {
    return this.inv?.currency?.currency_code || '';
  }

  get totalPaid(): number {
    return this.payments.reduce((sum, p) => sum + Number(p.amount), 0);
  }

  get balance(): number {
    return Number(this.inv?.total_due || 0) - this.totalPaid;
  }

  get canAct(): boolean {
    return !!this.invoice && !this.invoice.paid && !this.inv.deleted;
  }

  fieldError(field: string): string {
    return (this.fieldErrors[field] || []).join(' ');
  }

  showPaymentModal() {
    this.modalError = '';
    this.fieldErrors = {};
    this.paymentForm.reset({
      payment_type_id: '',
      amount: Math.max(this.balance, 0),
      payment_date: new Date().toISOString().substring(0, 10),
      payee_name: '',
      notes: ''
    });
    this.modalService.open(this.paymentModal());
  }

  savePayment(e: Event) {
    e.preventDefault();
    const v = this.paymentForm.value;

    this.modalError = '';
    this.fieldErrors = {};

    this.adminInvoiceService.recordPayment(this.invoice!, {
      payment_type_id: Number(v.payment_type_id),
      amount: Number(v.amount),
      payment_date: v.payment_date,
      payee_name: v.payee_name,
      notes: v.notes
    }).subscribe({
      error: (error: HttpErrorResponse) => {
        this.fieldErrors = error?.error?.errors || {};
        this.modalError = error?.error?.errors ? '' : (error?.error?.message || this.translate.instant('Could not record the payment.'));
      }
    });
  }

  cancelInvoice() {
    Swal.fire({
      title: this.translate.instant('Cancel invoice?'),
      text: this.translate.instant('The invoice will be removed from billing. A current subscription linked to it is not changed.'),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc3545',
      confirmButtonText: this.translate.instant('Cancel invoice')
    }).then(action => {
      if (action.value) {
        this.adminInvoiceService.remove(this.invoice!);
      }
    });
  }
}
