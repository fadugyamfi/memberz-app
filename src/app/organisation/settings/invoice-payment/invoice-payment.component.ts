import { Component, OnInit } from '@angular/core';
import { EventsService } from '../../../shared/services/events.service';
import { OrganisationService } from '../../../shared/services/api/organisation.service';
import { OrganisationSubscriptionService } from '../../../shared/services/api/organisation-subscription.service';
import { Router, ActivatedRoute } from '@angular/router';
import { UntypedFormGroup, UntypedFormControl, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { OrganisationSubscription } from '../../../shared/model/api/organisation-subscription';
import { Subscription } from 'rxjs';
import Swal from 'sweetalert2';
import { OrganisationInvoiceService } from '../../../shared/services/api/organisation-invoice.service';
import { OrganisationInvoice } from '../../../shared/model/api/organisation-invoice';
// import { SlydepayWrapperService } from '../../../shared/services/slydepay-wrapper.service';
import PaystackPop from '@paystack/inline-js';
import { AuthService } from '../../../shared/services/api/auth.service';
import { SmsAccountService } from '../../../shared/services/api/sms-account.service';
import { TranslateService, TranslateModule } from '@ngx-translate/core';
import { environment } from '../../../../environments/environment';

interface PaystackOptions {
  amount: number;
  email: string;
  ref: string;
  channels?: string[];
  currency?: string;
}

@Component({
    selector: 'app-invoice-payment',
    templateUrl: './invoice-payment.component.html',
    styleUrls: ['./invoice-payment.component.scss'],
    imports: [FormsModule, ReactiveFormsModule, TranslateModule]
})
export class InvoicePaymentComponent implements OnInit {

  public subscriptionForm!: UntypedFormGroup;
  public activeSubscription?: OrganisationSubscription;
  public subs: Subscription[] = [];
  private invoice_id!: number;
  private invoice!: OrganisationInvoice;
  reference = '';
  title = '';
  readyToPay = false;

  options: PaystackOptions = {
    amount: 50000,
    email: 'user@mail.com',
    ref: `${Math.ceil(Math.random() * 10e10)}`
  }

  constructor(
    public events: EventsService,
    public organisationService: OrganisationService,
    public subscriptionService: OrganisationSubscriptionService,
    public invoiceService: OrganisationInvoiceService,
    public router: Router,
    // public slydepayWrapper: SlydepayWrapperService,
    public route: ActivatedRoute,
    public authService: AuthService,
    public smsAccountService: SmsAccountService,
    public translate: TranslateService
  ) { }

  ngOnInit() {
    this.setupForm();
    this.fetchInvoice();
    this.setupPaymentEvents();
    this.reference = `ref-${Math.ceil(Math.random() * 10e13)}`;
  }

  setupForm() {
    const organisation = this.organisationService.getActiveOrganisation();

    if( organisation && organisation.active_subscription ) {
      this.activeSubscription = organisation?.active_subscription;
    }

    this.subscriptionForm = new UntypedFormGroup({
      transaction_type_name: new UntypedFormControl(),
      invoice_no: new UntypedFormControl('', [Validators.required]),
      total_due: new UntypedFormControl(),
      payment_method: new UntypedFormControl('slydepay', [Validators.required])
    });
  }

  setupPaymentEvents() {
    this.events.on('OrganisationInvoice:updated', (invoice: OrganisationInvoice) => {
      if ( invoice.paid ) {
        this.organisationService.refreshActiveOrganisation();
        setTimeout(() => {
          Swal.close();
          this.handleRedirect()
        }, 1000);
      }
    });

    this.events.on('OrganisationInvoice:updated:error', () => {
      this.handleRedirect();
    });
  }

  fetchInvoice() {
    const id = this.route?.snapshot?.paramMap?.get('id');
    this.invoice_id = id ? +id : 0;

    this.invoiceService.getById(this.invoice_id).subscribe((invoice: OrganisationInvoice) => {
      this.invoice = invoice;
      this.subscriptionForm.patchValue({
        transaction_type_name: invoice.transaction_type?.name,
        invoice_no: invoice.invoice_no,
        total_due: invoice.total_due.toFixed(2)
      });

      this.reference = invoice.invoice_no;

      try {
        this.setPaystackOptions();
        this.readyToPay = true;
      } catch (error) {
        console.error('Error setting payment options:', error);
        this.readyToPay = false;
      }
    });
  }

  setPaystackOptions() {
    // timestamp in YYYYMMDDHHMMSS format
    const timestamp = new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14);
    this.options = Object.assign(this.options, {
      ref: `${this.invoice.invoice_no}_${timestamp}`,
      // amount must be an integer. Math.ceil rounds the figure to handle floating point errors
      amount: Math.ceil(this.invoice.total_due * 100), 
      email: this.authService.getLoggedInUser()?.username,
      channels: ['card', 'bank', 'ussd', 'qr', 'mobile_money'],
      currency: this.invoice.currency?.currency_code || 'GHS'
    });
    console.log('Payment Options:', this.options);
  }

  cancelPayment() {
    Swal.fire({
      title: 'Cancel Payment',
      text: 'Are you sure you want to cancel the payment process?',
      icon: 'warning',
      confirmButtonText: 'Yes',
      cancelButtonText: 'No',
      showCancelButton: true
    }).then((action: any) => {
      if (action.value) {
        this.handleRedirect();
      }
    });
  }

  redirectToSubscriptionHistory() {
    this.router.navigate(['/organisation/settings/subscription']);
  }

  paymentInit() {
    console.log('Payment initialized');
  }

  payNow() {
    if (!this.readyToPay) {
      return;
    }

    this.paymentInit();

    const popup = new PaystackPop();
    popup.newTransaction({
      key: environment.paystack?.key,
      email: this.options.email,
      amount: this.options.amount,
      ref: this.options.ref,
      currency: this.options.currency,
      channels: this.options.channels,
      onSuccess: (transaction: unknown) => this.paymentDone(transaction),
      onCancel: () => this.paymentCancel(),
    });
  }

  paymentDone(ref: any) {
    this.title = 'Payment successful';
    console.log(this.title, ref);

    Swal.fire(
      this.translate.instant('Completing Transaction'),
      this.translate.instant('Please wait as the transaction is processed'),
      'info'
    );
    Swal.showLoading();

    this.invoice.paid = true;
    this.invoiceService.update(this.invoice);
  }

  paymentCancel() {
    console.log('payment failed');
  }

  handleRedirect() {
    const transactionType = this.invoice.transaction_type?.name || '';

    if( ['Subscription Upgrade', 'Subscription Renewal', 'Subscription Purchase'].includes(transactionType) ) {
      return this.redirectToSubscriptions();
    }

    if( transactionType == 'SMS Credit Topup' ) {
      return this.redirectToSmsDashboard();
    }
  }

  redirectToSubscriptions() {
    this.router.navigate(['/organisation/settings/subscription']);
  }

  redirectToSmsDashboard() {
    this.smsAccountService.refreshAccount();
    this.router.navigate(['/organisation/messaging/settings']);
  }
}
