import { Component, OnInit, OnDestroy, viewChild } from '@angular/core';
import { OrganisationMemberCategoryService } from '../../../shared/services/api/organisation-member-category.service';
import { EventsService } from '../../../shared/services/events.service';
import { Subscription } from 'rxjs';
import { OrganisationMemberCategory } from '../../../shared/model/api/organisation-member-category';
import { UntypedFormGroup, UntypedFormControl, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { PageEvent, PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import Swal from 'sweetalert2';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { TranslateService, TranslateModule } from '@ngx-translate/core';
import { AdminHasPermissionDirective } from '../../../shared/directives/admin-has-permission.directive';
import { MemberCategorySettingService } from '../../../shared/services/api/member-category-setting.service';
import { MemberCategorySetting } from '../../../shared/model/api/member-category-setting';

import { UiSwitchModule } from 'ngx-ui-switch';

@Component({
    selector: 'app-categories',
    templateUrl: './categories.component.html',
    styleUrls: ['./categories.component.scss'],
    animations: [
        trigger('showFormGroup', [
            state('open', style({
                display: 'flex',
                opacity: 1,
            })),
            state('closed', style({
                opacity: 0,
                display: 'none'
            })),
            transition('* => closed', [
                animate('0.5s')
            ]),
            transition('* => open', [
                animate('0.5s')
            ]),
        ]),
    ],
    imports: [AdminHasPermissionDirective, PaginationComponent, FormsModule, ReactiveFormsModule, UiSwitchModule, TranslateModule]
})
export class CategoriesComponent implements OnInit, OnDestroy {

  readonly searchModal = viewChild<any>('searchModal');
  readonly editorModal = viewChild<any>('editorModal');

  public subscriptions: Subscription[] = [];
  public categories: OrganisationMemberCategory[] | null = [];
  public searchForm!: UntypedFormGroup;
  public editorForm!: UntypedFormGroup;
  public categorySettings: any[] = [];
  public settingTypes: MemberCategorySetting[] = [];

  constructor(
    public categoryService: OrganisationMemberCategoryService,
    public memberCategorySettingService: MemberCategorySettingService,
    public events: EventsService,
    public modalService: NgbModal,
    public translate: TranslateService
  ) { }

  ngOnInit() {
    this.setupEditorForm();
    this.setupSearchForm();
    this.setupEvents();
    this.fetchSettingTypes();
    // this.showSearchModal();
    this.findCategories();
  }

  ngOnDestroy() {
    this.subscriptions.forEach(sub => sub.unsubscribe());
    this.removeEvents();
  }

  findCategories(options = {}, page = 1, limit = 15) {
    this.categories = null;

    const sub = this.categoryService.findCategories(options, page, limit).subscribe(categories => {
      this.categories = categories;
    });

    this.subscriptions.push(sub);
  }

  fetchSettingTypes(onLoaded?: () => void) {
    const sub = this.memberCategorySettingService.getAll({ sort: 'position:asc', active: 1 }).subscribe((types: MemberCategorySetting[]) => {
      this.settingTypes = types;
      if (onLoaded) {
        onLoaded();
      }
    });

    this.subscriptions.push(sub);
  }

  /**
   * Sets up the search form group and validations
   */
  setupSearchForm() {
    this.searchForm = new UntypedFormGroup({
      name_like: new UntypedFormControl(''),
    });
  }

  /**
   * Shows the search modal
   */
  showSearchModal() {
    this.modalService.open(this.searchModal(), {});
  }

  /**
   * Handles the searching functionality
   *
   * @param e Event
   */
  onSearch(e: Event) {
    e.preventDefault();

    const data = this.searchForm.value;

    this.findCategories(data);
    this.modalService.dismissAll();
  }

  /**
   * Handles the pagination events
   *
   * @param event PageEvent
   */
  onPaginate(event: PageEvent) {
    this.findCategories(this.searchForm.value, event.page, event.limit);
  }

  /**
   *
   */
  setupEditorForm() {
    this.categorySettings = [];

    this.editorForm = new UntypedFormGroup({
      id: new UntypedFormControl(),
      name: new UntypedFormControl('', [Validators.required]),
      description: new UntypedFormControl('', []),
      default: new UntypedFormControl(''),
      auto_gen_ids: new UntypedFormControl(),
      id_prefix: new UntypedFormControl(),
      id_next_increment: new UntypedFormControl(1, [Validators.pattern('[0-9]*')]),
      id_suffix: new UntypedFormControl('')
    });
  }

  setupSettingControls(category: OrganisationMemberCategory | null = null) {
    const categorySettings = ((category as any)?.settings || []) as any[];
    const settingsByTypeId = categorySettings.reduce((results: any, setting: any) => {
      if (setting?.member_category_setting_id) {
        results[setting.member_category_setting_id] = setting;
      }

      return results;
    }, {});

    this.categorySettings = this.settingTypes.map((settingType: MemberCategorySetting) => {
      const existingSetting = settingsByTypeId[settingType.id] || {};

      return {
        ...existingSetting,
        member_category_setting_id: settingType.id,
        setting_type: settingType,
      };
    });

    this.categorySettings.forEach(setting => {
      const controlName = this.getSettingControlName(setting);
      const value = this.getSettingControlValue(setting);
      this.editorForm.addControl(controlName, new UntypedFormControl(value));
    });
  }

  getSettingControlName(setting: any) {
    return `setting_${setting?.member_category_setting_id}`;
  }

  isFlagSetting(setting: any) {
    return setting?.setting_type?.type === 'flag';
  }

  getSettingLabel(setting: any) {
    return setting?.setting_type?.description || setting?.setting_type?.name || '';
  }

  getSettingHint(setting: any) {
    return setting?.setting_type?.name || '';
  }

  getSettingControlValue(setting: any) {
    const value = setting?.value ?? setting?.setting_type?.default;

    if (this.isFlagSetting(setting)) {
      return value === true || value === 1 || value === '1' || value === 'true';
    }

    return value || '';
  }

  buildSettingsPayload(data: any) {
    return this.categorySettings.map(setting => {
      const controlName = this.getSettingControlName(setting);
      const value = data[controlName];

      return {
        id: setting?.id,
        organisation_member_category_id: data?.id,
        member_category_setting_id: setting.member_category_setting_id,
        value: this.isFlagSetting(setting) ? (value ? '1' : '0') : (value ?? '')
      };
    });
  }

  get autoGeneratingIDs() {
    return this.editorForm.controls.auto_gen_ids.value === true ? 'open' : 'closed';
  }

  get exampleID() {
    const data = this.editorForm.value;
    return `${data.id_prefix || ''}${data.id_next_increment || 1}${data.id_suffix || ''}`;
  }

  /**
   *
   */
  showEditorModal(category: OrganisationMemberCategory | null = null) {
    if (!this.settingTypes.length) {
      return this.fetchSettingTypes(() => this.showEditorModal(category));
    }

    this.setupEditorForm();
    this.setupSettingControls(category);

    if (category) {
      this.editorForm.patchValue(category);
    }

    this.modalService.open(this.editorModal(), { size: 'lg' });
  }

  /**
   *
   */
  onSubmit(e: Event) {
    e.preventDefault();

    if (!this.editorForm.valid) {
      return;
    }

    const data = this.editorForm.value;
    const category = new OrganisationMemberCategory({
      id: data.id,
      name: data.name,
      description: data.description,
      default: data.default,
      auto_gen_ids: data.auto_gen_ids,
      id_prefix: data.id_prefix,
      id_next_increment: data.id_next_increment,
      id_suffix: data.id_suffix,
      settings: this.buildSettingsPayload(data)
    });

    this.resetFlags(category);

    if (category.id) {
      return this.categoryService.update(category);
    }

    return this.categoryService.create(category);
  }

  resetFlags(category: OrganisationMemberCategory) {
    if ((category.default as any) == 1 && this.categories) {
      this.categories.forEach(cat => {
        if (cat.id !== category.id) {
          cat.default = 0;
        }
      });
    }
  }

  /**
   * Setup listeners for model changes
   */
  setupEvents() {
    this.events.on('OrganisationMemberCategory:created', () => this.modalService.dismissAll());
    this.events.on('OrganisationMemberCategory:updated', () => this.modalService.dismissAll());
    this.events.on('OrganisationMemberCategory:deleted', () => Swal.close());
  }

  /**
   * Removes event listeners
   */
  removeEvents() {
    this.events.off('OrganisationMemberCategory:created');
    this.events.off('OrganisationMemberCategory:updated');
    this.events.off('OrganisationMemberCategory:deleted');
  }

  /**
   * Batch delete a select list of member records
   */
  deleteCategory(category: OrganisationMemberCategory) {
    Swal.fire({
      title: this.translate.instant('Confirm Deletion'),
      text: this.translate.instant(`This action will delete record from the database. This action currently cannot be reverted`, { name: category.name }),
      icon: 'warning',
      showCancelButton: true,
    }).then((action) => {
      if (action.value) {
        Swal.fire(
          this.translate.instant('Deleting Category'),
          this.translate.instant('Please wait') +  ' ...',
          'error'
        );
        Swal.showLoading();
        this.categoryService.remove(category);
      }
    });
  }
}
