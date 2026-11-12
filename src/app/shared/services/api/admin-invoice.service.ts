import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, tap } from 'rxjs/operators';
import { APIService } from './api.service';
import { EventsService } from '../events.service';
import { StorageService } from '../storage.service';
import { OrganisationInvoice } from '../../model/api/organisation-invoice';

@Injectable({
  providedIn: 'root'
})
export class AdminInvoiceService extends APIService<OrganisationInvoice> {

  constructor(http: HttpClient, protected events: EventsService, protected storage: StorageService) {
    super(http, events, storage);

    this.url = '/admin/invoices';
    this.model = OrganisationInvoice;
    // Distinct from the tenant-facing model_name so existing `:updated` listeners ignore admin edits.
    this.model_name = 'AdminInvoice';
  }

  /** Cancelling uses the inherited remove(). */
  recordPayment(invoice: OrganisationInvoice, payment: { payment_type_id: number; amount: number; payment_date: string; payee_name: string; notes?: string }) {
    return this.post(`${this.url}/${invoice.id}/payments`, payment).pipe(
      map(res => new OrganisationInvoice(res['data'])),
      tap(updated => this.events.trigger(`${this.model_name}:updated`, updated))
    );
  }
}
