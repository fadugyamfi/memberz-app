import { Injectable } from '@angular/core';
import { APIService } from './api.service';
import { EventsService } from '../events.service';
import { HttpClient } from '@angular/common/http';
import { MemberAccount } from '../../model/api/member-account';
import { StorageService } from '../storage.service';

@Injectable({
  providedIn: 'root'
})
export class FinanceDashboardService extends APIService<MemberAccount> {

  constructor(http: HttpClient, protected events: EventsService, protected storage: StorageService) {
    super(http, events, storage);

    this.url = '/contribution_summaries';
    this.model = MemberAccount;
    this.model_name = 'MemberAccount';
  }

  getWeeklyBreakdown(month: number | null = null, year: number | null = null) {
    const params = { month, year };
    return this.get(`${this.url}/weekly_breakdown`, params);
  }

  getTotalsByCategory(year: number | null = null) {
    const params = { year };
    return this.get(`${this.url}/totals_by_category`, params);
  }

  getTrendReport(year: number | null = null, contribution_type_id: number | null = null) {
    const params = { year, contribution_type_id };
    return this.get(`${this.url}/trend_report`, params);
  }

  getCategoryBreakdown(month: number | null = null, year: number | null = null) {
    const params = { month, year };
    return this.get(`${this.url}/category_breakdown`, params);
  }

  getExpenseTrend(year: number | null = null) {
    const params = { year };
    return this.get('/expense_summaries/trend_report', params);
  }

  getExpenseCategoryBreakdown(month: number | null = null, year: number | null = null) {
    const params = { month, year };
    return this.get('/expense_summaries/category_breakdown', params);
  }

}
