import { Component, HostListener, OnDestroy, OnInit, viewChild } from '@angular/core';
import { UntypedFormGroup, UntypedFormControl, Validators, UntypedFormArray, FormControl, FormsModule, ReactiveFormsModule, AbstractControl } from '@angular/forms';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { Subscription } from 'rxjs';
import { debounceTime } from 'rxjs/operators';
import { Contribution } from '../../../../shared/model/api/contribution';
import { ContributionPaymentTypeService } from '../../../../shared/services/api/contribution-payment-type.service';
import { ContributionTypeService } from '../../../../shared/services/api/contribution-type.service';
import { ContributionService } from '../../../../shared/services/api/contribution.service';
import { CurrencyService } from '../../../../shared/services/api/currency.service';
import moment from 'moment';
import { ContributionType } from '../../../../shared/model/api/contribution-type';
import { ContributionReceiptSetting } from '../../../../shared/model/api/contribution-receipt-setting';
import { ContributionReceiptSettingService} from '../../../../shared/services/api/contribution-receipt-setting.service';
import { OrganisationService } from '../../../../shared/services/api/organisation.service';
import { EventsService } from '../../../../shared/services/events.service';
import { ContributionPaymentType } from '../../../../shared/model/api/contribution-payment-type';
import Swal from 'sweetalert2';
import { TranslateService, TranslateModule } from '@ngx-translate/core';
import { Router, RouterLink } from '@angular/router';
import { SmsAccountService } from '../../../../shared/services/api/sms-account.service';
import { AuthService } from '../../../../shared/services/api/auth.service';
import { StorageService } from '../../../../shared/services/storage.service';
import { CurrencyPipe, DatePipe, KeyValuePipe } from '@angular/common';
import { MemberControlComponent } from '../../../../shared/components/forms/member-control/member-control.component';
import { SelectPaymentTypeControlComponent } from '../../../../shared/components/forms/select-payment-type-control/select-payment-type-control.component';
import { SelectBankControlComponent } from '../../../../shared/components/forms/select-bank-control/select-bank-control.component';
import { SelectMonthControlComponent } from '../../../../shared/components/forms/select-month-control/select-month-control.component';
import { SelectYearControlComponent } from '../../../../shared/components/forms/select-year-control/select-year-control.component';
import { SelectCurrencyControlComponent } from '../../../../shared/components/forms/select-currency-control/select-currency-control.component';


@Component({
    selector: 'app-income-editor',
    templateUrl: './income-editor.component.html',
    styleUrls: ['./income-editor.component.scss'],
    imports: [FormsModule, ReactiveFormsModule, RouterLink, MemberControlComponent, SelectPaymentTypeControlComponent, SelectBankControlComponent, SelectMonthControlComponent, SelectYearControlComponent, SelectCurrencyControlComponent, CurrencyPipe, DatePipe, KeyValuePipe, TranslateModule]
})
export class IncomeEditorComponent implements OnInit, OnDestroy {

  readonly editorModal = viewChild<any>('editorModal');

  public editorForm!: UntypedFormGroup;
  public lines!: UntypedFormArray;
  private subscriptions: Subscription[] = [];
  public selectedContribution?: Contribution | null;
  public isEditing = false;
  public submitted = false;
  public receiptSettings!: ContributionReceiptSetting;
  private modal!: NgbModalRef;
  public totals: Record<string, number> = {};
  public cashTotals: Record<string, number> = {};

  // Draft of an unsaved new receipt, kept in localStorage so a stray close or refresh loses nothing
  private static readonly DRAFT_VERSION = 1;
  private draftSub?: Subscription;
  public restoredDraftAt: number | null = null;
  public draftSavedAt: number | null = null;

  constructor(
    public contributionService: ContributionService,
    public contributionTypeService: ContributionTypeService,
    public paymentTypeService: ContributionPaymentTypeService,
    public currencyService: CurrencyService,
    public modalService: NgbModal,
    public receiptSettingService: ContributionReceiptSettingService,
    public orgService: OrganisationService,
    public events: EventsService,
    public translate: TranslateService,
    public router: Router,
    public smsAccountService: SmsAccountService,
    public authService: AuthService,
    public storage: StorageService
  ) { }

