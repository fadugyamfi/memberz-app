import { Component, OnInit, computed, signal } from '@angular/core';
import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { FinanceTrendComponent } from '../../../shared/components/charts/finance-trend/finance-trend.component';
import { FinanceTotalsByCategoryComponent } from '../../../shared/components/charts/finance-totals-by-category/finance-totals-by-category.component';
import { FinanceWeeklyBreakdownComponent } from '../../../shared/components/charts/finance-weekly-breakdown/finance-weekly-breakdown.component';
import { FinanceCategoryBreakdownComponent } from '../../../shared/components/charts/finance-category-breakdown/finance-category-breakdown.component';
import { FinanceExpenseTrendComponent } from '../../../shared/components/charts/finance-expense-trend/finance-expense-trend.component';
import { FinanceExpenseCategoryBreakdownComponent } from '../../../shared/components/charts/finance-expense-category-breakdown/finance-expense-category-breakdown.component';
import { FinanceIncomeVsExpenditureComponent } from '../../../shared/components/charts/finance-income-vs-expenditure/finance-income-vs-expenditure.component';
import { FinanceAccountBalancesComponent } from '../../../shared/components/charts/finance-account-balances/finance-account-balances.component';
import { NoDataAvailableComponent } from '../../../shared/components/forms/no-data-available/no-data-available.component';
import { AdminHasPermissionDirective } from '../../../shared/directives/admin-has-permission.directive';
import { ContributionService } from '../../../shared/services/api/contribution.service';
import { EventsService } from '../../../shared/services/events.service';
import { OrganisationService } from '../../../shared/services/api/organisation.service';
import { StorageService } from '../../../shared/services/storage.service';
import { FINANCE_WIDGETS, FinanceWidgetPref, mergeWidgetPrefs } from './dashboard-widgets';

@Component({
    selector: 'app-dashboard',
    templateUrl: './dashboard.component.html',
    styleUrls: ['./dashboard.component.scss'],
    imports: [
      DragDropModule, TranslateModule, NoDataAvailableComponent, AdminHasPermissionDirective,
      FinanceTrendComponent, FinanceTotalsByCategoryComponent, FinanceWeeklyBreakdownComponent, FinanceCategoryBreakdownComponent,
      FinanceExpenseTrendComponent, FinanceExpenseCategoryBreakdownComponent, FinanceIncomeVsExpenditureComponent, FinanceAccountBalancesComponent,
    ]
})
export class DashboardComponent implements OnInit {

  public prefs = signal<FinanceWidgetPref[]>(mergeWidgetPrefs(null));
  public rebuilding = signal(false);
  public reloading = signal(false); // briefly true to re-create the widgets so they refetch
  public visibleWidgets = computed(() => this.prefs().filter(p => p.visible));
  public titles: Record<string, string> = Object.fromEntries(FINANCE_WIDGETS.map(w => [w.id, w.title]));

  constructor(
    private storage: StorageService,
    private organisationService: OrganisationService,
    private modalService: NgbModal,
    private contributionService: ContributionService,
    private events: EventsService
  ) { }

  ngOnInit(): void {
    const key = this.storageKey();
    const saved = this.storage.isValid(key) ? this.storage.get(key) : null;
    this.prefs.set(mergeWidgetPrefs(saved));
    this.storage.untrack(key);
  }

  private storageKey() {
    const org = this.organisationService.getActiveOrganisation();
    return org ? `finance_dashboard_widgets_${org.id}` : 'finance_dashboard_widgets';
  }

  private save() {
    const key = this.storageKey();
    this.storage.set(key, this.prefs(), 365, 'days');
    this.storage.untrack(key); // survive clearAll() on logout / org switch
  }

  toggle(id: string) {
    this.prefs.update(list => list.map(p => p.id === id ? { ...p, visible: !p.visible } : p));
    this.save();
  }

  move(index: number, delta: number) {
    const target = index + delta;
    const list = [...this.prefs()];
    if (target < 0 || target >= list.length) { return; }
    moveItemInArray(list, index, target);
    this.prefs.set(list);
    this.save();
  }

  dropped(event: CdkDragDrop<FinanceWidgetPref[]>) {
    const list = [...this.prefs()];
    moveItemInArray(list, event.previousIndex, event.currentIndex);
    this.prefs.set(list);
    this.save();
  }

  reset() {
    this.storage.remove(this.storageKey());
    this.prefs.set(mergeWidgetPrefs(null));
  }

  openCustomise(tpl: any) {
    this.modalService.open(tpl, { size: 'md', scrollable: true });
  }

  rebuildSummaries() {
    this.rebuilding.set(true);

    this.contributionService.rebuildSummaries().subscribe({
      next: () => {
        this.rebuilding.set(false);
        this.events.trigger('toast', { title: 'Summaries Rebuilt', msg: 'Income summaries were recalculated.', type: 'success' });
        this.reloading.set(true);
        setTimeout(() => this.reloading.set(false));
      },
      error: (err: any) => {
        this.rebuilding.set(false);
        this.events.trigger('toast', { title: 'Rebuild Failed', msg: err?.error?.message ?? 'Could not rebuild summaries', type: 'error' });
      }
    });
  }
}
