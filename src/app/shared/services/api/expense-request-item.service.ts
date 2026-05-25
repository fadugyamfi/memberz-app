import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { EventsService } from '../events.service';
import { StorageService } from '../storage.service';
import { APIService } from './api.service';
import { ExpenseRequestItem } from '../../model/api/expense-request-item';

@Injectable({
  providedIn: 'root'
})
export class ExpenseRequestItemService extends APIService<ExpenseRequestItem> {

  constructor(http: HttpClient, protected events: EventsService, protected storage: StorageService) {
    super(http, events, storage);

    this.url = '/expense_request_items';
    this.model = ExpenseRequestItem;
    this.model_name = 'ExpenseRequestItem';
  }
}