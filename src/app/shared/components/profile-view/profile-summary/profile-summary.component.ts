import { Component, Input, OnInit } from '@angular/core';
import { OrganisationMember } from '../../../../shared/model/api/organisation-member';
import { TitleCasePipe, DatePipe } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'app-profile-summary',
    templateUrl: './profile-summary.component.html',
    styleUrls: ['./profile-summary.component.scss'],
    imports: [TitleCasePipe, DatePipe, TranslateModule]
})
export class ProfileSummaryComponent implements OnInit {

  public mbsp: OrganisationMember | undefined;

  constructor() { }

  ngOnInit(): void {
  }

  @Input()
  set membership(value: OrganisationMember | undefined) {
    this.mbsp = value;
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
}
