import { Component, EventEmitter, Input, Output, viewChild } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';

@Component({
  selector: 'app-expenditure-transfer-modal',
  templateUrl: './expenditure-transfer-modal.component.html',
  styleUrls: ['./expenditure-transfer-modal.component.scss'],
  standalone: false
})
export class ExpenditureTransferModalComponent {
  readonly modalTpl = viewChild<any>('transferModal');

  @Input() accounts: any[] = [];
  @Input() currencies: any[] = [];

  @Output() transfer = new EventEmitter<any>();

  public form!: UntypedFormGroup;

  constructor(private modalService: NgbModal) {}

  open() {
    this.setupForm();
    this.form.patchValue({ transaction_dt: new Date().toISOString().substring(0, 10) });
    this.modalService.open(this.modalTpl(), { size: 'lg' });
  }

  setupForm() {
    this.form = new UntypedFormGroup({
      source_account_id: new UntypedFormControl('', Validators.required),
      destination_account_id: new UntypedFormControl('', Validators.required),
      transaction_dt: new UntypedFormControl('', Validators.required),
      amount: new UntypedFormControl('', [Validators.required, Validators.min(0.01)]),
      currency_id: new UntypedFormControl('', Validators.required),
      description: new UntypedFormControl('', Validators.required),
      cheque_number: new UntypedFormControl('')
    });

    this.form.get('source_account_id')?.valueChanges.subscribe(accountId => {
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

    this.transfer.emit(this.form.value);
  }
}
