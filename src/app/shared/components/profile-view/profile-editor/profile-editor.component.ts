import { Component, OnInit, OnDestroy, output } from '@angular/core';
import { UntypedFormGroup, UntypedFormControl, Validators, FormControl, FormsModule, ReactiveFormsModule, AbstractControl } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import Swal from 'sweetalert2';
import { Subscription } from 'rxjs';
import { TranslateService, TranslateModule } from '@ngx-translate/core';
import { CommonModule } from '@angular/common';
import { Member } from '../../../model/api/member';
import { OrganisationMember } from '../../../model/api/organisation-member';
import { OrganisationMemberCategory } from '../../../model/api/organisation-member-category';
import { MemberService } from '../../../services/api/member.service';
import { OrganisationMemberCategoryService } from '../../../services/api/organisation-member-category.service';
import { OrganisationMemberService } from '../../../services/api/organisation-member.service';
import { OrganisationService } from '../../../services/api/organisation.service';
import { EventsService } from '../../../services/events.service';
import { OrganisationSettingService } from '../../../services/api/organisation-setting.services';
import { CustomField, OrganisationSettingType } from '../../../model/api/organisation-setting-type';
import { OrganisationSetting } from '../../../model/api/organisation-setting';
import { SearchCountryField, CountryISO, PhoneNumberFormat, NgxIntlTelInputModule } from 'ngx-intl-tel-input';


@Component({
    selector: 'app-profile-editor',
    templateUrl: './profile-editor.component.html',
    styleUrls: ['./profile-editor.component.scss'],
    imports: [FormsModule, ReactiveFormsModule, TranslateModule, NgxIntlTelInputModule, CommonModule]
})
export class ProfileEditorComponent implements OnInit, OnDestroy {

  public categories!: OrganisationMemberCategory[];
  public customFields: CustomField[] = [];
  public profileForm!: UntypedFormGroup;
  public membershipForm!: UntypedFormGroup;

  public mbshp!: OrganisationMember;
  public subscriptions: Subscription[] = [];
  public editorTitle = 'Add New Member Profile';
  public editorIcon = 'fa-user-plus';
  public submitted = false;

  separateDialCode = true;
  SearchCountryField = SearchCountryField;
  CountryISO = CountryISO;
  PhoneNumberFormat = PhoneNumberFormat;
  preferredCountries: CountryISO[] = [CountryISO.Ghana, CountryISO.Nigeria, CountryISO.Togo];

  public readonly saved = output<OrganisationMember>();
  public readonly cancelled = output<void>();

  constructor(
    public categoryService: OrganisationMemberCategoryService,
    public organisationService: OrganisationService,
    public profileService: MemberService,
    public membershipService: OrganisationMemberService,
    public organisationSettingService: OrganisationSettingService,
    public events: EventsService,
    public router: Router,
    public route: ActivatedRoute,
    public $t: TranslateService
  ) { }

  ngOnInit() {
    this.loadCustomFields();
    this.setupEditorForm();
    this.setupEvents();
    this.fetchMemberCategories();

    if ( this.route.snapshot.data.editMode || this.membershipService.editing ) {
      this.editorTitle = this.$t.instant('Edit Member Profile');
      this.editorIcon = 'fa-pencil';
      this.loadProfile();
    } else {
      this.editorTitle = this.$t.instant('Add New Member Profile');
      this.editorIcon = 'fa-user-plus';

      // Surface the required fields immediately so users can see why
      // "Save Changes" is disabled.
      this.profileForm.markAllAsTouched();
      this.membershipForm.markAllAsTouched();
    }
  }

