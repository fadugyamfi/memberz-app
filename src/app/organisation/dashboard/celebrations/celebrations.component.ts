import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { AvatarModule } from 'ngx-avatars';
import moment from 'moment';
import { catchError, map, of } from 'rxjs';
import { OrganisationMember } from '../../../shared/model/api/organisation-member';
import { OrganisationMemberAnniversary } from '../../../shared/model/api/organisation-member-anniversary';
import { OrganisationMemberService } from '../../../shared/services/api/organisation-member.service';
import { OrganisationMemberAnniversaryService } from '../../../shared/services/api/organisation-member-anniversary.service';
import { ConfigureAutomatedMessagesComponent } from '../../../shared/components/birthday/configure-automated-messages/configure-automated-messages.component';
import { FeatherIconsComponent } from '../../../shared/components/feather-icons/feather-icons.component';
import { ViewProfileDirective } from '../../../shared/directives/view-profile.directive';

interface Celebrant { id: number; name: string; photo?: string; what: string; icon: string; membership: OrganisationMember | null; }

@Component({
  selector: 'app-dashboard-celebrations',
  imports: [RouterLink, TranslateModule, AvatarModule, FeatherIconsComponent, ViewProfileDirective, ConfigureAutomatedMessagesComponent],
  template: `
<div class="card card-celebrations">
  <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 px-4 pt-4 pb-3">
    <h5 class="mb-0 text-white text-uppercase">{{ 'Celebrations Today' | translate }}</h5>
    <app-configure-automated-messages buttonClass="btn btn-sm rounded-pill btn-auto"></app-configure-automated-messages>
  </div>
  <div class="d-flex gap-2 px-4 pb-2" role="tablist">
    <button type="button" role="tab" class="celebrations-tab" [class.active]="tab() === 'birthdays'"
            [attr.aria-selected]="tab() === 'birthdays'" (click)="tab.set('birthdays')">{{ 'Birthdays' | translate }} · {{ birthdays().length }}</button>
    <button type="button" role="tab" class="celebrations-tab" [class.active]="tab() === 'anniversaries'"
            [attr.aria-selected]="tab() === 'anniversaries'" (click)="tab.set('anniversaries')">{{ 'Anniversaries' | translate }} · {{ anniversaries().length }}</button>
  </div>
  <ul class="list-unstyled flex-grow-1 mb-0 px-4 py-1">
    @for (p of current(); track p.id) {
      <li class="celebrations-item d-flex align-items-center gap-3 py-3">
        <span class="celebrations-photo"><ngx-avatars [name]="p.name" [src]="p.photo" size="46" initialsSize="2"></ngx-avatars></span>
        <div class="flex-grow-1" style="min-width: 0">
          @if (p.membership) {
            <a href="javascript:void(0)" class="fw-semibold d-block text-truncate" viewProfile [membership]="p.membership">{{ p.name }}</a>
          } @else {
            <span class="fw-semibold d-block text-truncate">{{ p.name }}</span>
          }
          <span class="small" style="opacity: .9">{{ p.what }}</span>
        </div>
        <app-feather-icons [icon]="p.icon"></app-feather-icons>
      </li>
    } @empty {
      <li class="text-center py-4">{{ (tab() === 'birthdays' ? 'No birthdays today' : 'No anniversaries today') | translate }}</li>
    }
  </ul>
  @if (tab() === 'birthdays') {
    <div class="px-4 pt-3 pb-4">
      <a class="fw-semibold" [routerLink]="['/organisation/events/birthday']">{{ 'See all upcoming' | translate }} →</a>
    </div>
  }
</div>`
})
export class CelebrationsComponent {
  public tab = signal<'birthdays' | 'anniversaries'>('birthdays');
  public birthdays = signal<Celebrant[]>([]);
  public anniversaries = signal<Celebrant[]>([]);
  public current = computed(() => this.tab() === 'birthdays' ? this.birthdays() : this.anniversaries());

  constructor(membershipService: OrganisationMemberService, anniversaryService: OrganisationMemberAnniversaryService) {
    const month = moment().utc().month() + 1;
    const day = moment().utc().date();
    const year = moment().utc().year();

    membershipService.birthdays({ month, day }).pipe(
      map((r: any) => r.data.map((d: any) => new OrganisationMember(d))),
      catchError(() => of([]))
    ).subscribe((list: OrganisationMember[]) => this.birthdays.set(list.map(m => ({
      id: m.id, name: m.name(), photo: m.member?.profile_photo?.thumb_url, icon: 'gift', membership: m,
      what: `Turns ${m.member?.age} today · ${m.organisation_member_category?.name ?? ''}`
    }))));

    anniversaryService.upcoming({ month, day, limit: 20 }).pipe(
      map((r: any) => r.data.map((d: any) => new OrganisationMemberAnniversary(d))),
      catchError(() => of([]))
    ).subscribe((list: OrganisationMemberAnniversary[]) => this.anniversaries.set(list.map(a => {
      const years = year - Number((a as any).anniversary_year);
      const type = a.organisation_anniversary?.name || 'Anniversary';
      const m = a.organisation_member;
      return {
        id: a.id, name: m?.name() ?? '', photo: m?.member?.profile_photo?.thumb_url, icon: 'heart', membership: m,
        what: years > 0 ? `${years} years · ${type}` : type
      };
    })));
  }
}
