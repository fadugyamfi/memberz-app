import { Component, OnInit } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule, ReactiveFormsModule, UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { NgbNavModule } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { PageEvent, PaginationComponent } from '../../../../shared/components/pagination/pagination.component';
import { OrganisationInvoice } from '../../../../shared/model/api/organisation-invoice';
import { AdminInvoiceService } from '../../../../shared/services/api/admin-invoice.service';
import { StorageService } from '../../../../shared/services/storage.service';

// Tab id -> `paid` filter ('' means no filter).
const TAB_FILTERS: { [id: number]: string } = { 1: '', 2: '0', 3: '1' };

@Component({
  selector: 'app-admin-invoices',
  standalone: true,
  imports: [DatePipe, DecimalPipe, RouterLink, FormsModule, ReactiveFormsModule, NgbNavModule, TranslateModule, PaginationComponent],
  templateUrl: './admin-invoices.component.html'
})
export class AdminInvoicesComponent implements OnInit {
  public invoices: OrganisationInvoice[] | null = null;
  public searchForm: UntypedFormGroup;
  public activeTabId = 1;
  public failed = false;

  private readonly searchKey = 'admin_invoice_search';
  private readonly pagingKey = 'admin_invoice_paging';

  constructor(
    public adminInvoiceService: AdminInvoiceService,
    public storage: StorageService
  ) {
    this.searchForm = new UntypedFormGroup({ term: new UntypedFormControl('') });
  }

  ngOnInit(): void {
    if (this.storage.isValid(this.searchKey)) {
      const cached = this.storage.get(this.searchKey);
      this.searchForm.patchValue({ term: cached.term });
      this.activeTabId = cached.tab || 1;
    }

    const paging = this.storage.isValid(this.pagingKey) ? this.storage.get(this.pagingKey) : null;
    this.find(paging?.page || 1, paging?.limit || 15);
  }

  find(page = 1, limit = 15) {
    this.invoices = null;
    this.failed = false;

    this.storage.set(this.searchKey, { term: this.searchForm.value.term, tab: this.activeTabId }, 60, 'minutes');
    this.storage.set(this.pagingKey, { page, limit }, 60, 'minutes');

    this.adminInvoiceService.getAll({
      term: this.searchForm.value.term,
      paid: TAB_FILTERS[this.activeTabId],
      page,
      limit
    }).subscribe({
      next: invoices => this.invoices = invoices,
      error: () => {
        this.invoices = [];
        this.failed = true;
      }
    });
  }

  onTab(tabId: number) {
    this.activeTabId = tabId;
    this.find(1, this.storage.get(this.pagingKey)?.limit || 15);
  }

  onSearch(e?: Event) {
    e?.preventDefault();
    this.find(1, this.storage.get(this.pagingKey)?.limit || 15);
  }

  onPaginate(event: PageEvent) {
    this.find(event.page, event.limit);
  }
}
