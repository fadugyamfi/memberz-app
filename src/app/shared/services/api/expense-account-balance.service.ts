import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { EventsService } from '../events.service';
import { StorageService } from '../storage.service';
import { APIService } from './api.service';
import { ExpenseAccountBalance } from '../../model/api/expense-account-balance';

@Injectable({
  providedIn: 'root'
})
export class ExpenseAccountBalanceService extends APIService<ExpenseAccountBalance> {

  constructor(http: HttpClient, protected events: EventsService, protected storage: StorageService) {
    super(http, events, storage);

    this.url = '/expense_account_balances';
    this.model = ExpenseAccountBalance;
    this.model_name = 'ExpenseAccountBalance';
  }
}