import { Injectable } from '@angular/core';
import { APIService } from './api.service';
import { EventsService } from '../events.service';
import { HttpClient } from '@angular/common/http';
import { MemberAccount } from '../../model/api/member-account';
import { StorageService } from '../storage.service';

@Injectable({
  providedIn: 'root'
})
export class FinanceReportingService extends APIService<MemberAccount> {

  constructor(http: HttpClient, protected events: EventsService, protected storage: StorageService) {
    super(http, events, storage);

    this.url = '/finance_reporting';
    this.model = MemberAccount;
    this.model_name = 'MemberAccount';
  }


  getNonContributingMembers(year: number) {
    const params = {
      year
    };

    return this.get(`${this.url}/non_contributing_members`, params);
  }


  getIncomeSummary(data: { start_date: string, end_date: string, currency_id: number }) {
    const params = {
      start_date: data.start_date,
      end_date: data.end_date,
      currency_id: data.currency_id
    };

    return this.get(`${this.url}/income_summary`, params);
  }

  getTopContributors(year: number, currency_id: number) {
    const params = {
      year,
      currency_id
    };

    return this.get(`${this.url}/top_contributors`, params);
  }

  getYearlySummaryReport(data: { year: number, currency_id: number }) {
    const params = {
      year: data.year,
      currency_id: data.currency_id
    };

    return this.get(`${this.url}/monthly_consolidated_report`, params);
  }

  getContributorsByType(params: {
    year?: number,
    contribution_type_id: number,
    currency_id: number,
    start_date: string,
    end_date: string
  }) {
    return this.get(`${this.url}/contributors_by_type`, params);
  }

  getIncomeAndExpenditureReport(params: {
    year?: number,
    years?: number[],
    currency_id: number,
    group_by?: 'year' | 'month',
    month?: number | null,
    start_date?: string,
    end_date?: string
  }) {
    const queryParams: any = {
      year: params.year,
      group_by: params.group_by,
      month: params.month,
      currency_id: params.currency_id,
      start_date: params.start_date,
      end_date: params.end_date
    };

    if (Array.isArray(params.years) && params.years.length > 0) {
      queryParams['years[]'] = params.years;
    }

    return this.get(`${this.url}/income_and_expenditure_report`, queryParams);
  }

  getExpenseRequestsReport(params: { start_date: string; end_date: string; currency_id: number }) {
    return this.get(`${this.url}/expense_requests_report`, params);
  }

  getExpenseLedger(params: { start_date: string; end_date: string; currency_id: number; expense_type_id?: number | null; account_id?: number | null }) {
    return this.get(`${this.url}/expense_ledger`, params);
  }

  getDuesArrears(params: { contribution_type_id: number; year: number; organisation_member_category_id?: number | null }) {
    return this.get(`${this.url}/dues_arrears`, params);
  }

  getAccountStatement(params: { account_id: number; start_date: string; end_date: string }) {
    return this.get(`${this.url}/account_statement`, params);
  }
}
