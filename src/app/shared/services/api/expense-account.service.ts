import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { EventsService } from '../events.service';
import { StorageService } from '../storage.service';
import { APIService } from './api.service';
import { ExpenseAccount } from '../../model/api/expense-account';

@Injectable({
  providedIn: 'root'
})
export class ExpenseAccountService extends APIService<ExpenseAccount> {

  constructor(http: HttpClient, protected events: EventsService, protected storage: StorageService) {
    super(http, events, storage);

    this.url = '/expense_accounts';
    this.model = ExpenseAccount;
    this.model_name = 'ExpenseAccount';
  }
}