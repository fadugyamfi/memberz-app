import { Component, Injector, forwardRef, OnDestroy, OnInit, input } from '@angular/core';
import { NG_VALUE_ACCESSOR, FormsModule, NgControl } from '@angular/forms';
import { Subscription } from 'rxjs';
import { CurrencyService } from '../../../services/api/currency.service';

import { TranslateModule } from '@ngx-translate/core';

export const CURRENCY_CONTROL_ACCESSOR: any = {
  provide: NG_VALUE_ACCESSOR,
  // eslint-disable-next-line @typescript-eslint/no-use-before-define
  useExisting: forwardRef(() => SelectCurrencyControlComponent),
  multi: true
};

@Component({
    selector: 'app-select-currency-control',
    templateUrl: './select-currency-control.component.html',
    styleUrls: ['./select-currency-control.component.scss'],
    providers: [CURRENCY_CONTROL_ACCESSOR],
    imports: [FormsModule, TranslateModule]
})
export class SelectCurrencyControlComponent implements OnInit, OnDestroy {

  readonly showCurrencyName = input(true);
  readonly classes = input<string>("");
  public ngControl: NgControl | null = null;

  private currencySub!: Subscription;

  private _value: string | null = '';
  public disabled = false;
  public onChange = (_: any) => { };
  public onTouched = () => { };

  constructor(
    private injector: Injector,
    public currencyService: CurrencyService
  ) { }

  ngOnInit(): void {
    this.ngControl = this.injector.get(NgControl, null, { self: true, optional: true });
    if (this.ngControl) {
      this.ngControl.valueAccessor = this;
    }

    this.fetchCurrencies();
  }

  ngOnDestroy() {
    this.currencySub.unsubscribe();
  }

  fetchCurrencies() {
    this.currencySub = this.currencyService.getAll({ cacheResults: true, limit: 100 }).subscribe();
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
