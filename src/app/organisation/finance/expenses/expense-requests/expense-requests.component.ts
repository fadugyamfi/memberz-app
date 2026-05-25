import { Component, OnDestroy, OnInit, viewChild } from '@angular/core';
import { Subscription } from 'rxjs';
import Swal from 'sweetalert2';
import { ExpenseRequest } from '../../../../shared/model/api/expense-request';
import { Expense } from '../../../../shared/model/api/expense';
import { CurrencyService } from '../../../../shared/services/api/currency.service';
import { AuthService } from '../../../../shared/services/api/auth.service';
import { ExpenseAccountService } from '../../../../shared/services/api/expense-account.service';
import { ExpenseRequestService } from '../../../../shared/services/api/expense-request.service';
import { ExpenseService } from '../../../../shared/services/api/expense.service';
import { ExpenseTypeService } from '../../../../shared/services/api/expense-type.service';
import { OrganisationService } from '../../../../shared/services/api/organisation.service';
import { ExpenditureExpenseModalComponent } from '../expenditure/expenditure-expense-modal/expenditure-expense-modal.component';
import { RequestEditorModalComponent } from './request-editor-modal/request-editor-modal.component';
import { RequestReviewModalComponent } from './request-review-modal/request-review-modal.component';
import { PageEvent } from '../../../../shared/components/pagination/pagination.component';
import { EventsService } from '../../../../shared/services/events.service';

type RequestStatus = 'pending' | 'approved' | 'posted' | 'rejected';
type StatusFilter = RequestStatus | 'all';

interface RequestEditorSavePayload {
  request: {
    id?: number;
    voucher_no: string;
    request_dt: string;
    currency_id: number;
    amount: number;
    requested_by: string;
    requested_by_id?: number;
  };
  items: Array<{
    id?: number;
    description: string;
    quantity: number;
    unit_price: number;
    total: number;
  }>;
}

@Component({
    selector: 'app-expense-requests',
    templateUrl: './expense-requests.component.html',
    styleUrls: ['./expense-requests.component.scss'],
    standalone: false
})
export class ExpenseRequestsComponent implements OnInit, OnDestroy {

  readonly reviewModal = viewChild(RequestReviewModalComponent);
  readonly editorModal = viewChild(RequestEditorModalComponent);
  readonly publishModal = viewChild(ExpenditureExpenseModalComponent);

  public requests: ExpenseRequest[] = [];
  public selectedStatus: StatusFilter = 'all';

  public saving = false;
  public publishing = false;

  public currentPage = 1;
  public pageLimit = 30;

  private subscriptions: Subscription[] = [];
  private publishedRequestIds = new Set<number>();
  private publishTargetRequest: ExpenseRequest | null = null;
  private requestActionContext: 'save' | 'approve' | 'reject' | null = null;

  constructor(
    public expenseRequestService: ExpenseRequestService,
    public expenseTypeService: ExpenseTypeService,
    public expenseAccountService: ExpenseAccountService,
    public currencyService: CurrencyService,
    public expenseService: ExpenseService,
    public organisationService: OrganisationService,
    public authService: AuthService,
    public events: EventsService
  ) { }