  ngOnInit(): void {
    this.fetchContributionTypes();
    this.fetchReceiptSettings();
    this.setupEvents();
  }

  ngOnDestroy() {
    this.removeEvents();
    this.subscriptions.forEach(sub => sub.unsubscribe());
    this.draftSub?.unsubscribe();
  }

  /**
   * One receipt (header) with one or more contribution lines. Editing opens exactly one line,
   * but the receipt fields still belong to the shared receipt.
   */
  setupEditorForm(contribution: Contribution | null = null) {
    this.isEditing = !!contribution;
    this.submitted = false;
    this.draftSub?.unsubscribe();

    const draft = this.isEditing ? null : this.loadDraft();
    const saved = draft?.value;
    this.restoredDraftAt = draft?.savedAt ?? null;
    this.draftSavedAt = null;

    // Not required when editing: receipts recorded before this field existed have no value
    const countedByValidators = this.receiptSettings.isCountedByRequired() && !this.isEditing ? [Validators.required] : [];

    this.editorForm = new UntypedFormGroup({
      id: new UntypedFormControl(contribution?.id ?? null),
      receipt_dt: new UntypedFormControl(contribution?.receipt_dt || saved?.receipt_dt || moment().format('YYYY-MM-DD'), [Validators.required]),
      receipt_no: new UntypedFormControl(contribution?.receipt_no || saved?.receipt_no || ''),
      counted_by: new UntypedFormControl(contribution?.counted_by || saved?.counted_by || '', countedByValidators),
      lines: new UntypedFormArray(
        saved?.lines?.length ? saved.lines.map((line: any) => this.createLine(line)) : [ this.createLine(contribution ?? {}) ]
      ),
      send_sms: new FormControl<boolean>(saved?.send_sms ?? true)
    });

    this.lines = this.editorForm.get('lines') as UntypedFormArray;

    if ( !this.receiptSettings.isReceiptModeAuto() ) {
      this.editorForm.controls.receipt_no.addValidators(Validators.required);
    }

    this.editorForm.valueChanges.subscribe(value => this.calculateTotals(value.lines));
    this.calculateTotals(this.editorForm.value.lines);

    if ( !this.isEditing ) {
      this.draftSub = this.editorForm.valueChanges.pipe(debounceTime(500)).subscribe(value => this.saveDraft(value));
    }
  }

  // ---- Draft handling -------------------------------------------------------------------

  /** Per organisation and user, so another admin on the same browser never sees this count */
  private draftKey(): string {
    return `income_editor_draft_${this.orgService.getActiveOrganisation()?.id}_${(this.authService.userData ?? this.authService.userStorageData())?.id}`;
  }

  /** Content worth keeping: a pristine form (or one only holding defaults) is not a draft */
  private hasDraftContent(value: any): boolean {
    return !!(value?.counted_by || '').trim() || (value?.lines || []).some((line: any) =>
      line.organisation_member_id || (line.description || '').trim() || line.periods.some((period: any) => !!Number(period.amount))
    );
  }

  private saveDraft(value: any) {
    if ( this.isEditing ) {
      return;
    }

    if ( !this.hasDraftContent(value) ) {
      return this.clearDraft();
    }

    const key = this.draftKey();

    try {
      this.storage.set(key, { version: IncomeEditorComponent.DRAFT_VERSION, savedAt: Date.now(), value }, 3, 'days');
      this.draftSavedAt = Date.now();
    } catch (e) {
      // storage full or blocked: drafts are a safety net, never a reason to fail the form
    }

    this.storage.untrack(key); // survive clearAll() on logout, so a session timeout does not lose the draft
  }

  private loadDraft(): { savedAt: number; value: any } | null {
    const key = this.draftKey();
    const draft = this.storage.isValid(key) ? this.storage.get(key) : null;

    this.storage.untrack(key);

    return draft?.version === IncomeEditorComponent.DRAFT_VERSION && draft.value ? draft : null;
  }

