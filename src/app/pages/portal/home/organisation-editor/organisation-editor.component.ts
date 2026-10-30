import { Component, OnInit, ElementRef, OnDestroy, output, viewChild } from '@angular/core';
import { UntypedFormGroup, UntypedFormControl, Validators, ValidationErrors, ValidatorFn, FormsModule, ReactiveFormsModule, AbstractControl } from '@angular/forms';
import { OrganisationTypeService } from '../../../../shared/services/api/organisation-type.service';
import { OrganisationType } from '../../../../shared/model/api/organisation-type';
import { OrganisationService } from '../../../../shared/services/api/organisation.service';
import { Country } from '../../../../shared/model/api/country';
import { CountryService } from '../../../../shared/services/api/country.service';
import { Organisation } from '../../../../shared/model/api/organisation';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { EventsService } from '../../../../shared/services/events.service';
import { SubscriptionTypeService } from '../../../../shared/services/api/subscription-type.service';
import { SubscriptionType } from '../../../../shared/model/api/subscription-type';
import { SearchCountryField, CountryISO, PhoneNumberFormat, NgxIntlTelInputModule } from 'ngx-intl-tel-input';
import { TranslateService, TranslateModule } from '@ngx-translate/core';
import { TitleCasePipe } from '@angular/common';

export class CustomValidators {
  static validUrl: ValidatorFn = (control: AbstractControl): ValidationErrors | null  => {
    try {
      const regex = /https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)/;
      let str = control.value;

      if( str != '' && regex.test(str) == false ) {
        return { invalidUrl: true };
      }

      return null;

    } catch (_) {
      return { invalidUrl: true };
    }
  }
}


@Component({
    selector: 'app-organisation-editor-modal',
    templateUrl: './organisation-editor.component.html',
    styleUrls: ['./organisation-editor.component.scss'],
    imports: [FormsModule, ReactiveFormsModule, NgxIntlTelInputModule, TitleCasePipe, TranslateModule]
})
export class OrganisationEditorComponent implements OnInit, OnDestroy {

  public profileForm!: UntypedFormGroup;
  public orgTypes!: OrganisationType[];
  public countries!: Country[];
  private organisation!: Organisation;
  private modalRef!: NgbModalRef;
  private freePlan?: SubscriptionType | null;
  public modalTitle!: string;
  public currentStep = 1;
  public isEditing = false;
  public readonly totalSteps = 3;
  public readonly steps = [
    { number: 1, label: 'Select Organisation' },
    { number: 2, label: 'Complete Profile' },
    { number: 3, label: 'Review' }
  ];

  private readonly orgTypeIcons: [string, string][] = [
    ['bank', 'fa-university'],
    ['financial', 'fa-university'],
    ['school', 'fa-graduation-cap'],
    ['travel', 'fa-plane'],
    ['leisure', 'fa-plane'],
    ['non-governmental', 'fa-globe'],
    ['ngo', 'fa-globe'],
    ['non-profit', 'fa-heart-o'],
    ['political', 'fa-flag-o'],
    ['religious', 'fa-building'],
    ['business', 'fa-briefcase'],
    ['association', 'fa-building-o']
  ];

  separateDialCode = true;
  SearchCountryField = SearchCountryField;
  CountryISO = CountryISO;
  PhoneNumberFormat = PhoneNumberFormat;
  preferredCountries: CountryISO[] = [CountryISO.Ghana, CountryISO.Nigeria, CountryISO.Togo];

  readonly editorModal = viewChild<ElementRef>('editorModal');
  readonly saveProfile = output<Organisation>();

  constructor(
    public orgTypeService: OrganisationTypeService,
    public organisationService: OrganisationService,
    public countryService: CountryService,
    public subTypeService: SubscriptionTypeService,
    public modalService: NgbModal,
    public events: EventsService,
    public translate: TranslateService
  ) { }

  ngOnInit() {
    this.loadOrganisationTypes();
    this.loadCountries();
    this.loadSubscriptionTypes();
    this.setupEvents();
    this.setupProfileForm();
  }

  ngOnDestroy() {
    this.removeEvents();
  }

