import { Component, OnDestroy, OnInit, viewChild } from '@angular/core';
import { Validators, UntypedFormControl, UntypedFormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import Swal from 'sweetalert2';
import { MemberAccount } from '../../../../shared/model/api/member-account';
import { AuthService } from '../../../../shared/services/api/auth.service';
import { MemberAccountService } from '../../../../shared/services/api/member-account.service';
import { EventsService } from '../../../../shared/services/events.service';

@Component({
    selector: 'app-change-password',
    templateUrl: './change-password.component.html',
    styleUrls: ['./change-password.component.scss'],
    imports: [FormsModule, ReactiveFormsModule, TranslateModule]
})
export class ChangePasswordComponent implements OnInit, OnDestroy {
  readonly changePasswordModal = viewChild<any>('changePasswordModal');

  public changePasswordForm!: UntypedFormGroup;
  public passwordMismatch = false;
  public passwordSubmitting = false;
  public memberAccount!: MemberAccount;

  constructor(
    public modalService: NgbModal,
    public authService: AuthService,
    public memberAccountService: MemberAccountService,
    public events: EventsService,
    public translate: TranslateService
  ) {}

  ngOnInit(): void {
    this.setupChangePasswordForm();
    this.initializeMemberAccount();
    this.setupEvents();
  }

  ngOnDestroy(): void {
    this.events.off('auth:refreshed');
  }

  setupEvents() {
    this.events.on('auth:refreshed', () => {
      this.memberAccount = this.authService.getLoggedInUser();
    });
  }

  initializeMemberAccount() {
    this.memberAccount = this.authService.getLoggedInUser();
  }

  setupChangePasswordForm() {
    this.changePasswordForm = new UntypedFormGroup({
      password: new UntypedFormControl('', [
        Validators.required,
        Validators.pattern('(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[$@$!%*?&])[A-Za-z\\d$@$!%*?&].{8,}')
      ]),
      password_confirmation: new UntypedFormControl('', Validators.required)
    });
  }

  openChangePasswordModal() {
    this.passwordMismatch = false;
    this.changePasswordForm.reset();
    this.modalService.open(this.changePasswordModal());
  }

  submitChangePassword(event: Event) {
    event.preventDefault();

    if (this.changePasswordForm.invalid || !this.memberAccount?.id) {
      this.changePasswordForm.markAllAsTouched();
      return;
    }

    const password = this.changePasswordForm.controls.password?.value;
    const passwordConfirmation = this.changePasswordForm.controls.password_confirmation?.value;

    if (password !== passwordConfirmation) {
      this.passwordMismatch = true;
      return;
    }

    this.passwordMismatch = false;
    this.passwordSubmitting = true;

    const username = this.memberAccount.username || this.memberAccount.member?.email || '';

    this.memberAccountService.changePassword(this.memberAccount.id, username, password).subscribe({
      next: () => {
        this.passwordSubmitting = false;
        this.modalService.dismissAll();

        Swal.fire(
          this.translate.instant('Password Updated'),
          this.translate.instant('Your password has been changed successfully. Use this new password the next time you sign in.'),
          'success'
        );
      },
      error: () => {
        this.passwordSubmitting = false;
      }
    });
  }
}