  private clearDraft() {
    const key = this.draftKey();

    this.storage.remove(key);
    this.storage.untrack(key);
    this.draftSavedAt = null;
  }

  /** The user chose to start over, so throw the draft away and rebuild an empty form */
  discardDraft() {
    Swal.fire({
      title: this.translate.instant('Discard draft?'),
      text: this.translate.instant('The entries you have typed in will be removed.'),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: this.translate.instant('Discard')
    }).then(action => {
      if ( action.isConfirmed ) {
        this.draftSub?.unsubscribe();
        this.clearDraft();
        this.setupEditorForm(null);
      }
    });
  }

  /** A refresh within the debounce window would otherwise lose the last few keystrokes */
  @HostListener('window:beforeunload')
  flushDraft() {
    if ( this.editorForm && !this.isEditing && this.modal && this.draftSub && !this.draftSub.closed ) {
      this.saveDraft(this.editorForm.value);
    }
  }

  private weekOfMonth(input = moment()) {
    const firstDayOfMonth = input.clone().startOf('month');
    const offset = firstDayOfMonth.diff(firstDayOfMonth.clone().startOf('week'), 'days');

    return Math.ceil((input.date() + offset) / 7);
  }

  /**
   * One period row: which week/month/year an amount is for. An entry can have several, e.g. a
   * bulk tithe paid in one go but split across four months.
   */
  createPeriod(seed: any = {}): UntypedFormGroup {
    const now = moment();

    return new UntypedFormGroup({
      week: new UntypedFormControl(seed.week || this.weekOfMonth(now)),
      month: new UntypedFormControl(seed.month || now.month() + 1, [Validators.required]),
      year: new UntypedFormControl(seed.year || now.year(), [Validators.required]),
      currency_id: new UntypedFormControl(seed.currency_id ?? this.receiptSettings.default_currency, [Validators.required]),
      amount: new UntypedFormControl(seed.amount ?? '', [Validators.required]),
    });
  }

  /**
   * Builds one entry: the details shared by all its periods (type, member, payment method,
   * description) plus the period rows. `seed` is an existing contribution (edit), or the values
   * a new entry starts with (add / duplicate).
   */
  createLine(seed: any = {}): UntypedFormGroup {
    const periodSeeds: any[] = seed.periods?.length ? seed.periods : [seed];

    const line = new UntypedFormGroup({
      module_contribution_type_id: new UntypedFormControl(seed.module_contribution_type_id ?? '', [Validators.required]),
      organisation_member_id: new UntypedFormControl(seed.organisation_member_id ?? ''),
      module_contribution_payment_type_id: new UntypedFormControl(seed.module_contribution_payment_type_id ?? '', [Validators.required]),
      bank_id: new UntypedFormControl(seed.bank_id ?? ''),
      cheque_number: new UntypedFormControl(seed.cheque_number ?? ''),
      cheque_status: new UntypedFormControl(seed.cheque_status || 'Not Cleared'),
      description: new UntypedFormControl(seed.description ?? ''),
      periods: new UntypedFormArray(periodSeeds.map(period => this.createPeriod(period))),
    });

    // The member is only needed (and only kept) for member-specific income types
    const syncMember = () => {
      const member = line.controls.organisation_member_id;

      const type = this.typeFor(line);

      if ( type?.isMemberSpecific() ) {
        member.addValidators(Validators.required);
      } else {
        member.removeValidators(Validators.required);

        // only when the type is known: unloaded types must not wipe a member restored from a draft
        if ( type && !this.isEditing ) {
          member.setValue('', { emitEvent: false });
        }
      }

      member.updateValueAndValidity({ emitEvent: false });
    };

    line.controls.module_contribution_type_id.valueChanges.subscribe(syncMember);
    syncMember();

    return line;
  }

  /** New entries start from the previous one so a mixed count needs few keystrokes. */
  addLine(): void {
    const previous = this.lines.at(this.lines.length - 1).value;
    const lastPeriod = previous.periods[previous.periods.length - 1];

    this.lines.push(this.createLine({
      module_contribution_type_id: previous.module_contribution_type_id,
      module_contribution_payment_type_id: previous.module_contribution_payment_type_id,
      ...lastPeriod,
      amount: ''
    }));
  }

