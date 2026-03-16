import { Component, Injector, forwardRef, OnDestroy, OnInit, input } from '@angular/core';
import { NG_VALUE_ACCESSOR, FormsModule, NgControl } from '@angular/forms';
import { Subscription } from 'rxjs';
import { ContributionTypeService } from '../../../services/api/contribution-type.service';

import { TranslateModule } from '@ngx-translate/core';

export const PAYMENT_TYPE_CONTROL_ACCESSOR: any = {
  provide: NG_VALUE_ACCESSOR,
  // eslint-disable-next-line @typescript-eslint/no-use-before-define
  useExisting: forwardRef(() => SelectContributionTypeControlComponent),
  multi: true
};

@Component({
    selector: 'app-select-contribution-type-control',
    templateUrl: './select-contribution-type-control.component.html',
    styleUrls: ['./select-contribution-type-control.component.scss'],
    providers: [PAYMENT_TYPE_CONTROL_ACCESSOR],
    imports: [FormsModule, TranslateModule]
})
export class SelectContributionTypeControlComponent implements OnInit, OnDestroy {

  private contributionSub: Subscription | undefined;

  readonly classes = input<string>("");
  readonly memberSpecificOnly = input(false);
  public ngControl: NgControl | null = null;

  private _value: string | null = '';
  public disabled = false;
  public onChange = (_: any) => { };
  public onTouched = () => { };

  constructor(
    private injector: Injector,
    public contributionTypeService: ContributionTypeService
  ) { }

  ngOnInit(): void {
    this.ngControl = this.injector.get(NgControl, null, { self: true, optional: true });
    if (this.ngControl) {
      this.ngControl.valueAccessor = this;
    }

    this.fetchContributionTypes();
  }

  ngOnDestroy() {
    this.contributionSub?.unsubscribe();
  }

  fetchContributionTypes() {
    const params: any = { sort: 'name:asc' };

    if( this.memberSpecificOnly() ) {
      params['member_required'] = 'Required';
    }

    this.contributionSub = this.contributionTypeService.getAll(params).subscribe();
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
