import { AfterViewInit, Component, OnDestroy, OnInit, viewChild } from '@angular/core';
import { AsyncPipe, DatePipe, TitleCasePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule, ReactiveFormsModule, UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { NgSelectModule } from '@ng-select/ng-select';
import { TranslateModule } from '@ngx-translate/core';
import { Observable, Subject, catchError, concat, debounceTime, distinctUntilChanged, map, of, switchMap } from 'rxjs';
import { PageEvent, PaginationComponent } from '../../../../shared/components/pagination/pagination.component';
import { UserActivity } from '../../../../shared/model/api/user-activity';
import { AdminActivityLogService } from '../../../../shared/services/api/admin-activity-log.service';
import { AdminMemberAccountService } from '../../../../shared/services/api/admin-member-account.service';
import { AdminOrganisationService } from '../../../../shared/services/api/admin-organisation.service';
import { StorageService } from '../../../../shared/services/storage.service';

interface SelectItem { id: number | string; name: string; }

const PLATFORM: SelectItem = { id: 'platform', name: 'Platform (no organisation)' };

@Component({
  selector: 'app-admin-activities',
  standalone: true,
  imports: [AsyncPipe, DatePipe, TitleCasePipe, RouterLink, FormsModule, ReactiveFormsModule, NgSelectModule, TranslateModule, PaginationComponent],
  templateUrl: './admin-activities.component.html'
})
export class AdminActivitiesComponent implements OnInit, AfterViewInit, OnDestroy {
  readonly searchModal = viewChild<any>('searchModal');

  public activities: UserActivity[] | null = null;
  public searchForm: UntypedFormGroup;
  public logGroups: { log_name: string; log_display_name: string }[] = [];
  public failed = false;

  public causerInput$ = new Subject<string>();
  public organisationInput$ = new Subject<string>();
  public causers$: Observable<SelectItem[]>;
  public organisations$: Observable<SelectItem[]>;

  private readonly cacheDataKey = 'admin_activities';
  private readonly cachePagingKey = 'admin_activities_paging';
  private readonly cacheOptionsKey = 'admin_activities_options';
  private linked = false;

  constructor(
    public adminActivityLogService: AdminActivityLogService,
    public adminMemberAccountService: AdminMemberAccountService,
    public adminOrganisationService: AdminOrganisationService,
    public modalService: NgbModal,
    public storage: StorageService,
    public route: ActivatedRoute
  ) {
    this.searchForm = new UntypedFormGroup({
      organisation: new UntypedFormControl(null),
      causer: new UntypedFormControl(null),
      log_name: new UntypedFormControl(''),
      created_at_gte: new UntypedFormControl(),
      created_at_lte: new UntypedFormControl()
    });

    this.causers$ = concat(of([]), this.causerInput$.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(term => this.adminMemberAccountService.getAll({ term, limit: 20 }).pipe(
        map(accounts => accounts.map(a => ({ id: a.id, name: a.member?.name() || a.username }))),
        catchError(() => of([]))
      ))
    ));

    this.organisations$ = concat(of([PLATFORM]), this.organisationInput$.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(term => this.adminOrganisationService.getAll({ term, limit: 20 }).pipe(
        map(orgs => [PLATFORM, ...orgs.map(o => ({ id: o.id, name: o.name }))]),
        catchError(() => of([PLATFORM]))
      ))
    ));
  }

  ngOnInit(): void {
    this.adminActivityLogService.getLogGroups().subscribe((groups: any) => {
      this.logGroups = groups.map((g: any) => ({ ...g, log_display_name: g.log_name.replace(/_/g, ' ') }));
    });

    // Links from the organisation / member pages run the search straight away.
    const q = this.route.snapshot.queryParamMap;
    const organisationId = q.get('organisation_id');
    const causerId = q.get('causer_id');

    if (organisationId || causerId) {
      this.linked = true;
      this.applyLinkedFilters(organisationId, causerId);
      this.find();
    }
  }

  ngAfterViewInit(): void {
    if (this.linked) {
      return;
    }

    if (this.storage.isValid(this.cacheDataKey)) {
      this.loadFromCache();
    } else {
      this.find();
    }
  }

  ngOnDestroy(): void { /* nothing to unregister: the admin view is not org-scoped */ }

  private applyLinkedFilters(organisationId: string | null, causerId: string | null) {
    if (organisationId) {
      this.searchForm.patchValue({ organisation: { id: Number(organisationId), name: `#${organisationId}` } });
      this.adminOrganisationService.getById(organisationId).subscribe(org => {
        this.searchForm.patchValue({ organisation: { id: org.id, name: org.name } });
      });
    }

    if (causerId) {
      this.searchForm.patchValue({ causer: { id: Number(causerId), name: `#${causerId}` } });
      this.adminMemberAccountService.getById(causerId).subscribe(account => {
        this.searchForm.patchValue({ causer: { id: account.id, name: account.member?.name() || account.username } });
      });
    }
  }

  /** Maps the form onto request params. The form value itself is kept as-is so cached options restore correctly. */
  private params() {
    const v = this.searchForm.value;
    const params: any = {
      log_name: v.log_name,
      created_at_gte: v.created_at_gte,
      created_at_lte: v.created_at_lte,
      causer_id: v.causer?.id
    };

    if (v.organisation?.id === PLATFORM.id) {
      params.organisation_id_isNull = 1;
    } else if (v.organisation) {
      params.organisation_id = v.organisation.id;
    }

    return params;
  }

  find(page = 1, limit = 15) {
    this.activities = null;
    this.failed = false;

    this.adminActivityLogService.findActivities(this.params(), page, limit).subscribe({
      next: activities => {
        this.activities = activities;
        this.storeCache();
      },
      error: () => {
        this.activities = [];
        this.failed = true;
      }
    });
  }

  storeCache() {
    const duration = 5;
    const unit = 'minutes';
    this.storage.set(this.cacheDataKey, this.activities, duration, unit);
    this.storage.set(this.cacheOptionsKey, this.searchForm.value, duration, unit);
    this.storage.set(this.cachePagingKey, this.adminActivityLogService.pagingMeta, duration, unit);
  }

  loadFromCache() {
    this.activities = this.storage.get(this.cacheDataKey).map((data: any) => new UserActivity(data));
    this.searchForm.patchValue(this.storage.get(this.cacheOptionsKey));
    setTimeout(() => this.adminActivityLogService.pagination.next(this.storage.get(this.cachePagingKey)));
  }

  recordsPresent() {
    return !!this.activities && this.activities.length > 0;
  }

  showSearchModal() {
    this.modalService.open(this.searchModal(), {});
  }

  onSearch(e: Event) {
    e.preventDefault();
    this.find();
    this.modalService.dismissAll();
  }

  onPaginate(event: PageEvent) {
    this.find(event.page, event.limit);
  }

  // Cached selections come back as plain objects, so match them to the live items by id.
  compareById = (a: SelectItem, b: SelectItem) => a?.id === b?.id;

  logLabel(name: string): string {
    return (name || '').replace(/_/g, ' ');
  }
}