  ngOnDestroy() {
    this.removeEvents();
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  set membership(value) {
    this.mbshp = value;

    if (value) {
      this.membershipForm.patchValue(this.membership);
      this.membershipForm.controls.organisation_no.enable();
      this.profileForm.patchValue(this.membership.member as Member);
      
      // Patch custom attributes if they exist
      const customAttrs = this.resolveCustomAttributes(value.custom_attributes);
      if (customAttrs && Object.keys(customAttrs).length > 0) {
        this.membershipForm.patchValue({ custom_attributes: customAttrs });
      }
    }
  }

  get membership() {
    return this.mbshp;
  }

  loadProfile() {
    this.membership = this.membershipService.getSelectedModel();
  }

  /**
   * Loads the list of member categories to display on the form
   */
  fetchMemberCategories() {
    this.categoryService.getAll({
      active: 1,
      limit: '100',
      sort: 'default:desc,name:asc'
    }).subscribe((categories: OrganisationMemberCategory[]) => {
      this.categories = categories;
    });
  }

  setupEditorForm() {
    const activeOrganisation = this.organisationService.getActiveOrganisation();

    this.membershipForm = new UntypedFormGroup({
      id: new UntypedFormControl(),
      organisation_id: new UntypedFormControl(activeOrganisation?.id),
      member_id: new UntypedFormControl(),
      organisation_no: new UntypedFormControl({ value: '', disabled: true }),
      organisation_member_category_id: new UntypedFormControl('', [Validators.required]),
      active: new UntypedFormControl(1),
      approved: new UntypedFormControl(1),
      custom_attributes: new UntypedFormGroup({})
    });

    // Add dynamic controls for custom fields
    this.customFields.forEach(field => {
      const validators = field.required ? [Validators.required] : [];
      (this.membershipForm.get('custom_attributes') as UntypedFormGroup).addControl(
        field.name,
        new UntypedFormControl('', validators)
      );
    });

    this.profileForm = new UntypedFormGroup({
      id: new UntypedFormControl(),
      title: new UntypedFormControl(),
      first_name: new UntypedFormControl('', [Validators.required]),
      last_name: new UntypedFormControl('', [Validators.required]),
      gender: new UntypedFormControl('', [Validators.required]),
      middle_name: new UntypedFormControl(''),
      dob: new UntypedFormControl(''),
      marital_status: new UntypedFormControl(''),
      occupation: new UntypedFormControl(),
      business_name: new UntypedFormControl(),
      nationality: new UntypedFormControl(''),
      place_of_birth: new UntypedFormControl(''),
      email: new UntypedFormControl('', [Validators.email]),
      mobile_number: new UntypedFormControl(''),
      active: new UntypedFormControl(1),
      address: new FormControl<string>(''),
      residential_address: new FormControl<string>(''),
      residential_city: new FormControl<string>(''),
      residential_region: new FormControl<string>('')
    });
  }

  onSubmit(e: Event) {
    e.preventDefault();
    this.submitted = true;

    if (this.profileForm.invalid || this.membershipForm.invalid) {
      this.profileForm.markAllAsTouched();
      this.membershipForm.markAllAsTouched();
      return;
    }

    const profile = new Member(this.profileForm.value);
    const membershipValue = this.membershipForm.value;
    const membership = new OrganisationMember(membershipValue);
    const params = { contain: ['member.profile_photo', 'organisation_member_category'].join() };

    if( profile.mobile_number && typeof profile.mobile_number === 'object' ) {
      profile.mobile_number = (profile.mobile_number as any).e164Number;
    }

    // Stringify custom attributes
    const customAttrs = membershipValue.custom_attributes;
    if (customAttrs && Object.keys(customAttrs).length > 0) {
      (membership.custom_attributes as any) = customAttrs;
    }

    if (membership.id) {
      Swal.fire(
        this.$t.instant('Saving Changes'),
        this.$t.instant('Saving Membership Changes') + '.' + this.$t.instant('Please wait') + '...',
        'info'
      );
      Swal.showLoading();

      this.profileService.update(profile);
      this.membershipService.update(membership, params);
      return;
    }

    Swal.fire(
      this.$t.instant('Creating New Membership'),
      this.$t.instant('Creating Membership') + '.' + this.$t.instant('Please wait') + '...',
      'info'
    );
    Swal.showLoading();

    this.profileService.create(profile);
  }

  get cannotSave(): boolean {
    return this.profileForm?.invalid || this.membershipForm?.invalid;
  }

  shouldShowError(control: AbstractControl | null, errorKey?: string): boolean {
    if (!control) {
      return false;
    }

    const show = this.submitted || control.touched || control.dirty;

    if (!show) {
      return false;
    }

    return errorKey ? !!control.errors?.[errorKey] : control.invalid;
  }

  setupEvents() {
    this.events.on('Member:created', (member: Member) => {
      this.membershipForm.patchValue({ member_id: member.id });
      const membership = new OrganisationMember(this.membershipForm.value);
      const params = { contain: ['member.profile_photo', 'organisation_member_category'].join() };
      this.membershipService.create(membership, params);
    });

    this.events.on('OrganisationMember:created', (membership: OrganisationMember) => {
      Swal.close();
      this.membershipService.setEditing(false);
      this.membershipService.setSelectedModel(membership);
      this.saved.emit(membership);
    });

    this.events.on('OrganisationMember:updated', (membership: OrganisationMember) => {
      Swal.close();
      this.membershipService.setEditing(false);
      this.membershipService.setSelectedModel(membership);
      this.saved.emit(membership);
    });
  }

  removeEvents() {
    this.events.off('Member:created');
    this.events.off('OrganisationMember:created');
    this.events.off('OrganisationMember:updated');
  }

  /**
   * Load available custom fields from organisation settings
   */
  loadCustomFields() {
    const settings = this.organisationSettingService.getOrganisationSettings() || [];
    const setting = settings.find((item: OrganisationSetting) => item.organisation_setting_type_id === OrganisationSettingType.CUSTOM_FIELDS);
    this.customFields = this.decodeCustomFields(setting?.value);
  }

  /**
   * Decode custom fields JSON from organisation setting value
   */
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

  /**
   * Parse custom attributes from JSON string or object
   */
  private resolveCustomAttributes(attrs: any): any {
    if (!attrs) {
      return {};
    }

    try {
      return typeof attrs === 'string' ? JSON.parse(attrs) : attrs;
    } catch {
      return {};
    }
  }

  cancel() {
    const action = this.membership ? 'Update' : 'Creation';
    Swal.fire({
      title: this.$t.instant(`Cancel Membership ${action}?`),
      text: this.$t.instant(`This action will cancel the membership creation / update and any changes made will be lost`)
        + '.' + this.$t.instant(`Are you sure you want to continue?`),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: this.$t.instant('Yes'),
      cancelButtonText: this.$t.instant('No'),
      cancelButtonColor: '#933'
    }).then((confirmAction) => {
      if (confirmAction.value) {
        this.membershipService.setEditing(false);
        this.cancelled.emit();
      }
    });
  }
}
