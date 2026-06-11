import { Component, EventEmitter, Input, Output, viewChild } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { ExpenseRequest } from '../../../../../shared/model/api/expense-request';

export interface RequestItemRow {
  id?: number;
  description: string;
  quantity: number | null;
  unit_price: number | null;
  total: number;
}

@Component({
  selector: 'app-request-editor-modal',
  templateUrl: './request-editor-modal.component.html',
  styleUrls: ['./request-editor-modal.component.scss'],
  standalone: false
})
export class RequestEditorModalComponent {
  readonly editorModalTpl = viewChild<any>('editorModalTpl');

  @Input() currencies: any[] = [];

  @Output() save = new EventEmitter<{ request: any; items: RequestItemRow[] }>();

  public form = new UntypedFormGroup({
    id: new UntypedFormControl(),
    voucher_no: new UntypedFormControl('', Validators.required),
    request_dt: new UntypedFormControl('', Validators.required),
    currency_id: new UntypedFormControl('', Validators.required),
    requested_by: new UntypedFormControl('', Validators.required),
  });

  public lineItems: RequestItemRow[] = [this.newItemRow()];
  public editingRequest: ExpenseRequest | null = null;

  private modalRef?: NgbModalRef;

  constructor(private modalService: NgbModal) {}

  open(request: ExpenseRequest | null = null): void {
    this.editingRequest = request;
    this.form.reset({
      id: request?.id || null,
      voucher_no: (request as any)?.voucher_no || '',
      request_dt: this.asDateInput((request as any)?.request_dt) || new Date().toISOString().substring(0, 10),
      currency_id: (request as any)?.currency_id || '',
      requested_by: (request as any)?.requested_by || '',
    });

    this.lineItems = this.buildRowsFromRequest(request);
    this.modalRef = this.modalService.open(this.editorModalTpl(), {
      size: 'lg',
      backdrop: 'static'
    });
  }

  close(): void {
    this.modalRef?.close();
  }

  addRow(): void {
    this.lineItems.push(this.newItemRow());
  }

  removeRow(index: number): void {
    if (this.lineItems.length <= 1) {
      this.lineItems[0] = this.newItemRow();
      return;
    }

    this.lineItems.splice(index, 1);
  }

  onRowChange(row: RequestItemRow): void {
    const quantity = Number(row.quantity) || 0;
    const unitPrice = Number(row.unit_price) || 0;
    row.total = Number((quantity * unitPrice).toFixed(2));
  }

  onSave(e: Event): void {
    e.preventDefault();

    if (!this.form.valid) {
      this.form.markAllAsTouched();
      return;
    }

    const normalizedItems = this.normalizedItems;

    if (!normalizedItems.length) {
      return;
    }

    this.save.emit({
      request: {
        ...this.form.value,
        amount: this.computedTotal
      },
      items: normalizedItems
    });

    this.close();
  }

  get normalizedItems(): RequestItemRow[] {
    return this.lineItems
      .map(row => {
        const quantity = Number(row.quantity) || 0;
        const unitPrice = Number(row.unit_price) || 0;
        const total = Number((quantity * unitPrice).toFixed(2));

        return {
          id: row.id,
          description: (row.description || '').trim(),
          quantity,
          unit_price: unitPrice,
          total
        };
      })
      .filter(row => !!row.description && row.quantity > 0);
  }

  get computedTotal(): number {
    return this.normalizedItems.reduce((sum, item) => sum + (Number(item.total) || 0), 0);
  }

  get canSave(): boolean {
    return this.form.valid && this.normalizedItems.length > 0;
  }

  private buildRowsFromRequest(request: ExpenseRequest | null): RequestItemRow[] {
    const items = ((request as any)?.items || []) as any[];

    if (!Array.isArray(items) || items.length === 0) {
      return [this.newItemRow()];
    }

    return items.map(item => {
      const row: RequestItemRow = {
        id: item.id,
        description: item.description || '',
        quantity: Number(item.quantity) || null,
        unit_price: Number(item.unit_price) || null,
        total: Number(item.total) || 0
      };

      this.onRowChange(row);
      return row;
    });
  }

  private newItemRow(): RequestItemRow {
    return {
      description: '',
      quantity: 1,
      unit_price: null,
      total: 0
    };
  }

  private asDateInput(value: string | null | undefined): string {
    if (!value) {
      return '';
    }

    return String(value).substring(0, 10);
  }
}