  /** Copies everything, including each period, except the amounts */
  duplicateLine(index: number): void {
    const source = this.lines.at(index).value;

    this.lines.insert(index + 1, this.createLine({
      ...source,
      periods: source.periods.map((period: any) => ({ ...period, amount: '' }))
    }));
  }

  removeLineAt(index: number) {
    this.lines.removeAt(index);
  }

  periodsOf(line: AbstractControl): UntypedFormArray {
    return line.get('periods') as UntypedFormArray;
  }

  /** What the entry's periods currently add up to; pre-fills the split box */
  entryTotal(line: AbstractControl): number {
    return this.periodsOf(line).controls.reduce((sum, period) => sum + (Number(period.value.amount) || 0), 0);
  }

  /**
   * Spreads `total` evenly over the entry's periods, e.g. 6000 over 4 periods is 1500 each.
   * Works in cents so the parts always add back up to the total: any odd cents go to the first periods.
   */
  splitEvenly(line: AbstractControl, total: string | number): void {
    const periods = this.periodsOf(line);
    const cents = Math.round((Number(total) || 0) * 100);

    if ( cents <= 0 || periods.length < 2 ) {
      return;
    }

    const base = Math.floor(cents / periods.length);
    const remainder = cents - base * periods.length;

    periods.controls.forEach((period, index) => {
      period.get('amount')?.setValue((base + (index < remainder ? 1 : 0)) / 100);
    });
  }

  /** A new period starts from the previous one, ready to change the week or month */
  addPeriod(line: AbstractControl): void {
    const periods = this.periodsOf(line);

    periods.push(this.createPeriod({ ...periods.at(periods.length - 1).value, amount: '' }));
  }

  removePeriodAt(line: AbstractControl, index: number) {
    this.periodsOf(line).removeAt(index);
  }

  /** One contribution per period, each carrying the entry's shared details */
  private flatten(line: any): any[] {
    const { periods, ...shared } = line;

    return periods.map((period: any) => ({ ...shared, ...period }));
  }

  typeFor(line: AbstractControl): ContributionType | undefined {
    const id = line.value.module_contribution_type_id;
    // eslint-disable-next-line eqeqeq
    return id ? this.contributionTypeService.getItems().find(type => type.id == id) : undefined;
  }

  paymentTypeFor(line: AbstractControl): ContributionPaymentType | undefined {
    return this.findPaymentType(line.value.module_contribution_payment_type_id);
  }

  private findPaymentType(id: any): ContributionPaymentType | undefined {
    // eslint-disable-next-line eqeqeq
    return id ? this.paymentTypeService.getItems().find(type => type.id == id) : undefined;
  }

  /** Highlights a line's field only after the user has tried to save */
  fieldInvalid(line: AbstractControl, name: string): boolean {
    return this.submitted && !!line.get(name)?.invalid;
  }

  lineIsMemberSpecific(line: AbstractControl): boolean {
    return !!this.typeFor(line)?.isMemberSpecific();
  }

  lineIsCheque(line: AbstractControl): boolean {
    return this.paymentTypeFor(line)?.name === 'Cheque';
  }

  anyLineIsMemberSpecific(): boolean {
    return this.lines.controls.some(line => this.lineIsMemberSpecific(line));
  }

  calculateTotals(lines: any[] = []) {
    this.totals = {};
    this.cashTotals = {};

    lines.forEach((line: any) => {
      const isCash = this.findPaymentType(line.module_contribution_payment_type_id)?.name === 'Cash';

      (line.periods || []).forEach((period: any) => {
        // eslint-disable-next-line eqeqeq
        const currency = this.currencyService.getItems().find(c => c.id == period.currency_id);

        if ( !currency ) {
          return;
        }

        const code = currency.currency_code;
        const amount = Number(period.amount) || 0;

        this.totals[code] = (this.totals[code] || 0) + amount;

        if ( isCash ) {
          this.cashTotals[code] = (this.cashTotals[code] || 0) + amount;
        }
      });
    });
  }

