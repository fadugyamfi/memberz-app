import { Component, EventEmitter, Input, Output, viewChild } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { Expense } from '../../../../../shared/model/api/expense';

@Component({
  selector: 'app-expenditure-expense-modal',
  templateUrl: './expenditure-expense-modal.component.html',
  styleUrls: ['./expenditure-expense-modal.component.scss'],
  standalone: false
})
export class ExpenditureExpenseModalComponent {
  readonly modalTpl = viewChild<any>('expenseModal');

  @Input() accounts: any[] = [];
  @Input() expenseTypes: any[] = [];
  @Input() currencies: any[] = [];

  @Output() save = new EventEmitter<any>();

  public form!: UntypedFormGroup;
  public modalRef: NgbModalRef | null = null;

  constructor(private modalService: NgbModal) {}

  open(expense: Expense | null = null, presetValues: any = null) {
    this.setupForm();

    const defaultValues = {
      transaction_type: 'Debit',
      transaction_dt: new Date().toISOString().substring(0, 10)
    };

    this.form.patchValue(defaultValues);

    if (expense) {
      this.form.patchValue(expense as any);
      this.form.patchValue({
        transaction_type: 'Debit',
        transaction_dt: expense.transaction_dt?.substring(0, 10) || defaultValues.transaction_dt
      });
    }

    if (presetValues) {
      this.form.patchValue(presetValues);
    }

    this.modalRef = this.modalService.open(this.modalTpl(), { size: 'lg' });
  }

  close() {
    this.modalRef?.close();
  }

  setupForm() {
    this.form = new UntypedFormGroup({
      id: new UntypedFormControl(),
      expense_request_id: new UntypedFormControl(''),
      expense_type_id: new UntypedFormControl('', Validators.required),
      organisation_member_id: new UntypedFormControl(''),
      description: new UntypedFormControl('', Validators.required),
      account_id: new UntypedFormControl('', Validators.required),
      cheque_number: new UntypedFormControl(''),
      transaction_dt: new UntypedFormControl('', Validators.required),
      transaction_type: new UntypedFormControl('Debit', Validators.required),
      amount: new UntypedFormControl('', Validators.required),
      currency_id: new UntypedFormControl('', Validators.required),
      active: new UntypedFormControl(true)
    });

    this.form.get('account_id')?.valueChanges.subscribe(accountId => {
      const account = this.accounts.find(a => String(a.id) === String(accountId));
      if (account?.currency_id) {
        this.form.patchValue({ currency_id: account.currency_id }, { emitEvent: false });
      }
    });
  }

  onSave(e: Event) {
    e.preventDefault();

    if (!this.form.valid) {
      return;
    }

    this.save.emit(this.form.value);
  }
}
