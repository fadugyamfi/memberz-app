import { Component, OnDestroy, OnInit, viewChild } from '@angular/core';
import Swal from 'sweetalert2';
import { Subscription } from 'rxjs';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { NgClass } from '@angular/common';
import { OrganisationSettingService } from '../../../shared/services/api/organisation-setting.services';
import { OrganisationSetting } from '../../../shared/model/api/organisation-setting';
import { EventsService } from '../../../shared/services/events.service';
import { CustomFieldEditorComponent } from '../registration-forms/custom-field-editor/custom-field-editor.component';
import { OrganisationSettingType } from '../../../shared/model/api/organisation-setting-type';

interface GlobalCustomField {
  id: string;
  name: string;
  type: string;
  label: string;
  placeholder?: string;
  required?: boolean;
  options?: Array<{ label: string; value: string }>;
}

@Component({
  selector: 'app-custom-fields',
  templateUrl: './custom-fields.component.html',
  styleUrls: ['./custom-fields.component.scss'],
  imports: [NgClass, TranslateModule, CustomFieldEditorComponent]
})
export class CustomFieldsComponent implements OnInit, OnDestroy {

  readonly customFieldEditor = viewChild<any>('customFieldEditor');

  public customFields: GlobalCustomField[] = [];
  public customFieldsSetting: OrganisationSetting | null = null;
  public subscriptions: Subscription[] = [];

  private readonly customFieldsSettingType = OrganisationSettingType.CUSTOM_FIELDS;

  constructor(
    public organisationSettingService: OrganisationSettingService,
    public events: EventsService,
    public translate: TranslateService
  ) {}

  ngOnInit(): void {
    this.loadFromSettings();
    this.setupEvents();
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
    this.removeEvents();
  }

  setupEvents() {
    this.events.on('OrganisationSetting:created', (setting: OrganisationSetting) => {
      if (this.isCustomFieldsSetting(setting)) {
        this.organisationSettingService.refreshOrgSetting();
      }
    });

    this.events.on('OrganisationSetting:updated', (setting: OrganisationSetting) => {
      if (this.isCustomFieldsSetting(setting)) {
        this.organisationSettingService.refreshOrgSetting();
      }
    });

    this.events.on('OrganisationSetting:loaded', () => {
      this.loadFromSettings();
      Swal.close();
    });
  }

  removeEvents() {
    this.events.off('OrganisationSetting:created');
    this.events.off('OrganisationSetting:updated');
    this.events.off('OrganisationSetting:loaded');
  }

  loadFromSettings() {
    const settings = this.organisationSettingService.getOrganisationSettings() || [];
    const setting = settings.find((item: OrganisationSetting) => this.isCustomFieldsSetting(item)) || null;

    this.customFieldsSetting = setting;
    this.customFields = this.decodeCustomFields(setting?.value);
  }

  openCreateModal() {
    this.customFieldEditor().show();
  }

  editCustomField(group: GlobalCustomField, index: number) {
    this.customFieldEditor().show(group, index);
  }

  addCustomField(field: GlobalCustomField) {
    if (this.customFields.some(item => item.name === field.name)) {
      Swal.fire(
        this.translate.instant('Duplicate Field Name'),
        this.translate.instant('A custom field with this name already exists'),
        'warning'
      );
      return;
    }

    this.customFields = [...this.customFields, field];
    this.saveCustomFields();
  }

  updateCustomField(payload: { index: number; group: GlobalCustomField }) {
    this.customFields[payload.index] = payload.group;
    this.customFields = [...this.customFields];
    this.saveCustomFields();
  }

  removeCustomField(index: number) {
    Swal.fire({
      title: this.translate.instant('Confirm Deletion'),
      text: this.translate.instant('This custom field will be removed from global settings'),
      icon: 'warning',
      showCancelButton: true
    }).then((action) => {
      if (!action.value) {
        return;
      }

      this.customFields.splice(index, 1);
      this.customFields = [...this.customFields];

      Swal.fire(
        this.translate.instant('Saving Changes'),
        this.translate.instant('Please wait') + ' ...',
        'info'
      );
      Swal.showLoading();

      this.saveCustomFields();
    });
  }

  private saveCustomFields() {
    const value = JSON.stringify(this.customFields);

    Swal.fire(
      this.translate.instant('Saving Changes'),
      this.translate.instant('Please wait') + ' ...',
      'info'
    );
    Swal.showLoading();

    if (this.customFieldsSetting?.id) {
      this.organisationSettingService.updateSetting(
        this.customFieldsSetting.id,
        value,
        this.customFieldsSettingType
      );
      return;
    }

    this.organisationSettingService.createSetting(value, this.customFieldsSettingType);
  }

  private isCustomFieldsSetting(setting?: OrganisationSetting | null): boolean {
    if (!setting) {
      return false;
    }

    return setting.organisation_setting_type_id === this.customFieldsSettingType;
  }

  private decodeCustomFields(value: any): GlobalCustomField[] {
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
}
