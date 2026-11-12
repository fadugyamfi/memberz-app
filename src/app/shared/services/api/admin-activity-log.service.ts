import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { EventsService } from '../events.service';
import { StorageService } from '../storage.service';
import { UserActivityService } from './user-activities.service';

@Injectable({
  providedIn: 'root'
})
export class AdminActivityLogService extends UserActivityService {

  constructor(http: HttpClient, protected override events: EventsService, protected override storage: StorageService) {
    super(http, events, storage);

    this.url = '/admin/activity_logs';
    this.model_name = 'AdminActivityLog';
  }

  // The parent hard-codes contain=causer.member; the admin list also shows the organisation.
  override findActivities(options = {}, page = 1, limit = 15) {
    return this.search({ ...options, contain: 'causer.member,organisation', page, limit, sort: 'created_at:desc' });
  }

  /** Single-use signed link to the server log viewer. */
  serverLogsLink() {
    return this.post('/admin/server_logs/link', {});
  }
}
