import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { EventsService } from '../events.service';
import { StorageService } from '../storage.service';
import { APIService } from './api.service';
import { ExpenseRequest } from '../../model/api/expense-request';

@Injectable({
  providedIn: 'root'
})
export class ExpenseRequestService extends APIService<ExpenseRequest> {

  constructor(http: HttpClient, protected events: EventsService, protected storage: StorageService) {
    super(http, events, storage);

    this.url = '/expense_requests';
    this.model = ExpenseRequest;
    this.model_name = 'ExpenseRequest';
  }
}