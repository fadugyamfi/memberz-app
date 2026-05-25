import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { EventsService } from '../events.service';
import { StorageService } from '../storage.service';
import { APIService } from './api.service';
import { ExpenseType } from '../../model/api/expense-type';

@Injectable({
  providedIn: 'root'
})
export class ExpenseTypeService extends APIService<ExpenseType> {

  constructor(http: HttpClient, protected events: EventsService, protected storage: StorageService) {
    super(http, events, storage);

    this.url = '/expense_types';
    this.model = ExpenseType;
    this.model_name = 'ExpenseType';
  }
}