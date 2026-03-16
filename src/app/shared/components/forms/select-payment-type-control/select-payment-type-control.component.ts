import { Component, Injector, forwardRef, input, OnDestroy, OnInit } from '@angular/core';
import { NG_VALUE_ACCESSOR, FormsModule, NgControl } from '@angular/forms';
import { Subscription } from 'rxjs';
import { ContributionPaymentTypeService } from '../../../services/api/contribution-payment-type.service';

import { TranslateModule } from '@ngx-translate/core';

export const PAYMENT_TYPE_CONTROL_ACCESSOR: any = {
  provide: NG_VALUE_ACCESSOR,
  // eslint-disable-next-line @typescript-eslint/no-use-before-define
  useExisting: forwardRef(() => SelectPaymentTypeControlComponent),
  multi: true
};

@Component({
    selector: 'app-select-payment-type-control',
    templateUrl: './select-payment-type-control.component.html',
    styleUrls: ['./select-payment-type-control.component.scss'],
    providers: [PAYMENT_TYPE_CONTROL_ACCESSOR],
    imports: [FormsModule, TranslateModule]
})
export class SelectPaymentTypeControlComponent implements OnInit, OnDestroy {

  public readonly classes = input<string>('');
  public ngControl: NgControl | null = null;

  private paymentSub!: Subscription;

  private _value: string | null = '';
  public disabled = false;
  public onChange = (_: any) => { };
  public onTouched = () => { };

  constructor(
    private injector: Injector,
    public paymentTypeService: ContributionPaymentTypeService
  ) { }

  ngOnInit(): void {
    // Resolve NgControl after construction to avoid circular DI with value accessor setup.
    this.ngControl = this.injector.get(NgControl, null, { self: true, optional: true });

    if (this.ngControl) {
      this.ngControl.valueAccessor = this;
    }

    this.fetchPaymentTypes();
  }

  ngOnDestroy() {
    this.paymentSub?.unsubscribe();
  }

  fetchPaymentTypes() {
    this.paymentSub = this.paymentTypeService.getAll({ cacheResults: true }).subscribe();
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
