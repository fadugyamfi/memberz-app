import { Component, EventEmitter, Input, Output } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { OrganisationBranch } from '../../../../../shared/model/api/organisation-branch';
import { BranchContactComponent } from '../branch-contact/branch-contact.component';
import { NgbDropdownModule } from '@ng-bootstrap/ng-bootstrap';
import { AvatarModule } from 'ngx-avatars';

@Component({
  selector: 'app-branch-card',
  templateUrl: './branch-card.component.html',
  styleUrl: './branch-card.component.scss',
  imports: [DecimalPipe, TranslateModule, BranchContactComponent, NgbDropdownModule, AvatarModule]
})
export class BranchCardComponent {
  @Input() public orgBranch!: OrganisationBranch;
  @Input() public rowNumber = 1;

  @Output() public edit = new EventEmitter<OrganisationBranch>();
  @Output() public delete = new EventEmitter<OrganisationBranch>();

  public constructor(private translate: TranslateService) {}

  getBranch(): any {
    return (this.orgBranch as any)?.branch || this.orgBranch?.branch_organisation || null;
  }

  getBranchName(): string {
    return this.orgBranch?.name || this.translate.instant('Unnamed Branch');
  }

  getBranchLogo(): string | null {
    const branch = this.getBranch();
    return branch?.logo || null;
  }

  getBranchPhone(): string | null {
    const branch = this.getBranch();
    return branch?.phone || branch?.mobile_number || null;
  }

  getBranchLocation(): string | null {
    return this.orgBranch?.location || this.deriveLocationFromBranch() || this.translate.instant('N/A');
  }

  deriveLocationFromBranch(): string | null {
    const branch = this.getBranch();
    const region = branch?.region?.name || branch?.region;
    const city = branch?.city?.name || branch?.city || branch?.town;
    const parts = [city, region].filter(Boolean);
    return parts.length ? parts.join(', ') : null;
  }

  getMembershipCount(): number {
    return Number((this.orgBranch as any)?.summary?.membership_count || 0);
  }

  getUpcomingEventsCount(): number {
    return Number((this.orgBranch as any)?.summary?.upcoming_events_count || 0);
  }

  getContributions(): Array<{ currency_code: string; total: number }> {
    const contributions = (this.orgBranch as any)?.summary?.contributions_ytd;
    return Array.isArray(contributions) ? contributions : [];
  }

  getContacts(): any[] {
    const contacts = (this.orgBranch as any)?.contacts;

    if (Array.isArray(contacts) && contacts.length) {
      return [...contacts].sort((a, b) => Number(this.isPrimaryContact(b)) - Number(this.isPrimaryContact(a)));
    }

    return [this.orgBranch?.primary_contact, this.orgBranch?.secondary_contact].filter(Boolean);
  }

  getContactLabel(contact: any): string {
    return this.isPrimaryContact(contact) ? 'Primary Contact' : 'Contact';
  }

  getContactTrackId(contact: any, index: number): string | number {
    return contact?.id || contact?.member_id || contact?.email || `${this.getNormalizedContactName(contact)}-${index}`;
  }

  isPrimaryContact(contact: any): boolean {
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

    const primary = this.orgBranch?.primary_contact;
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

    const contactPhone = this.normalizePhone(contact?.phone || contact?.mobile_number);
    const primaryPhone = this.normalizePhone((primary as any)?.phone || (primary as any)?.mobile_number);
    if (contactPhone && primaryPhone && contactPhone === primaryPhone) {
      return true;
    }

    const contactName = this.getNormalizedContactName(contact);
    const primaryName = this.getNormalizedContactName(primary);
    return !!contactName && contactName === primaryName;
  }

  private getNormalizedContactName(contact: any): string {
    if (!contact) {
      return '';
    }

    const fullName = typeof contact?.name === 'function'
      ? contact.name()
      : contact?.name || contact?.full_name || [contact?.first_name, contact?.last_name].filter(Boolean).join(' ');

    return String(fullName || '').trim().toLowerCase();
  }

  private normalizePhone(phone: string): string {
    return String(phone || '').replace(/\D+/g, '');
  }

  onEdit() {
    this.edit.emit(this.orgBranch);
  }

  onDelete() {
    this.delete.emit(this.orgBranch);
  }
}
