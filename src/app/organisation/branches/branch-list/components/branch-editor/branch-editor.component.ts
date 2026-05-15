import { Component, Input, Output, EventEmitter, viewChild } from '@angular/core';
import { FormArray, FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { OrganisationBranchService } from '../../../../../shared/services/api/organisation-branch.service';
import { OrganisationService } from '../../../../../shared/services/api/organisation.service';
import { TranslateService, TranslateModule } from '@ngx-translate/core';
import { OrganisationBranch } from '../../../../../shared/model/api/organisation-branch';
import { Organisation } from '../../../../../shared/model/api/organisation';
import { OrganisationMember } from '../../../../../shared/model/api/organisation-member';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { MemberControlComponent } from '../../../../../shared/components/forms/member-control/member-control.component';
import { BranchOrganisationSelectorComponent } from '../branch-organisation-selector/branch-organisation-selector.component';
import { SearchCountryField, CountryISO, PhoneNumberFormat, NgxIntlTelInputModule } from 'ngx-intl-tel-input';

interface ContactSelection {
  selecting: boolean;
  membership: OrganisationMember | null;
}

@Component({
  selector: 'app-branch-editor',
  templateUrl: './branch-editor.component.html',
  styleUrl: './branch-editor.component.scss',
  imports: [
    FormsModule,
    ReactiveFormsModule,
    TranslateModule,
    MemberControlComponent,
    BranchOrganisationSelectorComponent,
    NgxIntlTelInputModule,
  ]
})
export class BranchEditorComponent {
  readonly editorModal = viewChild<any>('editorModal');

  @Input() branch?: OrganisationBranch;
  @Output() submitted = new EventEmitter<OrganisationBranch>();
  @Output() dismissed = new EventEmitter<void>();

  separateDialCode = true;
  SearchCountryField = SearchCountryField;
  CountryISO = CountryISO;
  PhoneNumberFormat = PhoneNumberFormat;
  preferredCountries: CountryISO[] = [CountryISO.Ghana, CountryISO.Nigeria, CountryISO.Togo];

  public editorForm: FormGroup = new FormGroup({});
  public mode: 'pending' | 'connecting' | 'creating' = 'pending';
  public branchOrganisation?: Organisation;
  public contactSelections: ContactSelection[] = [];

  public constructor(
    public organisationService: OrganisationService,
    public branchService: OrganisationBranchService,
    public translate: TranslateService,
    public modalService: NgbModal,
  ) {}

  public ngOnInit() {
    this.setupEditorForm();
  }

  public ngOnChanges() {
    this.setupEditorForm();

    if (this.branch) {
      const branchData = (this.branch as any)?.branch || this.branch.branch_organisation;

      this.editorForm.patchValue({
        id: this.branch.id,
        branch_organisation_id: this.branch.branch_organisation_id,
        name: this.branch?.name || '',
        location: this.branch?.location || '',
      });

      this.branchOrganisation = branchData || undefined;

      const contacts = this.branch.contacts;
      if (contacts?.length) {
        contacts.forEach((c: any) => this.addContact({
          id: c.id,
          member_id: c.member_id,
          name: c.name || this.resolveContactName(c),
          role: c.role || c.designation || '',
          phone: c.phone || c.mobile_number || '',
          email: c.email || '',
          is_primary: c.is_primary ?? false,
        }));
      } else {
        if (this.branch.primary_contact) {
          this.addContact(this.contactFromSource(this.branch.primary_contact, true));
        }
        if ((this.branch as any).secondary_contact) {
          this.addContact(this.contactFromSource((this.branch as any).secondary_contact, false));
        }
        if (this.contactsArray.length === 0) {
          this.addContact();
        }
      }
    } else {
      this.addContact();
    }
  }

  public openModal() {
    this.mode = 'connecting';
    this.modalService.open(this.editorModal(), { size: 'lg' });
  }

  public hideModal() {
    this.modalService.dismissAll();
    this.resetForm();
    this.dismissed.emit();
  }

  private resetForm() {
    this.mode = 'pending';
    this.branchOrganisation = undefined;
    this.setupEditorForm();
  }

  setupEditorForm() {
    const activeOrganisation = this.organisationService.getActiveOrganisation();
    this.contactSelections = [];

    this.editorForm = new FormGroup({
      id: new FormControl(null),
      organisation_id: new FormControl(activeOrganisation?.id),
      branch_organisation_id: new FormControl(null),
      name: new FormControl(''),
      location: new FormControl(''),
      contacts: new FormArray([]),
    });
  }

  get contactsArray(): FormArray {
    return this.editorForm.get('contacts') as FormArray;
  }

  getContactGroup(index: number): FormGroup {
    return this.contactsArray.at(index) as FormGroup;
  }

  private createContactGroup(data?: any): FormGroup {
    return new FormGroup({
      id: new FormControl(data?.id || null),
      member_id: new FormControl(data?.member_id || null),
      name: new FormControl(data?.name || ''),
      role: new FormControl(data?.role || ''),
      phone: new FormControl(data?.phone || ''),
      email: new FormControl(data?.email || ''),
      is_primary: new FormControl(data?.is_primary ?? false),
    });
  }

  addContact(data?: any) {
    const group = this.createContactGroup(data);
    this.contactsArray.push(group);
    this.contactSelections.push({ selecting: false, membership: null });
    if (this.contactsArray.length === 1 && !data?.is_primary) {
      group.patchValue({ is_primary: true });
    }
  }

  removeContact(index: number) {
    const wasPrimary = this.getContactGroup(index).value.is_primary;
    this.contactsArray.removeAt(index);
    this.contactSelections.splice(index, 1);
    if (wasPrimary && this.contactsArray.length > 0) {
      this.setPrimaryContact(0);
    }
  }

  setPrimaryContact(index: number) {
    this.contactsArray.controls.forEach((ctrl, i) => {
      (ctrl as FormGroup).patchValue({ is_primary: i === index });
    });
  }

  isPrimaryContact(index: number): boolean {
    return !!this.getContactGroup(index)?.value?.is_primary;
  }

  setMemberForContact(index: number, membership: OrganisationMember | null | undefined) {
    this.contactSelections[index].membership = membership || null;
    if (!membership) {
      this.getContactGroup(index).patchValue({ member_id: null });
      return;
    }
    this.getContactGroup(index).patchValue({
      member_id: membership.member_id || membership.id,
      name: membership.member?.firstThenLastName() || '',
      role: membership.member?.occupation || '',
      phone: membership.member?.mobile_number || '',
      email: membership.member?.email || '',
    });
  }

  clearMemberForContact(index: number) {
    this.contactSelections[index].membership = null;
    this.getContactGroup(index).patchValue({ member_id: null });
  }

  isMemberSetForContact(index: number): boolean {
    return !!this.getContactGroup(index)?.value?.member_id;
  }

  toggleMemberSelector(index: number) {
    this.contactSelections[index].selecting = !this.contactSelections[index].selecting;
  }

  setModeToConnecting() {
    this.mode = 'connecting';
  }

  setModeToCreating() {
    this.mode = 'creating';
    this.branchOrganisation = undefined;
    this.editorForm.patchValue({
      branch_organisation_id: null,
    });
  }

  isConnecting() {
    return this.mode === 'connecting';
  }

  isCreating() {
    return this.mode === 'creating';
  }

  hasBranchId(): boolean {
    return !!this.editorForm.value.id;
  }

  setSelectedBranch(organisation: Organisation) {
    this.branchOrganisation = organisation;
    this.editorForm.patchValue({ 
        branch_organisation_id: organisation.id,
        name: organisation.name,
        location: this.resolveBranchLocation(organisation),
    });

    // Clear contacts atomically so row components fully rebind to new controls.
    this.contactsArray.clear();
    this.contactSelections = [];

    // If no contacts have been added yet, initialize with a primary contact from the organisation's owner
    const ownerMembership = this.resolveOwnerMembership(organisation);
    if (ownerMembership) {
      this.addContact(this.contactFromSource(ownerMembership, true));
      const ownerContactIndex = this.contactsArray.length - 1;
      if (ownerContactIndex >= 0) {
        this.contactSelections[ownerContactIndex].membership = ownerMembership;
      }
    } else {
      this.addContact();
    }
  }

  onSubmit(_event: Event) {
    _event.preventDefault();
    this.editorForm.markAllAsTouched();

    const isEdit = this.hasBranchId();

    if (!isEdit && this.isConnecting() && !this.editorForm.value.branch_organisation_id) {
      return;
    }

    const formValue = this.editorForm.value;
    const contacts = (formValue.contacts as any[]).map(c => ({
      ...c,
      phone: this.serializePhone(c.phone),
    }));

    const payload: any = {
      id: formValue.id,
      organisation_id: formValue.organisation_id,
      branch_organisation_id: this.isCreating() && !isEdit ? null : formValue.branch_organisation_id,
      name: formValue.name,
      location: formValue.location,
      contacts,
    };

    const branch = new OrganisationBranch(payload);
    this.submitted.emit(branch);
  }

  private serializePhone(phone: any): string {
    if (!phone) return '';
    if (typeof phone === 'string') return phone;
    return phone?.e164Number || phone?.internationalNumber || phone?.number || '';
  }

  private resolveContactName(contact: any): string {
    if (typeof contact?.name === 'function') return contact.name();
    return contact?.name || contact?.full_name
      || [contact?.first_name, contact?.last_name].filter(Boolean).join(' ') || '';
  }

  private resolveBranchLocation(branch: any): string {
    if (!branch) return '';
    if (branch.location) return branch.location;
    if (branch.address) return branch.address;
    const city = branch.city?.name || branch.city || branch.town || '';
    const region = branch.region?.name || branch.region || '';
    return [city, region].filter(Boolean).join(', ');
  }

  private resolveOwnerMembership(organisation: any): OrganisationMember | null {
    const owner = organisation?.membership
      || organisation?.owner_membership
      || organisation?.default_owner_membership
      || organisation?.owner?.membership
      || null;

    if (!owner) {
      return null;
    }

    return owner instanceof OrganisationMember ? owner : new OrganisationMember(owner);
  }

  private contactFromSource(source: any, isPrimary: boolean): any {
    const member = source?.member || null;
    return {
      member_id: source?.member_id || member?.id || null,
      name: this.resolveContactName(source) || this.resolveContactName(member),
      role: source?.occupation || member?.occupation || '',
      phone: source?.mobile_number || source?.phone || member?.mobile_number || member?.phone || '',
      email: source?.email || member?.email || '',
      is_primary: isPrimary,
    };
  }
}
