import { Component, EventEmitter, Input, Output, viewChild } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { ExpenseRequest } from '../../../../../shared/model/api/expense-request';

@Component({
  selector: 'app-request-review-modal',
  templateUrl: './request-review-modal.component.html',
  styleUrls: ['./request-review-modal.component.scss'],
  standalone: false
})
export class RequestReviewModalComponent {
  readonly reviewModalTpl = viewChild<any>('reviewModalTpl');

  @Input() readOnly = false;

  @Output() approve = new EventEmitter<{ request: ExpenseRequest; notes: string }>();
  @Output() reject = new EventEmitter<{ request: ExpenseRequest; notes: string }>();

  public request: ExpenseRequest | null = null;
  public form = new UntypedFormGroup({
    notes: new UntypedFormControl('')
  });

  private modalRef?: NgbModalRef;

  constructor(private modalService: NgbModal) {}

  open(request: ExpenseRequest): void {
    this.request = request;
    this.form.reset({ notes: '' });
    this.modalRef = this.modalService.open(this.reviewModalTpl(), {
      size: 'lg',
      backdrop: 'static'
    });
  }

  close(): void {
    this.modalRef?.close();
  }

  onApprove(): void {
    if (!this.request) {
      return;
    }

    this.approve.emit({
      request: this.request,
      notes: (this.form.value.notes || '').trim()
    });
    this.close();
  }

  onReject(): void {
    if (!this.request) {
      return;
    }

    this.reject.emit({
      request: this.request,
      notes: (this.form.value.notes || '').trim()
    });
    this.close();
  }

  get lineItems(): any[] {
    const items = (this.request as any)?.items;
    return Array.isArray(items) ? items : [];
  }

  get totalAmount(): number {
    if (this.lineItems.length > 0) {
      return this.lineItems.reduce((sum, item) => sum + (Number(item.total) || 0), 0);
    }

    return Number((this.request as any)?.amount) || 0;
  }
}
