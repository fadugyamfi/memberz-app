import { Component, OnDestroy, OnInit } from '@angular/core';
import { UntypedFormGroup, UntypedFormControl, Validators, UntypedFormArray, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';
import { OrganisationRegistrationFormService } from '../../../../shared/services/api/organisation-registration-form.service';
import { EventsService } from '../../../../shared/services/events.service';
import { OrganisationService } from '../../../../shared/services/api/organisation.service';
import { OrganisationRegistrationForm } from '../../../../shared/model/api/organisation-registration-form';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import moment from 'moment';
import { OrganisationMemberCategoryService } from '../../../../shared/services/api/organisation-member-category.service';
import { OrganisationMemberCategory } from '../../../../shared/model/api/organisation-member-category';
import { NgClass } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';
import { OrganisationSettingService } from '../../../../shared/services/api/organisation-setting.services';
import { OrganisationSetting } from '../../../../shared/model/api/organisation-setting';
import { OrganisationSettingType } from '../../../../shared/model/api/organisation-setting-type';
import { OrganisationGroupTypeService } from '../../../../shared/services/api/organisation-group-type.service';
import { OrganisationGroupType } from '../../../../shared/model/api/organisation-group-type';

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
    selector: 'app-registration-form-editor',
    templateUrl: './registration-form-editor.component.html',
    styleUrls: ['./registration-form-editor.component.scss'],
    imports: [FormsModule, ReactiveFormsModule, NgbTooltipModule, NgClass, TranslateModule, RouterLink]
})
export class RegistrationFormEditorComponent implements OnInit, OnDestroy {

  public editorForm!: UntypedFormGroup;

  public selectedCustomFieldName = '';
  public categories: OrganisationMemberCategory[] = [];
  public availableCustomFields: GlobalCustomField[] = [];
  public registrationGroupTypes: OrganisationGroupType[] = [];

  public standardFields = [
    {field: 'email', label: 'Email'},
    {field: 'gender', label: 'Gender'},
    {field: 'marital_status', label: 'Marital Status'},
    {field: 'dob', label: 'Birth Date'},
    {field: 'business_name', label: 'Place of Work'},
    {field: 'occupation', label: 'Occupation'},
    {field: 'profession', label: 'Profession'},
    {field: 'residential_address', label: 'Residential Address'},
    {field: 'employment_status', label: 'Employment Status'},
    {field: 'educational_bg', label: 'Education Level'},
  ];

  constructor(
    public registrationFormService: OrganisationRegistrationFormService,
    public events: EventsService,
    public organisationService: OrganisationService,
    public router: Router,
    public route: ActivatedRoute,
    public categoryService: OrganisationMemberCategoryService,
    public organisationSettingService: OrganisationSettingService,
    public groupTypeService: OrganisationGroupTypeService
  ) { }

  ngOnInit(): void {
    this.setupEditorForm();
    this.setupEvents();
    this.loadRegistrationForm();
    this.loadMembershipCategories();
    this.loadAvailableCustomFields();
    this.loadRegistrationGroupTypes();
  }

  ngOnDestroy(): void {
    this.removeEvents();
  }

  loadRegistrationForm() {
    const form_id = this.route.snapshot.paramMap.get('id');
    const form = this.registrationFormService.getSelectedModel();

    if( form ) {
      this.updateEditorFormForEditing(form);
      return;
    }

    if( form_id ) {
      this.registrationFormService.getById(form_id).subscribe(form => {
        this.updateEditorFormForEditing(form);
      });
    }
  }

  loadMembershipCategories() {
    this.categoryService.getAll({ sort: 'name:asc' }).subscribe(categories => {
      this.categories = categories;
    });
  }

  loadAvailableCustomFields() {
    const settings = this.organisationSettingService.getOrganisationSettings() || [];
    const setting = settings.find((item: OrganisationSetting) => item.organisation_setting_type_id === OrganisationSettingType.CUSTOM_FIELDS);

    this.availableCustomFields = this.decodeCustomFields(setting?.value);
  }

  loadRegistrationGroupTypes() {
    this.groupTypeService.getAll({
      contain: ['organisation_groups'].join(),
      sort: 'name:asc',
      limit: 1000
    }).subscribe((groupTypes: OrganisationGroupType[]) => {
      this.registrationGroupTypes = groupTypes.filter((groupType: OrganisationGroupType) => !!groupType.show_on_reg_forms);
    });
  }

  get customFields(): UntypedFormArray {
    return this.editorForm.controls.custom_fields as UntypedFormArray;
  }

