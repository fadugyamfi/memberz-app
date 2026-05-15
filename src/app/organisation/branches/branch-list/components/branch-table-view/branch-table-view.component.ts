import { Component, EventEmitter, Input, Output } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { NgbDropdownModule } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { OrganisationBranch } from '../../../../../shared/model/api/organisation-branch';
import { OrganisationBranchService } from '../../../../../shared/services/api/organisation-branch.service';

@Component({
  selector: 'app-branch-table-view',
  templateUrl: './branch-table-view.component.html',
  styleUrl: './branch-table-view.component.scss',
  imports: [DecimalPipe, NgbDropdownModule, TranslateModule]
})
export class BranchTableViewComponent {
  @Input() public branches: OrganisationBranch[] = [];

  @Output() public edit = new EventEmitter<OrganisationBranch>();
  @Output() public delete = new EventEmitter<OrganisationBranch>();

  public constructor(
    private translate: TranslateService,
    public branchService: OrganisationBranchService
  ) {}

  getBranchData(orgBranch: OrganisationBranch): any {
    return (orgBranch as any)?.branch || orgBranch?.branch_organisation || null;
  }

  getBranchName(orgBranch: OrganisationBranch): string {
    const branch = this.getBranchData(orgBranch);
    return orgBranch?.name || branch?.name || this.translate.instant('Unnamed Branch');
  }

  getLocation(orgBranch: OrganisationBranch): string {
    if (orgBranch?.location) {
      return orgBranch.location;
    }

    const branch = this.getBranchData(orgBranch);
    const region = branch?.region?.name || branch?.region;
    const city = branch?.city?.name || branch?.city || branch?.town;
    const location = [city, region].filter(Boolean).join(', ');

    return location || this.translate.instant('N/A');
  }

  getUpcomingEventsCount(orgBranch: OrganisationBranch): number {
    return Number((orgBranch as any)?.summary?.upcoming_events_count || 0);
  }

  getMembershipCount(orgBranch: OrganisationBranch): number {
    return Number((orgBranch as any)?.summary?.membership_count || 0);
  }

  getContributionsLabel(orgBranch: OrganisationBranch): string {
    const contributions = (orgBranch as any)?.summary?.contributions_ytd;

    if (!Array.isArray(contributions) || !contributions.length) {
      return this.translate.instant('N/A');
    }

    return contributions
      .sort((a: any, b: any) => {
        const amountA = Number(a?.total || 0);
        const amountB = Number(b?.total || 0);
        return amountB - amountA;
      })
      .map((contribution: any) => `${contribution?.currency_code || ''} ${Number(contribution?.total || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`.trim())
      [0] || this.translate.instant('N/A');
  }

  getPrimaryContact(orgBranch: OrganisationBranch): any {
    const contacts = (orgBranch as any)?.contacts;

    if (Array.isArray(contacts) && contacts.length) {
      const explicitPrimary = contacts.find((contact: any) => this.isPrimaryContact(orgBranch, contact));
      if (explicitPrimary) {
        return explicitPrimary;
      }
      return contacts[0];
    }

    return orgBranch?.primary_contact || null;
  }

  getPrimaryContactName(orgBranch: OrganisationBranch): string {
    const contact = this.getPrimaryContact(orgBranch);
    if (!contact) {
      return this.translate.instant('N/A');
    }

    if (typeof contact?.name === 'function') {
      return contact.name();
    }

    return contact?.name || contact?.full_name || [contact?.first_name, contact?.last_name].filter(Boolean).join(' ') || this.translate.instant('N/A');
  }

  getPrimaryContactRole(orgBranch: OrganisationBranch): string {
    const contact = this.getPrimaryContact(orgBranch);

    if (!contact) {
      return this.translate.instant('N/A');
    }

    return  contact?.role || this.translate.instant('N/A');
  }

  getPrimaryContactEmail(orgBranch: OrganisationBranch): string {
    const contact = this.getPrimaryContact(orgBranch);
    if (!contact) {
      return this.translate.instant('N/A');
    }
    return contact?.email || this.translate.instant('N/A');
  }

  getPrimaryContactPhone(orgBranch: OrganisationBranch): string {
    const contact = this.getPrimaryContact(orgBranch);
    if (!contact) {
      return this.translate.instant('N/A');
    }
    return contact?.phone || this.translate.instant('N/A');
  }

  isPrimaryContact(orgBranch: OrganisationBranch, contact: any): boolean {
    if (!contact) {
      return false;
    }

    const explicitPrimary = contact?.is_primary ?? contact?.primary ?? contact?.isPrimary;
    if (explicitPrimary !== undefined && explicitPrimary !== null) {
      return Boolean(explicitPrimary);
    }

    const type = String(contact?.type || contact?.contact_type || '').toLowerCase();
    if (type === 'primary') {
      return true;
    }

    const primary = orgBranch?.primary_contact;
    if (!primary) {
      return false;
    }

    if (contact?.member_id && (primary as any)?.member_id && contact.member_id === (primary as any).member_id) {
      return true;
    }

    if (contact?.member_id && primary?.id && contact.member_id === primary.id) {
      return true;
    }

    const contactEmail = String(contact?.email || '').toLowerCase().trim();
    const primaryEmail = String((primary as any)?.email || '').toLowerCase().trim();
    if (contactEmail && primaryEmail && contactEmail === primaryEmail) {
      return true;
    }

    return false;
  }

  onEdit(branch: OrganisationBranch) {
    this.edit.emit(branch);
  }

  onDelete(branch: OrganisationBranch) {
    this.delete.emit(branch);
  }
}
