import { Injectable } from '@angular/core';
import { APIService } from './api.service';
import { EventsService } from '../events.service';
import { HttpClient } from '@angular/common/http';
import { StorageService } from '../storage.service';
import { MemberCategorySetting } from '../../model/api/member-category-setting';

@Injectable({
  providedIn: 'root'
})
export class MemberCategorySettingService extends APIService<MemberCategorySetting> {

  constructor(http: HttpClient, protected events: EventsService, protected storage: StorageService) {
    super(http, events, storage);

    this.url = '/member_category_settings';
    this.model =  MemberCategorySetting;
    this.model_name = 'MemberCategorySetting';
  }

}
