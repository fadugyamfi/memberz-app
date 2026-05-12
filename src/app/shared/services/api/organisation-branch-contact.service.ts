import { Injectable } from '@angular/core';
import { APIService } from './api.service';
import { EventsService } from '../events.service';
import { HttpClient } from '@angular/common/http';
import { OrganisationBranchContact } from '../../model/api/organisation-branch-contact';
import { StorageService } from '../storage.service';

@Injectable({
  providedIn: 'root'
})
export class OrganisationBranchContactService extends APIService<OrganisationBranchContact> {

  constructor(http: HttpClient, protected events: EventsService, protected storage: StorageService) {
    super(http, events, storage);

    this.url = '/organisation_branch_contacts';
    this.model =  OrganisationBranchContact;
    this.model_name = 'OrganisationBranchContact';
  }

}
