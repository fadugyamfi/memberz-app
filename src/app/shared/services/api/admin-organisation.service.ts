import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, tap } from 'rxjs/operators';
import { APIService } from './api.service';
import { EventsService } from '../events.service';
import { StorageService } from '../storage.service';
import { Organisation } from '../../model/api/organisation';

@Injectable({
  providedIn: 'root'
})
export class AdminOrganisationService extends APIService<Organisation> {

  constructor(http: HttpClient, protected events: EventsService, protected storage: StorageService) {
    super(http, events, storage);

    this.url = '/admin/organisations';
    this.model = Organisation;
    // Distinct from the tenant-facing model_name so existing `:updated` listeners ignore admin edits.
    this.model_name = 'AdminOrganisation';
  }

  private asOrganisation(res: any) {
    const organisation = new Organisation(res['data']);
    this.events.trigger(`${this.model_name}:updated`, organisation);
    return organisation;
  }

  setActive(organisation: Organisation, active: boolean) {
    return this.post(`${this.url}/${organisation.id}/activation`, { active }).pipe(map(res => this.asOrganisation(res)));
  }

  updateSubscription(organisation: Organisation, params: { subscription_type_id?: number; end_dt?: string }) {
    return this.post(`${this.url}/${organisation.id}/subscription`, params).pipe(map(res => this.asOrganisation(res)));
  }

  addSmsCredits(organisation: Organisation, credits: number, isBonus: boolean) {
    return this.post(`${this.url}/${organisation.id}/sms_credits`, { credits, is_bonus: isBonus });
  }

  stats() {
    return this.get('/admin/stats');
  }

  paymentTypes() {
    return this.get('/admin/payment_types').pipe(map((res: any) => res['data'] as { id: number; name: string; code: string }[]));
  }
}
