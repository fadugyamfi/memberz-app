import { Component, Input } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ProfileImageComponent } from '../../../../../shared/components/profile-view/profile-image/profile-image.component';

@Component({
  selector: 'app-branch-contact',
  templateUrl: './branch-contact.component.html',
  styleUrl: './branch-contact.component.scss',
  imports: [ProfileImageComponent, TranslateModule]
})
export class BranchContactComponent {
  @Input() public label = '';
  @Input() public contact: any = null;
  @Input() public emptyText = '';

  public constructor(private translate: TranslateService) {}

  getContactName(): string {
    if (!this.contact) {
      return this.translate.instant('N/A');
    }

    if (typeof this.contact.name === 'function') {
      return this.contact.name();
    }

    return this.contact.name || this.contact.full_name || [this.contact.first_name, this.contact.last_name].filter(Boolean).join(' ') || this.translate.instant('N/A');
  }

  getContactPhone(): string | null {
    return this.contact?.mobile_number || this.contact?.phone || null;
  }

  getContactEmail(): string | null {
    return this.contact?.email || null;
  }

  getContactRole(): string | null {
    return this.contact?.designation || this.contact?.role || this.contact?.organisation_role?.name || this.contact?.occupation || null;
  }
}
