import { Component, OnInit, Input, forwardRef, input, output } from '@angular/core';
import { Member } from '../../../model/api/member';
import { OrganisationMember } from '../../../model/api/organisation-member';
import { Observable, of } from 'rxjs';
import { debounceTime, distinctUntilChanged, tap, switchMap, catchError } from 'rxjs/operators';
import { OrganisationMemberService } from '../../../services/api/organisation-member.service';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { ImagePreloadDirective } from '../../../directives/image-preload.directive';
import { NgbTypeaheadModule } from '@ng-bootstrap/ng-bootstrap';

import { AvatarModule } from 'ngx-avatars';

export const MEMBER_CONTROL_ACCESSOR: any = {
  provide: NG_VALUE_ACCESSOR,
  // eslint-disable-next-line @typescript-eslint/no-use-before-define
  useExisting: forwardRef(() => MemberControlComponent),
  multi: true
};

@Component({
    selector: 'app-member-control',
    templateUrl: './member-control.component.html',
    styleUrls: ['./member-control.component.scss'],
    providers: [MEMBER_CONTROL_ACCESSOR],
    imports: [ImagePreloadDirective, NgbTypeaheadModule, AvatarModule]
})
export class MemberControlComponent {

  readonly member = input<Member | undefined | null>(undefined);
  readonly withMobileNumber = input(false);
  readonly returnMembershipId = input(false);
  readonly readonly = input(false);
  readonly avatarPosition = input('start');
  readonly selected = output<OrganisationMember | null | undefined>();

  private _membership?: OrganisationMember | null | undefined;
  public searching = false;
  public searchFailed = false;

  private value: string | null = '';
  private inputEl?: any = null;

  public model?: string | null;
  public disabled = false;
  public onChange = (_: any) => { };
  public onTouched = () => { };

  constructor(
    public orgMemberService: OrganisationMemberService
  ) { }

  @Input()
  set membership(value: OrganisationMember | null | undefined) {
    this._membership = value;

    if ( this.membership ) {
      this.model = this.membership.member?.firstThenLastName();
    }
  }

  get membership(): OrganisationMember | null | undefined {
    return this._membership;
  }

  setValue(value: string | null) {
    this.value = value;
    this.onChange(this.value);
  }

  writeValue(obj: any): void {
    this.value = obj || '';

    if (this.value) {
      this.orgMemberService.getById(this.value).subscribe(member => {
        this.membership = member;
      });
    }
  }

  registerOnChange(fn: (_: any) => {}): void { this.onChange = fn; }
  registerOnTouched(fn: () => {}): void { this.onTouched = fn; }

  setDisabledState?(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }

  public formatter = (profile: OrganisationMember) => profile.member && profile.member.firstThenLastName();

  public searchMember = (text$: Observable<string>) =>
    text$.pipe(
      tap(() => this.searching = true),
      debounceTime(500),
      distinctUntilChanged(),
      switchMap(term => {
        const params: any = {
          term,
          sort: ['last_name:asc', 'first_name:asc'].join(','),
          limit: 50
        };

        if (this.withMobileNumber()) {
          params['mobile_number_isNotNull'] = true;
        }

        return this.orgMemberService.search(params).pipe(
          tap(() => this.searchFailed = false),
          catchError(() => {
            this.searchFailed = true;
            return of([]);
          })
        );
      }),
      tap(() => this.searching = false)
    )

  setSelectedMember(data: { item: OrganisationMember | null; }, input: any) {
    this.inputEl = input;
    this.membership = data.item;
    this.setValue( this.returnMembershipId() ? this.membership?.id : this.membership?.member_id);
    this.selected.emit(this.membership);
  }

  reset() {
    if (this.inputEl) {
      setTimeout(() => this.inputEl.value = '', 100);
    }

    this.model = null;
    this.membership = null;
    this.setValue(null);
  }
}
