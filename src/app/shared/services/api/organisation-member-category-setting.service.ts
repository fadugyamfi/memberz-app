import { Injectable } from '@angular/core';
import { APIService } from './api.service';
import { EventsService } from '../events.service';
import { HttpClient } from '@angular/common/http';
import { StorageService } from '../storage.service';
import { OrganisationMemberCategorySetting } from '../../model/api/organisation-member-category-setting';

@Injectable({
  providedIn: 'root'
})
export class OrganisationMemberCategorySettingService extends APIService<OrganisationMemberCategorySetting> {

  constructor(http: HttpClient, protected events: EventsService, protected storage: StorageService) {
    super(http, events, storage);

    this.url = '/organisation_member_category_settings';
    this.model =  OrganisationMemberCategorySetting;
    this.model_name = 'OrganisationMemberCategorySetting';
  }
}
