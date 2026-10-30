import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { OrganisationMember } from '../../../../shared/model/api/organisation-member';
import { TitleCasePipe, DatePipe, JsonPipe } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';
import { OrganisationSettingService } from '../../../services/api/organisation-setting.services';
import { EventsService } from '../../../services/events.service';
import { OrganisationSetting } from '../../../model/api/organisation-setting';
import { OrganisationSettingType } from '../../../model/api/organisation-setting-type';
import { ProfileTagsComponent } from '../profile-tags/profile-tags.component';

interface DisplayableCustomAttribute {
  key: string;
  label: string;
  value: any;
  type?: string;
}

@Component({
    selector: 'app-profile-summary',
    templateUrl: './profile-summary.component.html',
    styleUrls: ['./profile-summary.component.scss'],
    imports: [TitleCasePipe, DatePipe, ProfileTagsComponent, TranslateModule]
})
export class ProfileSummaryComponent implements OnInit, OnDestroy {

  public mbsp: OrganisationMember | undefined;
  public customFieldDefinitions: any[] = [];
  public customAttributes: Record<string, any> = {};

  private readonly customFieldsSettingType = OrganisationSettingType.CUSTOM_FIELDS;

  constructor(
    public organisationSettingService: OrganisationSettingService,
    public events: EventsService
  ) { }

  ngOnInit(): void {
    this.loadCustomFieldDefinitions();

    this.events.on('OrganisationSetting:loaded', () => {
      this.loadCustomFieldDefinitions();
    });
  }

  ngOnDestroy(): void {
    this.events.off('OrganisationSetting:loaded');
  }

  @Input()
  set membership(value: OrganisationMember | undefined) {
    this.mbsp = value;
    this.customAttributes = this.resolveCustomAttributes();
  }

  get membership(): OrganisationMember | undefined {
    return this.mbsp;
  }

  hasWorkInformation() {
    return this.membership
      && this.membership.member
      && (this.membership.member.occupation || this.membership.member.business_name);
  }

  hasContactInformation() {
    return this.membership
      && this.membership.member
      && (
        this.membership.member.email
        || this.membership.member.mobile_number
        // || this.membership.member.address
        || this.membership.member.residentialAddress()
      );
  }

  hasCustomAttributes(): boolean {
    return this.displayableCustomAttributes.length > 0;
  }

  get displayableCustomAttributes(): DisplayableCustomAttribute[] {
    return Object.keys(this.customAttributes)
      .filter(key => this.customAttributes[key] !== null && this.customAttributes[key] !== undefined && `${this.customAttributes[key]}`.trim() !== '')
      .map(key => {
        const field = this.customFieldDefinitions.find((item: any) => item.name === key);

        return {
          key,
          label: field?.label || this.toTitleCase(key.replaceAll('_', ' ')),
          value: this.customAttributes[key],
          type: field?.type
        };
      });
  }

  private loadCustomFieldDefinitions() {
    const settings = this.organisationSettingService.getOrganisationSettings() || [];
    const setting = settings.find((item: OrganisationSetting) => item.organisation_setting_type_id === this.customFieldsSettingType);

    this.customFieldDefinitions = this.decodeCustomFields(setting?.value);
  }

  private decodeCustomFields(value: any): any[] {
    if (!value) {
      return [];
    }

    try {
      const parsed = typeof value === 'string' ? JSON.parse(value) : value;
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private resolveCustomAttributes(): Record<string, any> {
    console.log('Resolving custom attributes for membership', this.membership);
    const membership: any = this.membership;
    const raw = membership?.custom_attributes || membership?.member?.custom_attributes;

    if (!raw) {
      return {};
    }

    if (typeof raw === 'string') {
      try {
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' ? parsed : {};
      } catch {
        return {};
      }
    }

    return typeof raw === 'object' ? raw : {};
  }

  private toTitleCase(value: string): string {
    return value
      .split(' ')
      .map(part => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }
}