  /** Auto-numbered receipts have no number to type, but an existing one is worth showing when editing */
  showReceiptNo(): boolean {
    return this.isEditing || !this.receiptSettings.isReceiptModeAuto();
  }

  show(contribution: Contribution | null = null) {
    // fetchReceiptSettings() already told the user what to configure
    if ( !this.receiptSettings ) {
      return;
    }

    this.selectedContribution = contribution;
    this.setupEditorForm(contribution);

    this.modal = this.modalService.open(this.editorModal(), { size: 'xl', scrollable: true });
  }

  hide() {
    this.modal?.close();
  }

  fetchReceiptSettings() {
    const sub = this.receiptSettingService.fetchSettings().subscribe({
      next: settings => {
        this.receiptSettings = settings;
      },
      error: (err) => {
        Swal.fire({
          title: this.translate.instant('Receipts Not Configured'),
          text: this.translate.instant('Configure your receipt settings in order to add transactions'),
          icon: 'error',
          showCancelButton: true,
          confirmButtonText: this.translate.instant('Configure Now')
        }).then(action => {
          if( action.isConfirmed ) {
            this.router.navigate(['/organisation/finance/settings/receipts']);
          }
        });
      }
    });

    this.subscriptions.push(sub);
  }

  fetchContributionTypes() {
    const sub = this.contributionTypeService.getAll({ sort: 'name:asc' }).subscribe({
      next: (sources) => {
        if( !sources || sources.length == 0 ) {
          Swal.fire({
            title: this.translate.instant('Income Sources Not Configured'),
            text: this.translate.instant('Configure your income sources in order to add transactions'),
            icon: 'error',
            showCancelButton: true,
            confirmButtonText: this.translate.instant('Configure Now')
          }).then(action => {
            if( action.isConfirmed ) {
              this.router.navigate(['/organisation/finance/settings/income-sources']);
            }
          });
        }
      },
      error: (err) => {

      }
    });
    this.subscriptions.push(sub);
  }

  setupEvents() {
    this.events.on('Contribution:created', () => {
      if ( this.draftSub && !this.draftSub.closed ) {
        this.draftSub.unsubscribe(); // a pending debounce must not re-save what was just saved
        this.clearDraft();
      }

      this.hide();
    });
    this.events.on('Contribution:updated', () => this.hide());
  }

  removeEvents() {
    this.events.off('Contribution:created');
    this.events.off('Contribution:updated');
  }

  onSubmit(e: Event) {
    e.preventDefault();
    this.submitted = true;

    if ( !this.editorForm.valid ) {
      this.editorForm.markAllAsTouched();
      return;
    }

    const form = this.editorForm.value;
    const organisation_id = this.orgService.getActiveOrganisation()?.id;
    const counted_by = (form.counted_by || '').trim() || null;

    this.contributionService.setPrepredItems(true);

    if ( this.isEditing ) {
      // Receipt date, number and counted_by are saved on the receipt shared by all its entries
      const [line] = this.flatten(form.lines[0]);

      this.contributionService.update(new Contribution({
        ...line,
        id: form.id,
        organisation_id,
        receipt_dt: form.receipt_dt,
        receipt_no: form.receipt_no,
        counted_by,
        send_sms: form.send_sms
      }));

      return;
    }

    this.contributionService.createWithReceipt({
      organisation_id,
      receipt_dt: form.receipt_dt,
      receipt_no: this.receiptSettings.isReceiptModeAuto() ? null : form.receipt_no,
      counted_by,
      send_sms: !!form.send_sms,
      contributions: form.lines.flatMap((line: any) => this.flatten(line))
    });
  }

  enableSmsNotification() {
    const smsAccountCreated = this.smsAccountService.hasOrganisationAccount();

    if( !smsAccountCreated ) {
      Swal.fire(
        this.translate.instant('SMS Account Not Setup'),
        this.translate.instant('Please setup SMS account to enable is feature'),
        'error'
      );
      return;
    }

    if( this.receiptSettings ) {
      this.receiptSettings.sms_notify = true;
      this.receiptSettingService.update(this.receiptSettings);
    }
  }
}
