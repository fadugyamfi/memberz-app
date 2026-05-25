import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { EventsService } from '../events.service';
import { StorageService } from '../storage.service';
import { APIService } from './api.service';
import { Expense } from '../../model/api/expense';

@Injectable({
  providedIn: 'root'
})
export class ExpenseService extends APIService<Expense> {

  constructor(http: HttpClient, protected events: EventsService, protected storage: StorageService) {
    super(http, events, storage);

    this.url = '/expenses';
    this.model = Expense;
    this.model_name = 'Expense';
  }
}