  ngOnInit(): void {
    this.fetchFilterData();
    this.fetchRequests();
    this.setupEvents();
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  fetchFilterData(): void {
    const currencySub = this.currencyService.getAll({ sort: 'currency_code:asc' }).subscribe();
    const expenseTypeSub = this.expenseTypeService.getAll({ sort: 'name:asc' }).subscribe();
    const accountSub = this.expenseAccountService.getAll({ sort: 'name:asc', contain: ['bank', 'currency'].join() }).subscribe();

    this.subscriptions.push(currencySub, expenseTypeSub, accountSub);
  }

  fetchRequests(page = 1, limit = 30): void {
    this.currentPage = page;
    this.pageLimit = limit;

    const sub = this.expenseRequestService.getAll({
      page,
      limit,
      sort: 'id:desc',
      contain: ['currency', 'items', 'expense'].join()
    }).subscribe(requests => {
      this.requests = requests;
    });

    this.subscriptions.push(sub);
  }

  setupEvents(): void {
    // Listen to request changes and refresh list
    this.events.on('ExpenseRequest:created', () => {
      this.fetchRequests(this.currentPage, this.pageLimit);
      this.saving = false;

      if (this.requestActionContext === 'save') {
        Swal.fire('Saved', 'Expense request has been saved successfully.', 'success');
      }

      this.requestActionContext = null;
      // hide modals if any is open
      this.editorModal()?.close();
    });
    
    this.events.on('ExpenseRequest:updated', () => {
      this.fetchRequests(this.currentPage, this.pageLimit);
      this.saving = false;

      if (this.requestActionContext === 'save') {
        Swal.fire('Saved', 'Expense request has been saved successfully.', 'success');
      }

      if (this.requestActionContext === 'approve') {
        Swal.fire('Approved', 'Expense request has been approved.', 'success');
      }

      if (this.requestActionContext === 'reject') {
        Swal.fire('Rejected', 'Expense request has been sent back for correction.', 'info');
      }

      this.requestActionContext = null;
      // hide modals if any is open
      this.editorModal()?.close();
      this.publishModal()?.close();
    });

    this.events.on('ExpenseRequest:deleted', () => {
      this.fetchRequests(this.currentPage, this.pageLimit);
    });

    this.events.on('ExpenseRequest:create:error', () => {
      this.saving = false;
      this.requestActionContext = null;
      Swal.fire('Save Failed', 'Unable to save expense request right now. Please try again.', 'error');
    });

    this.events.on('ExpenseRequest:update:error', () => {
      this.saving = false;

      if (this.requestActionContext === 'save') {
        Swal.fire('Save Failed', 'Unable to save expense request right now. Please try again.', 'error');
      }

      if (this.requestActionContext === 'approve' || this.requestActionContext === 'reject') {
        Swal.fire('Update Failed', 'Unable to update request approval status right now.', 'error');
      }

      this.requestActionContext = null;
    });

    this.events.on('Expense:created', () => {
      if (!this.publishTargetRequest) {
        return;
      }

      this.publishedRequestIds.add(Number(this.publishTargetRequest.id));
      this.publishing = false;
      this.publishTargetRequest = null;
      this.fetchRequests(this.currentPage, this.pageLimit);

      Swal.fire('Posted', 'Expense request has been posted and an expenditure record has been created.', 'success');
    });

    this.events.on('Expense:create:error', () => {
      this.publishing = false;
      this.publishTargetRequest = null;
      Swal.fire('Publish Failed', 'Unable to publish this request. Please try again.', 'error');
    });
  }

  onPaginate(event: PageEvent): void {
    this.fetchRequests(event.page, event.limit);
  }

  setStatusFilter(filter: StatusFilter): void {
    this.selectedStatus = filter;
  }

  get filteredRequests(): ExpenseRequest[] {
    if (this.selectedStatus === 'all') {
      return this.requests;
    }

    return this.requests.filter(request => this.getRequestStatus(request) === this.selectedStatus);
  }

  countByStatus(status: RequestStatus): number {
    return this.requests.filter(request => this.getRequestStatus(request) === status).length;
  }

  getRequestStatus(request: ExpenseRequest): RequestStatus {
    if (this.hasPublishedExpense(request)) {
      return 'posted';
    }

    if ((request as any)?.approved_at || (request as any)?.approved_by_id) {
      return 'approved';
    }

    if ((request as any)?.rejected_at || (request as any)?.rejected_by_id) {
      return 'rejected';
    }

    return 'pending';
  }

  showCreateModal(): void {
    this.editorModal()?.open(null);
  }

  showEditModal(request: ExpenseRequest): void {
    this.editorModal()?.open(request);
  }

  showReviewModal(request: ExpenseRequest): void {
    this.reviewModal()?.open(request);
  }

  showPublishModal(request: ExpenseRequest): void {
    this.publishTargetRequest = request;

    this.publishModal()?.open(null, {
      expense_request_id: request.id,
      description: `Expense request ${request.voucher_no || '#' + request.id}`,
      amount: Number((request as any)?.amount) || this.getRequestTotal(request),
      currency_id: (request as any)?.currency_id,
      transaction_type: 'Debit',
      transaction_dt: new Date().toISOString().substring(0, 10)
    });
  }

  onRequestSave(payload: RequestEditorSavePayload): void {
    const organisationId = this.organisationService.getActiveOrganisation()?.id;

    if (!organisationId) {
      return;
    }

    this.saving = true;

    const existingRequest = payload.request.id
      ? this.requests.find(request => Number(request.id) === Number(payload.request.id))
      : null;

    const body: any = {
      organisation_id: organisationId,
      voucher_no: payload.request.voucher_no,
      request_dt: payload.request.request_dt,
      currency_id: payload.request.currency_id,
      amount: payload.request.amount,
      items: payload.items.map(item => ({
        id: item.id,
        description: item.description,
        quantity: Number(item.quantity) || 0,
        unit_price: Number(item.unit_price) || 0,
        total: Number(item.total) || 0,
        currency_id: Number(payload.request.currency_id) || null
      })),
      approved_by_id: (existingRequest as any)?.approved_by_id || null,
      approved_at: (existingRequest as any)?.approved_at || null,
      requested_by: payload.request.requested_by || (existingRequest as any)?.requested_by || null,
      requested_by_id: (existingRequest as any)?.requested_by_id || null
    };

    if (payload.request.id) {
      body.id = payload.request.id;
    } else {
      body.approved_at = null;
      body.approved_by_id = null;
    }

    this.requestActionContext = 'save';
    const model = new ExpenseRequest(body);

    if (payload.request.id) {
      this.expenseRequestService.update(model);
      return;
    }

    this.expenseRequestService.create(model);
  }

  onApproveReview(action: { request: ExpenseRequest; notes: string }): void {
    this.updateApproval(action.request, true, action.notes);
  }

  onRejectReview(action: { request: ExpenseRequest; notes: string }): void {
    this.updateApproval(action.request, false, action.notes);
  }

  onPublish(payload: any): void {
    const organisationId = this.organisationService.getActiveOrganisation()?.id;

    if (!organisationId || !this.publishTargetRequest) {
      return;
    }

    this.publishing = true;

    const expense = new Expense({
      organisation_id: organisationId,
      ...payload,
      expense_request_id: this.publishTargetRequest.id,
      transaction_type: 'Debit',
      description: payload.description || `Expense request ${this.publishTargetRequest.voucher_no || '#' + this.publishTargetRequest.id}`
    });

    this.expenseService.create(expense);
  }

  getRequestTotal(request: ExpenseRequest): number {
    const items = ((request as any)?.items || []) as any[];

    if (Array.isArray(items) && items.length > 0) {
      return items.reduce((sum, item) => sum + (Number(item.total) || 0), 0);
    }

    return Number((request as any)?.amount) || 0;
  }

  getRequestItemCount(request: ExpenseRequest): number {
    const items = ((request as any)?.items || []) as any[];
    return Array.isArray(items) ? items.length : 0;
  }

  private hasPublishedExpense(request: ExpenseRequest): boolean {
    const candidate: any = request;
    const requestId = Number(request.id);

    return !!(
      this.publishedRequestIds.has(requestId) ||
      (candidate.expense && Number(candidate.expense.id) > 0) 
    );
  }

  private updateApproval(request: ExpenseRequest, approved: boolean, _notes = ''): void {
    const organisationId = (request as any).organisation_id || this.organisationService.getActiveOrganisation()?.id;

    const payload: any = {
      id: request.id,
      organisation_id: organisationId,
      voucher_no: (request as any).voucher_no,
      request_dt: (request as any).request_dt,
      currency_id: (request as any).currency_id,
      amount: Number((request as any).amount) || this.getRequestTotal(request),
      approved_by: approved ? this.authService.getLoggedInUser()?.name() : null,
      approved_by_id: approved ? (request as any).approved_by_id || null : null,
      approved_at: approved ? new Date().toISOString() : null,
      rejected_at: !approved ? new Date().toISOString() : null,
      rejected_by: !approved ? this.authService.getLoggedInUser()?.name() : null,
      notes: _notes || null,
    };

    this.saving = true;
    this.requestActionContext = approved ? 'approve' : 'reject';
    this.expenseRequestService.update(new ExpenseRequest(payload));
  }

}
