import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, tap } from 'rxjs/operators';
import { APIService } from './api.service';
import { EventsService } from '../events.service';
import { StorageService } from '../storage.service';
import { MemberAccount } from '../../model/api/member-account';

@Injectable({
  providedIn: 'root'
})
export class AdminMemberAccountService extends APIService<MemberAccount> {

  constructor(http: HttpClient, protected events: EventsService, protected storage: StorageService) {
    super(http, events, storage);

    this.url = '/admin/member_accounts';
    this.model = MemberAccount;
    // Distinct from the tenant-facing model_name so existing `:updated` listeners ignore admin edits.
    this.model_name = 'AdminMemberAccount';
  }

  sendPasswordReset(account: MemberAccount) {
    return this.post(`${this.url}/${account.id}/password_reset`, {});
  }
}
