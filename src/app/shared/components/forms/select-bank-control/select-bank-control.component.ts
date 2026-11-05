import { Component, Injector, forwardRef, OnDestroy, OnInit, input } from '@angular/core';
import { Subscription } from 'rxjs';
import { BankService } from '../../../services/api/bank.service';
import { NG_VALUE_ACCESSOR, FormsModule, NgControl } from '@angular/forms';
import { groupBanksByCategory } from '../../../model/api/bank';
import { OrganisationService } from '../../../services/api/organisation.service';

import { TranslateModule } from '@ngx-translate/core';

export const BANK_CONTROL_ACCESSOR: any = {
  provide: NG_VALUE_ACCESSOR,
  // eslint-disable-next-line @typescript-eslint/no-use-before-define
  useExisting: forwardRef(() => SelectBankControlComponent),
  multi: true
};

@Component({
    selector: 'app-select-bank-control',
    templateUrl: './select-bank-control.component.html',
    styleUrls: ['./select-bank-control.component.scss'],
    providers: [BANK_CONTROL_ACCESSOR],
    imports: [FormsModule, TranslateModule]
})
export class SelectBankControlComponent implements OnInit, OnDestroy {

  public readonly classes = input<string>('');
  public readonly controlClass = input<string>('', { alias: 'controlClass' });
  public readonly groupBanks = groupBanksByCategory;
  public ngControl: NgControl | null = null;

  private bankSub!: Subscription;

  private _value: string | null = '';
  public disabled = false;
  public onChange = (_: any) => { };
  public onTouched = () => { };

  constructor(
    private injector: Injector,
    public bankService: BankService,
    public orgService: OrganisationService
  ) { }

  ngOnInit(): void {
    this.ngControl = this.injector.get(NgControl, null, { self: true, optional: true });
    if (this.ngControl) {
      this.ngControl.valueAccessor = this;
    }

    this.fetchBanks();
  }

  ngOnDestroy() {
    this.bankSub.unsubscribe();
  }

  fetchBanks() {
    const countryId = this.orgService.getActiveOrganisation()?.country_id;

    this.bankSub = this.bankService.getAll({
      cacheResults: true,
      country_id: countryId,
      sort: 'name:asc',
      limit: 100
    }).subscribe();
  }

  get value() {
    return this._value;
  }

  set value(value) {
    this._value = value;
    this.onChange(this.value);
  }

  get isInvalid(): boolean {
    const control = this.ngControl?.control;
    return !!control && control.invalid && (control.touched || control.dirty);
  }

  get computedClasses(): string {
    return this.classes() || this.controlClass();
  }

  writeValue(obj: any): void {
    this.value = obj || '';
  }

  registerOnChange(fn: (_: any) => {}): void { this.onChange = fn; }
  registerOnTouched(fn: () => {}): void { this.onTouched = fn; }

  markAsTouched(): void {
    this.onTouched();
  }

  setDisabledState?(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }

  reset() {
    this.value = null;
  }
}