  setupProfileForm() {
    this.profileForm = new UntypedFormGroup({
      id: new UntypedFormControl(),
      organisation_type_id: new UntypedFormControl('', [Validators.required]),
      name: new UntypedFormControl('', [Validators.required]),
      email: new UntypedFormControl('', [Validators.required, Validators.email]),
      phone_intl: new UntypedFormControl("", [Validators.required, Validators.minLength(6), Validators.maxLength(15)]),
      country_id: new UntypedFormControl(80, [Validators.required]),
      address: new UntypedFormControl(''),
      city: new UntypedFormControl(''),
      state: new UntypedFormControl(''),
      post_code: new UntypedFormControl(''),
      website: new UntypedFormControl('', [CustomValidators.validUrl]),
      subscription_type_id: new UntypedFormControl(this.freePlan ? this.freePlan.id : null),
      subscription_length: new UntypedFormControl(1)
    });
  }

  loadOrganisationTypes() {
    this.orgTypeService.getAll({ sort: 'name:asc' }).subscribe((types: OrganisationType[]) => {
      this.orgTypes = types;
    });
  }

  loadCountries() {
    this.countryService.getAll({ active: 1, sort: 'name:asc' }).subscribe((countries: Country[]) => this.countries = countries);
  }

  loadSubscriptionTypes() {
    this.subTypeService.getAll({ active: 1 }).subscribe((subTypes: SubscriptionType[]) => {
      this.freePlan = subTypes.find((value) => value.name === 'free2');
      this.profileForm.patchValue({ subscription_type_id: this.freePlan?.id });
    });
  }

  setupEvents() {
    this.events.on('Organisation:created', () => this.hide());
    this.events.on('Organisation:updated', () => this.hide());
  }

  removeEvents() {
    this.events.off('Organisation:created');
    this.events.off('Organisation:updated');
  }

  selectOrgType(type: OrganisationType) {
    this.profileForm.patchValue({ organisation_type_id: type.id });
    // this.goToStep(2);
  }

  selectedOrgType(): OrganisationType | undefined {
    return this.orgTypes?.find((type) => Number(type.id) === Number(this.profileForm.value.organisation_type_id));
  }

  // The country <select> binds [value] as a string while ids are numbers.
  selectedCountry(): Country | undefined {
    return this.countries?.find((country) => Number(country.id) === Number(this.profileForm.value.country_id));
  }

  orgTypeIcon(type: OrganisationType | undefined): string {
    const name = type?.name?.toLowerCase() ?? '';
    const match = this.orgTypeIcons.find(([keyword]) => name.includes(keyword));

    return match ? match[1] : 'fa-building-o';
  }

  get step2Fields() {
    return ['name', 'email', 'phone_intl', 'country_id', 'website'];
  }

  get step2Valid(): boolean {
    return this.step2Fields.every((field) => this.profileForm.controls[field].valid);
  }

  nextStep() {
    if (this.currentStep === 1 && this.profileForm.controls['organisation_type_id'].invalid) {
      this.profileForm.controls['organisation_type_id'].markAsTouched();
      return;
    }

    if (this.currentStep === 2 && !this.step2Valid) {
      this.step2Fields.forEach((field) => this.profileForm.controls[field].markAsTouched());
      return;
    }

    this.goToStep(this.currentStep + 1);
  }

  previousStep() {
    this.goToStep(this.currentStep - 1);
  }

  goToStep(step: number) {
    if (step < 1 || step > this.totalSteps) {
      return;
    }

    this.currentStep = step;
  }

  onSubmit(e: Event) {
    e.preventDefault();

    if (!this.isEditing && this.currentStep !== this.totalSteps) {
      return;
    }

    if (!this.profileForm.valid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    const input = this.profileForm.value;
    input.phone = input.phone_intl.e164Number;

    this.organisation = new Organisation(input);
    const params = { contain: ['active_subscription.subscription_type', 'organisation_type'].join() };

    if (this.organisation.id) {
      return this.organisationService.update(this.organisation, params);
    }

    return this.organisationService.create(this.organisation, params);
  }

  show(organisation: Organisation | null = null) {
    this.setupProfileForm();
    this.isEditing = !!organisation;
    // Editing skips the wizard: the type is already chosen, so go straight to the profile form.
    this.currentStep = this.isEditing ? 2 : 1;
    this.modalRef = this.modalService.open(this.editorModal(), { size: 'lg' });

    if (organisation) {
      Object.assign(organisation, {
        phone_intl: organisation.phone,
        website: organisation.website || ''
      });

      this.modalTitle = this.translate.instant('Update Organisation Info');
      this.profileForm.patchValue(organisation);
    } else {
      this.modalTitle = this.translate.instant('Create New Organisation') + ' - ' + this.translate.instant('Free Plan');
    }
  }

  hide() {
    this.modalRef.close();
  }
}