  setupEditorForm() {
    const standardFieldGroups = this.standardFields.map(item => {
      return this.createStandardFieldGroup( item.field );
    });

    this.editorForm = new UntypedFormGroup({
      id: new UntypedFormControl(''),
      organisation_id: new UntypedFormControl( this.organisationService.getActiveOrganisation()?.id ),
      organisation_member_category_id: new UntypedFormControl('', Validators.required),
      name: new UntypedFormControl('', [Validators.required]),
      expiration_dt: new UntypedFormControl(''),
      excluded_standard_fields: new UntypedFormArray([ ...standardFieldGroups ]),
      custom_fields: new UntypedFormArray([])
    });
  }

  updateEditorFormForEditing(form: OrganisationRegistrationForm) {
    const excludedFieldsArray = form.excluded_standard_fields?.split(',');

    const data = Object.assign({}, form, {
      expiration_dt: form.expiration_dt ? moment(form.expiration_dt).format('YYYY-MM-DDTHH:mm:ss') : '',
      custom_fields: JSON.parse(form.custom_fields),
      excluded_standard_fields: this.standardFields.map(item => {
        return {
          field: item.field,
          excluded: excludedFieldsArray?.includes(item.field)
        };
      })
    });

    data.custom_fields.forEach((element: any) => {
      this.addCustomFieldGroup(element);
    });

    this.editorForm.patchValue(data);
  }

  createStandardFieldGroup(fieldName: string) {
    return new UntypedFormGroup({
      field: new UntypedFormControl(fieldName),
      excluded: new UntypedFormControl('')
    });
  }

  createCustomFieldGroup(values: any = null) {
    const group = new UntypedFormGroup({
      id: new UntypedFormControl(),
      name: new UntypedFormControl(''),
      type: new UntypedFormControl(''),
      label: new UntypedFormControl(''),
      placeholder: new UntypedFormControl(''),
      required: new UntypedFormControl(''),
      options: new UntypedFormArray([])
    })

    if( values?.options?.length > 0 ) {
      values.options.forEach(() => {
        (group.controls.options as UntypedFormArray).push(new UntypedFormGroup({
          label: new UntypedFormControl(''),
          value: new UntypedFormControl('')
        }))
      });
    }

    group.patchValue(values);

    return group;
  }

  get unselectedCustomFields(): GlobalCustomField[] {
    return this.availableCustomFields.filter(field => !this.customFieldExists(field.name));
  }

  get registrationGroupsCount(): number {
    return this.registrationGroupTypes.reduce((total: number, groupType: OrganisationGroupType) => {
      return total + (groupType.organisation_groups?.length || 0);
    }, 0);
  }

  addCustomField() {
    if (!this.selectedCustomFieldName) {
      return;
    }

    const selected = this.availableCustomFields.find(field => field.name === this.selectedCustomFieldName);

    if (!selected || this.customFieldExists(selected.name)) {
      this.selectedCustomFieldName = '';
      return;
    }

    this.addCustomFieldGroup(selected);
    this.selectedCustomFieldName = '';
  }
  
  /**
   * Creates a new custom field group and adds it to the form array.
   * @param values Values to initialize the new custom field group with
   */
  addCustomFieldGroup(values: any) {
    this.customFields.push(this.createCustomFieldGroup(values));
  }

  /**
   * Updates a custom field group in the form array.
   * @param field Object containing index and group data
   */
  updateCustomFieldGroup(field: { index: number; group: any; }) {
    this.customFields.setControl(field.index, this.createCustomFieldGroup(field.group));
  }

  removeCustomFieldGroup(index: number) {
    this.customFields.removeAt(index);
  }

  customFieldExists(name: string): boolean {
    return this.customFields.controls.some(control => control.value?.name === name);
  }

  resetForm() {
    this.editorForm.reset();
  }

  cancel() {
    this.goToRegistrationForms();
  }

  goToRegistrationForms() {
    this.router.navigate(['/organisation/memberships/registration-forms']);
  }

  setupEvents() {
    this.events.on('OrganisationRegistrationForm:created', () => {
      this.goToRegistrationForms();
    });

    this.events.on('OrganisationRegistrationForm:updated', () => {
      this.goToRegistrationForms();
    });

    this.events.on('OrganisationSetting:loaded', () => {
      this.loadAvailableCustomFields();
    });
  }

  removeEvents() {
    this.events.off('OrganisationRegistrationForm:created');
    this.events.off('OrganisationRegistrationForm:updated');
    this.events.off('OrganisationSetting:loaded');
  }

  onSubmit(e: { preventDefault: () => void; }) {
    e.preventDefault();

    if( !this.editorForm.valid ) {
      return;
    }

    const form = new OrganisationRegistrationForm(this.editorForm.value);
    form.custom_fields = JSON.stringify(form.custom_fields);
    form.excluded_standard_fields = form.excluded_standard_fields.filter((item: { excluded: any; }) => item.excluded).map((item: { field: any; }) => item.field).join(',');

    if( form.id ) {
      return this.registrationFormService.update(form);
    }

    return this.registrationFormService.create(form);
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
