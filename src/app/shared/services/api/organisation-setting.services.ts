import { Injectable } from "@angular/core";
import { APIService } from "./api.service";
import { EventsService } from "../events.service";
import { HttpClient } from "@angular/common/http";
import { StorageService } from "../storage.service";
import { OrganisationService } from "./organisation.service";
import { OrganisationSetting } from "../../model/api/organisation-setting";

@Injectable({
  providedIn: "root",
})
export class OrganisationSettingService extends APIService<OrganisationSetting> {
  public orgSettings!: OrganisationSetting[];
  private orgSettingCacheKey: string | null = null;

  constructor(
    http: HttpClient,
    protected events: EventsService,
    protected storage: StorageService,
    private orgService: OrganisationService
  ) {
    super(http, events, storage);

    this.url = "/organisation_settings";
    this.model = OrganisationSetting;
    this.model_name = "OrganisationSetting";

    this.setOrgSettingCacheKey();
  }

  createSetting(value: any, organisation_setting_type_id: number | string) {
    const organisation = this.orgService.getActiveOrganisation();
    const organisation_id = organisation ? organisation.id : null;

    let postData = new OrganisationSetting({
      value,
      organisation_id,
      organisation_setting_type_id
    });

    this.create(postData);
  }

  updateSetting(id: any, value: any, organisation_setting_type_id: number | string) {
    const organisation = this.orgService.getActiveOrganisation();
    const organisation_id = organisation ? organisation.id : null;

    let postData = new OrganisationSetting({
      id,
      value,
      organisation_id,
      organisation_setting_type_id
    });

    this.update(postData);
  }

  setOrgSettingCacheKey(organisation_id = null) {
    if (!organisation_id) {
      const organisation = this.orgService.getActiveOrganisation();
      organisation_id = organisation ? organisation.id : null;
    }

    this.orgSettingCacheKey = `org_${organisation_id}__setting`;

    const params = { organisation_id };

    return this.getAll(params).subscribe((orgSettings) => {
      this.cacheOrgSetting(orgSettings);
      this.events.trigger(`${this.model_name}:loaded`, this.orgSettings);
    });
  }

  refreshOrgSetting(organisation_id = null) {
    this.setOrgSettingCacheKey(organisation_id);
  }

  hasOrganisationAccount() {
    return this.storage.has(this.orgSettingCacheKey as string);
  }

  getOrganisationSettings() {
    return this.storage.get(this.orgSettingCacheKey as string);
  }

  cacheOrgSetting(orgSettings: OrganisationSetting[]) {
    this.orgSettings = orgSettings;

    if (this.orgSettings) {
      this.storage.set(this.orgSettingCacheKey as string, this.orgSettings, 1, "days");
    }
  }
}
