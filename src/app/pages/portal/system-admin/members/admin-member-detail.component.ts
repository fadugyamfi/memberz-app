import { Component, OnDestroy, OnInit, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule, ReactiveFormsModule, UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { NgbModal, NgbModule } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AvatarModule } from 'ngx-avatars';
import Swal from 'sweetalert2';
import { MemberAccount } from '../../../../shared/model/api/member-account';
import { AdminMemberAccountService } from '../../../../shared/services/api/admin-member-account.service';
import { AuthService } from '../../../../shared/services/api/auth.service';
import { EventsService } from '../../../../shared/services/events.service';

// Biodata shown read-only in the Profile card (only the ones that have a value).
const PROFILE_FIELDS: { key: string; label: string }[] = [
  { key: 'title', label: 'Title' }, { key: 'gender', label: 'Gender' }, { key: 'dob', label: 'Date of birth' },
  { key: 'email', label: 'Email' }, { key: 'marital_status', label: 'Marital status' }, { key: 'nationality', label: 'Nationality' },
  { key: 'place_of_birth', label: 'Place of birth' }, { key: 'occupation', label: 'Occupation' }, { key: 'profession', label: 'Profession' },
  { key: 'business_name', label: 'Business' }, { key: 'address', label: 'Address' }, { key: 'residential_address', label: 'Residential address' },
  { key: 'residential_city', label: 'City' }, { key: 'residential_region', label: 'Region' }, { key: 'home_town', label: 'Home town' }
];

@Component({
  selector: 'app-admin-member-detail',
  standalone: true,
  imports: [AvatarModule, DatePipe, RouterLink, FormsModule, ReactiveFormsModule, NgbModule, TranslateModule],
  templateUrl: './admin-member-detail.component.html'
})
export class AdminMemberDetailComponent implements OnInit, OnDestroy {
  readonly editorModal = viewChild<any>('editorModal');

  public account: MemberAccount | null = null;
  public loadFailed = false;
  public activeTabId = 1;
  public fieldErrors: { [field: string]: string[] } = {};
  public modalError = '';
  public editForm: UntypedFormGroup;

  private accountId: number;

  constructor(
    public adminMemberAccountService: AdminMemberAccountService,
    public modalService: NgbModal,
    public translate: TranslateService,
    public events: EventsService,
    public authService: AuthService,
    public route: ActivatedRoute,
    public router: Router
  ) {
    this.accountId = Number(this.route.snapshot.paramMap.get('id'));

    this.editForm = new UntypedFormGroup({
      username: new UntypedFormControl(''),
      mobile_number: new UntypedFormControl(''),
      timezone: new UntypedFormControl(''),
      email_2fa: new UntypedFormControl(false),
      title: new UntypedFormControl(''),
      first_name: new UntypedFormControl(''),
      middle_name: new UntypedFormControl(''),
      last_name: new UntypedFormControl(''),
      gender: new UntypedFormControl(''),
      dob: new UntypedFormControl(''),
      email: new UntypedFormControl(''),
      occupation: new UntypedFormControl(''),
      address: new UntypedFormControl('')
    });
  }

  ngOnInit(): void {
    this.setupEvents();
    this.load();
  }

  setupEvents() {
    this.events.on('AdminMemberAccount:updated', () => {
      this.modalService.dismissAll();
      this.fieldErrors = {};
      this.modalError = '';
      this.load();
    });
    this.events.on('AdminMemberAccount:deleted', () => this.router.navigate(['/portal/admin/members']));
    this.events.on('AdminMemberAccount:update:error', (error: HttpErrorResponse) => {
      this.fieldErrors = error?.error?.errors || {};
      this.modalError = error?.error?.errors ? '' : (error?.error?.message || '');
    });
  }

  ngOnDestroy(): void {
    this.events.off(['AdminMemberAccount:updated', 'AdminMemberAccount:deleted', 'AdminMemberAccount:update:error']);
  }

  load() {
    this.loadFailed = false;

    this.adminMemberAccountService.getById(this.accountId).subscribe({
      next: account => this.account = account,
      error: () => this.loadFailed = true
    });
  }

  get acc(): any {
    return this.account as any;
  }

  get seats(): any[] {
    return this.acc?.organisation_accounts || [];
  }

  get memberships(): any[] {
    return this.acc?.memberships || [];
  }

  get profileFields(): { label: string; value: any }[] {
    const member: any = this.account?.member;
    return PROFILE_FIELDS
      .filter(f => member && member[f.key])
      .map(f => ({ label: f.label, value: member[f.key] }));
  }

  /** Why Impersonate is unavailable (the API enforces the same rules; this only avoids a pointless 422). */
  get impersonateBlockedReason(): string {
    if (this.acc?.is_system_admin) { return 'System admins cannot be impersonated'; }
    if (this.acc?.deleted || !this.acc?.active) { return 'Account is inactive'; }
    if (!this.seats.length) { return 'User has no organisation accounts'; }
    return '';
  }

  impersonate() {
    this.authService.impersonate({ id: this.accountId }, this.account?.member?.name() || this.acc.username);
  }

  fieldError(field: string): string {
    return (this.fieldErrors[field] || []).join(' ');
  }

  confirm(title: string, text: string, confirmButtonText: string): Promise<boolean> {
    return Swal.fire({
      title: this.translate.instant(title),
      text: this.translate.instant(text),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: this.translate.instant(confirmButtonText)
    }).then(action => !!action.value);
  }

  showEditor() {
    const a = this.acc;
    const m: any = this.account?.member || {};
    this.fieldErrors = {};
    this.modalError = '';
    this.editForm.patchValue({
      username: a.username, mobile_number: a.mobile_number, timezone: a.timezone, email_2fa: a.email_2fa == 1,
      title: m.title, first_name: m.first_name, middle_name: m.middle_name, last_name: m.last_name, gender: m.gender,
      dob: m.dob, email: m.email, occupation: m.occupation, address: m.address
    });
    this.modalService.open(this.editorModal(), { size: 'lg' });
  }

  saveEdit(e: Event) {
    e.preventDefault();
    const { username, mobile_number, timezone, email_2fa, ...member } = this.editForm.value;

    this.fieldErrors = {};
    this.adminMemberAccountService.update(new MemberAccount({
      id: this.accountId, username, mobile_number, timezone, email_2fa: email_2fa ? 1 : 0, member
    }));
  }

  toggleActive() {
    const activate = !this.acc.active;

    this.confirm(
      activate ? 'Activate account?' : 'Deactivate account?',
      activate ? 'The user will be able to sign in again.' : 'The user will no longer be able to sign in.',
      activate ? 'Activate' : 'Deactivate'
    ).then(ok => {
      if (ok) {
        this.adminMemberAccountService.update(new MemberAccount({ id: this.accountId, active: activate ? 1 : 0 }));
      }
    });
  }

  sendReset() {
    this.confirm('Send password reset?', 'The user will receive the standard password reset email.', 'Send').then(ok => {
      if (!ok) {
        return;
      }

      this.adminMemberAccountService.sendPasswordReset(this.account!).subscribe({
        next: (res: any) => Swal.fire(this.translate.instant('Sent'), res?.message, 'success'),
        error: (error: HttpErrorResponse) => Swal.fire(
          this.translate.instant('Not sent'),
          error?.error?.message || this.translate.instant('Could not send the reset link.'),
          'error'
        )
      });
    });
  }

  deleteAccount() {
    this.confirm('Delete account?', 'The account is deactivated and marked deleted, and the user can no longer sign in.', 'Delete').then(ok => {
      if (ok) {
        this.adminMemberAccountService.remove(this.account!);
      }
    });
  }
}
