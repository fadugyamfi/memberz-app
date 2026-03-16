import { Component, Injector, forwardRef, OnDestroy, OnInit, input } from '@angular/core';
import { NG_VALUE_ACCESSOR, FormsModule, NgControl } from '@angular/forms';
import { Subscription } from 'rxjs';
import { CountryService } from '../../../services/api/country.service';

import { TranslateModule } from '@ngx-translate/core';

export const COUNTRY_CONTROL_ACCESSOR: any = {
  provide: NG_VALUE_ACCESSOR,
  // eslint-disable-next-line @typescript-eslint/no-use-before-define
  useExisting: forwardRef(() => SelectCountryControlComponent),
  multi: true
};

@Component({
    selector: 'app-select-country-control',
    templateUrl: './select-country-control.component.html',
    styleUrls: ['./select-country-control.component.scss'],
    providers: [COUNTRY_CONTROL_ACCESSOR],
    imports: [FormsModule, TranslateModule]
})
export class SelectCountryControlComponent implements OnInit, OnDestroy {

  public readonly classes = input<string>('');
  public readonly controlClass = input<string>('', { alias: 'controlClass' });
  public ngControl: NgControl | null = null;

  private countrySub!: Subscription;

  private _value: string | null = '';
  public disabled = false;
  public onChange = (_: any) => { };
  public onTouched = () => { };

  constructor(
    private injector: Injector,
    public countryService: CountryService
  ) { }

  ngOnInit(): void {
    this.ngControl = this.injector.get(NgControl, null, { self: true, optional: true });
    if (this.ngControl) {
      this.ngControl.valueAccessor = this;
    }

    this.fetchCurrencies();
  }

  ngOnDestroy() {
    this.countrySub.unsubscribe();
  }

  fetchCurrencies() {
    this.countrySub = this.countryService.getAll({ cacheResults: true, limit: 100 }).subscribe();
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
