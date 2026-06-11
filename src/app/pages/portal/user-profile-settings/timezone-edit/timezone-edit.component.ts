import { Component, OnInit } from '@angular/core';
import { NgFor } from '@angular/common';
import Swal from 'sweetalert2';
import { Subscription } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { MemberAccount } from '../../../../shared/model/api/member-account';
import { AuthService } from '../../../../shared/services/api/auth.service';
import { EventsService } from '../../../../shared/services/events.service';
import { MemberAccountService } from '../../../../shared/services/api/member-account.service';

@Component({
    selector: 'app-timezone-edit',
    templateUrl: './timezone-edit.component.html',
    styleUrls: ['./timezone-edit.component.scss'],
    imports: [NgFor, FormsModule, TranslateModule]
})
export class TimezoneEditComponent implements OnInit {

  public timeZone = '';
  public timeZoneOptions: string[] = [];
  private memberAccount!: MemberAccount;
  private subscriptions: Subscription[] = [];

  constructor(
    public authService: AuthService,
    public events: EventsService,
    public memberAccountService: MemberAccountService
  ) { }

  ngOnInit(): void {
    this.initializeTimeZoneOptions();
    this.initializeMemberAccount();
    this.setupEvents();
  }


  ngOnDestroy() {
    this.removeEvents();
  }

  initializeMemberAccount() {
    this.memberAccount = this.authService.userStorageData();
    this.timeZone = this.memberAccount.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;

    if (this.timeZone && !this.timeZoneOptions.includes(this.timeZone)) {
      this.timeZoneOptions = [this.timeZone, ...this.timeZoneOptions];
    }
  }

  initializeTimeZoneOptions() {
    const supportedValuesOf = (Intl as unknown as {
      supportedValuesOf?: (key: string) => string[];
    }).supportedValuesOf;

    this.timeZoneOptions = supportedValuesOf
      ? supportedValuesOf('timeZone')
      : [Intl.DateTimeFormat().resolvedOptions().timeZone];
  }

  setupEvents() {
    this.events.on('MemberAccount:updated', () => {
      const sub = this.authService.me(true).subscribe();
      this.subscriptions.push(sub);
      Swal.fire('Request successful', 'Your timezone has been set successfully.', 'success');
    });
  }

  removeEvents() {
    this.events.off('MemberAccount:updated');
  }


  saveTimeZone() {
    this.memberAccount.timezone = this.timeZone;

    this.memberAccountService.update(this.memberAccount);
  }

}
