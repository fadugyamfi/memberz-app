import { Component, OnInit, OnDestroy, ViewChild, Input, input } from '@angular/core';
import { OrganisationMemberService } from '../../../shared/services/api/organisation-member.service';
import { ActivatedRoute, Router } from '@angular/router';
import { OrganisationMember } from '../../../shared/model/api/organisation-member';
import { Subscription, Subject } from 'rxjs';
import Swal from 'sweetalert2';
import { EventsService } from '../../../shared/services/events.service';
import { TranslateService, TranslateModule } from '@ngx-translate/core';
import { OrganisationService } from '../../services/api/organisation.service';
import { NgClass } from '@angular/common';
import { ProfileHeaderComponent } from './profile-header/profile-header.component';
import { ProfileSidebarComponent } from './profile-sidebar/profile-sidebar.component';
import { ProfileActionsComponent } from './profile-actions/profile-actions.component';
import { NgbNavModule } from '@ng-bootstrap/ng-bootstrap';
import { ProfileSummaryComponent } from './profile-summary/profile-summary.component';
import { ProfileGroupsComponent } from './profile-groups/profile-groups.component';
import { ProfileFamilyComponent } from './profile-family/profile-family.component';
import { ProfileAnniversariesComponent } from './profile-anniversaries/profile-anniversaries.component';
import { ProfileSmsMessagesComponent } from './profile-sms-messages/profile-sms-messages.component';
import { ProfileContributionsComponent } from './profile-contributions/profile-contributions.component';
import { ProfileEditorComponent } from './profile-editor/profile-editor.component';
import { OrganisationMemberCategoryService } from '../../../shared/services/api/organisation-member-category.service';
import { OrganisationMemberCategory } from '../../../shared/model/api/organisation-member-category';
import { MemberCategorySettingOption } from '../../../shared/model/api/member-category-setting';

@Component({
    selector: 'app-profile-view',
    templateUrl: './profile-view.component.html',
    styleUrls: ['./profile-view.component.scss'],
    imports: [ProfileHeaderComponent, ProfileSidebarComponent, NgClass, ProfileActionsComponent, NgbNavModule, ProfileSummaryComponent, ProfileGroupsComponent, ProfileFamilyComponent, ProfileAnniversariesComponent, ProfileSmsMessagesComponent, ProfileContributionsComponent, ProfileEditorComponent, TranslateModule]
})
export class ProfileViewComponent implements OnInit, OnDestroy {

  public readonly layout = input('default');
  public activeTabId = 1;
  public _membership!: OrganisationMember;
  public category: OrganisationMemberCategory | null = null;
  public readonly categorySettingOption = MemberCategorySettingOption;

  public subscriptions: Subscription[] = [];

  constructor(
    public membershipService: OrganisationMemberService,
    public categoryService: OrganisationMemberCategoryService,
    public organisationService: OrganisationService,
    public route: ActivatedRoute,
    public router: Router,
    public events: EventsService,
    public translate: TranslateService
  ) { }

  ngOnInit() {
    this.loadProfile();

    this.events.on('OrganisationMember:updated', () => {
      this.loadProfile()
    });
  }

  ngOnDestroy() {
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  @Input()
  set membership(value) {
    this._membership = value;

    if( !value ) {
      this.category = null;
      return;
    }

    this.membershipService.setEditing(false);
    const isMembershipWithoutProfile = this._membership && this._membership.id && !this._membership.name();
    if( isMembershipWithoutProfile ) {
      this.loadProfileById(this._membership.id);
    }

    this.activeTabId = 1;
    this.loadMembershipCategory();
  }

  get membership() {
    return this._membership;
  }

  loadProfile() {
    this.membership = this.membershipService.getSelectedModel();

    if (!this.membership) {
      const sub = this.route.params.subscribe(params => {
        const membership_id = params.id; // (+) converts string 'id' to a number
        this.loadProfileById(membership_id);
      });

      this.subscriptions.push(sub);
      return;
    }

    this.activeTabId = 1;
  }

  loadProfileById(membership_id: number | string) {
    if( !membership_id ) return;

    Swal.fire(
      this.translate.instant('Loading Membership Profile'),
      this.translate.instant('Please Wait'),
      'info'
    );
    Swal.showLoading();

    const ps = this.membershipService.getProfile(membership_id).subscribe((membership: OrganisationMember) => {
      this.activeTabId = 1;
      this.membership = membership;
      // close any open loader
      Swal.close();
    });

    this.subscriptions.push(ps);
  }

  loadProfileByMemberId(member_id: number | string) {
    if( !member_id ) return;

    Swal.fire(
      this.translate.instant('Loading Membership Profile'),
      this.translate.instant('Please Wait'),
      'info'
    );
    Swal.showLoading();

    const organisation = this.organisationService.getActiveOrganisation();

    const ps = this.membershipService.getAll({ member_id, organisation_id: organisation?.id, limit: 1 }).subscribe((memberships: OrganisationMember[]) => {
      this.activeTabId = 1;
      this.membership = memberships[0];
      // close any open loader
      Swal.close();
    });

    this.subscriptions.push(ps);
  }

  isDefaultLayout() {
    return this.layout() == 'default';
  }

  loadMembershipCategory() {
    const categoryId = this.membership?.organisation_member_category?.id || (this.membership as any)?.organisation_member_category_id;

    if (!categoryId) {
      this.category = null;
      return;
    }

    const sub = this.categoryService.getById(categoryId, {
      contain: ['settings.setting_type'].join()
    }).subscribe((category: OrganisationMemberCategory) => {
      this.category = category;
      this.ensureActiveTabVisible();
    });

    this.subscriptions.push(sub);
  }

  isCategorySettingEnabled(settingId: number) {
    if (!this.category) {
      return true;
    }

    const settings = ((this.category as any)?.settings || []) as any[];
    const setting = settings.find(item => item?.member_category_setting_id == settingId);

    if (!setting) {
      return true;
    }

    const value = setting?.value ?? setting?.setting_type?.default;
    return value === true || value === 1 || value === '1' || value === 'true';
  }

  ensureActiveTabVisible() {
    const hiddenTabs = [
      { id: 2, visible: this.isCategorySettingEnabled(MemberCategorySettingOption.GROUP_INFO) },
      { id: 3, visible: this.isCategorySettingEnabled(MemberCategorySettingOption.FAMILY_INFO) },
      { id: 6, visible: this.isCategorySettingEnabled(MemberCategorySettingOption.ANNIVERSARY_INFO) },
    ];

    if (hiddenTabs.some(tab => tab.id === this.activeTabId && !tab.visible)) {
      this.activeTabId = 1;
    }
  }

  onMembershipUpdated(membership: OrganisationMember) {
    this.membership = membership;
  }
}
