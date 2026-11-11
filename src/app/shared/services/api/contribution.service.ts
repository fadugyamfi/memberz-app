import { Injectable } from '@angular/core';
import { APIService } from './api.service';
import { EventsService } from '../events.service';
import { HttpClient } from '@angular/common/http';
import { StorageService } from '../storage.service';
import { Contribution } from '../../model/api/contribution';
import { map, tap } from 'rxjs/operators';
import { OrganisationService } from './organisation.service';
import { Observable, of } from 'rxjs';

export interface ContributionListFilterOptions {
  available_years: number[];
  payment_types: Array<{ id: number; name: string }>;
  currencies: Array<{ id: number; currency_code: string }>;
}

@Injectable({
  providedIn: 'root'
})
export class ContributionService extends APIService<Contribution> {
  public filterOptions: ContributionListFilterOptions = {
    available_years: [],
    payment_types: [],
    currencies: []
  };

  constructor(
    protected http: HttpClient,
    protected events: EventsService,
    protected storage: StorageService,
    protected orgSerivce: OrganisationService
  ) {
    super(http, events, storage);

    this.url = '/contributions';
    this.model =  Contribution;
    this.model_name = 'Contribution';
  }

  getAvailableYears() {
    const org = this.orgSerivce.getActiveOrganisation();
    const cacheKey = `available_years_${org?.id}`;

    if ( this.storage.has(cacheKey) ) {
      return of(this.storage.get(cacheKey));
    }

    return this.get(`${this.url}/available_years`).pipe(
      map((res) => {
        const years = Object.values(res);
        const currentYear = (new Date()).getFullYear();
        const nextYear = currentYear + 1;

        if ( !years.includes(currentYear) ) {
          years.unshift(currentYear);
        }

        if( !years.includes(nextYear) ) { 
          years.unshift(nextYear);
        }

        return years;
      }),

      tap((res) => {
        this.storage.set(cacheKey, res, 1, 'hours');
      })
    );
  }

  getSummary(options = {}) {
    return this.get(`/contribution_summaries`, options);
  }

  rebuildSummaries() {
    return this.post(`/contribution_summaries/rebuild`, {});
  }

  override getAll(params: any = {}, headers: any = {}): Observable<Contribution[]> {
    this.results = [];

    return this.get(this.url, params, headers).pipe(
      map((res: any) => {
        this.filterOptions = res?.filterOptions || {
          available_years: [],
          payment_types: [],
          currencies: []
        };

        this.results = (res?.data || []).map((data: object) => new this.model(data));
        this.events.trigger(`${this.model_name}:all:fetched`, this.results);

        return [...this.results];
      })
    );
  }
}
