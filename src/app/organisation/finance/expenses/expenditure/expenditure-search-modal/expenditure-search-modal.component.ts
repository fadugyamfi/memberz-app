import { Component, EventEmitter, Input, OnInit, Output, viewChild } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { groupBanksByCategory } from '../../../../../shared/model/api/bank';

@Component({
  selector: 'app-expenditure-search-modal',
  templateUrl: './expenditure-search-modal.component.html',
  styleUrls: ['./expenditure-search-modal.component.scss'],
  standalone: false
})
export class ExpenditureSearchModalComponent implements OnInit {
  public readonly groupBanks = groupBanksByCategory;
  readonly modalTpl = viewChild<any>('searchModal');

  @Input() currentYear = new Date().getFullYear();
  @Input() expenseAccounts: any[] = [];
  @Input() expenseTypes: any[] = [];
  @Input() banks: any[] = [];
  @Input() currencies: any[] = [];

  @Output() search = new EventEmitter<any>();

  public searchForm!: UntypedFormGroup;

  constructor(private modalService: NgbModal) {}

  ngOnInit(): void {
    this.setupForm();
  }

  open() {
    if (!this.searchForm) {
      this.setupForm();
    }

    this.modalService.open(this.modalTpl(), { size: 'lg' });
  }

  getDefaultValues() {
    return {
      transaction_type: '',
      account_id: '',
      expense_type_id: '',
      bank_id: '',
      currency_id: '',
      amount: '',
      description_like: '',
      transaction_dt: '',
      created_gte: '',
      created_lte: '',
      year: this.currentYear
    };
  }

  setupForm() {
    const defaults = this.getDefaultValues();
    this.searchForm = new UntypedFormGroup({
      transaction_type: new UntypedFormControl(defaults.transaction_type),
      account_id: new UntypedFormControl(defaults.account_id),
      expense_type_id: new UntypedFormControl(defaults.expense_type_id),
      bank_id: new UntypedFormControl(defaults.bank_id),
      currency_id: new UntypedFormControl(defaults.currency_id),
      amount: new UntypedFormControl(defaults.amount),
      description_like: new UntypedFormControl(defaults.description_like),
      transaction_dt: new UntypedFormControl(defaults.transaction_dt),
      created_gte: new UntypedFormControl(defaults.created_gte),
      created_lte: new UntypedFormControl(defaults.created_lte),
      year: new UntypedFormControl(defaults.year)
    });
  }

  onSearch(e: Event) {
    e.preventDefault();
    this.search.emit(this.searchForm.value);
    this.modalService.dismissAll();
  }

  onClear() {
    this.searchForm.reset(this.getDefaultValues());
    this.search.emit(this.searchForm.value);
  }
}
