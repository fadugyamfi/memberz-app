import { Component, OnDestroy, OnInit, output, viewChild } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators, FormsModule, ReactiveFormsModule, AbstractControl, ValidationErrors } from '@angular/forms';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { TranslateService, TranslateModule } from '@ngx-translate/core';
import Swal from 'sweetalert2';
import { SmsBroadcast } from '../../../../shared/model/api/sms-broadcast';
import { SmsBroadcastList } from '../../../../shared/model/api/sms-broadcast-list';
import { OrganisationService } from '../../../../shared/services/api/organisation.service';
import { SmsAccountService } from '../../../../shared/services/api/sms-account.service';
import { SmsBroadcastListService } from '../../../../shared/services/api/sms-broadcast-list.service';
import { SmsBroadcastService } from '../../../../shared/services/api/sms-broadcast.service';
import { EventsService } from '../../../../shared/services/events.service';
import { SmsTemplateTagService } from '../../../../shared/services/utilities/sms-template-tag.service';
import moment from 'moment';
import { OrganisationMemberCategoryService } from '../../../../shared/services/api/organisation-member-category.service';
import { Subscription } from 'rxjs';

import { SmsTemplateTagControlComponent } from '../../../../shared/components/forms/sms-template-tag-control/sms-template-tag-control.component';

@Component({
    selector: 'app-message-composer',
    templateUrl: './message-composer.component.html',
    styleUrls: ['./message-composer.component.scss'],
    imports: [FormsModule, ReactiveFormsModule, SmsTemplateTagControlComponent, TranslateModule]
})
export class MessageComposerComponent implements OnInit, OnDestroy {

  public readonly cancel = output();
  readonly messageField = viewChild('messageField');
  readonly composerModal = viewChild<any>('composerModal');

  public broadcastForm!: UntypedFormGroup;
  public broadcastLists: SmsBroadcastList[] = [];
  public broadcast!: SmsBroadcast;
  public subscriptions: Subscription[] = [];

  private messageCharLimit = 160;
  public previews: any[] = [];
  public maxSmsChars = 480;
  public charsEntered = 0;
  public selectedList?: SmsBroadcastList;
  public modalRef!: NgbModalRef;
  public saveBtnText = "Schedule Broadcast";

  private isEditMode = false;
  private formChangesSubscription?: Subscription;

  constructor(
    public organisationService: OrganisationService,
    public broadcastListService: SmsBroadcastListService,
    public smsBroadcastService: SmsBroadcastService,
    public smsAccountService: SmsAccountService,
    public events: EventsService,
    public translate: TranslateService,
    public smsTagService: SmsTemplateTagService,
    public modalService: NgbModal,
    public categoryService: OrganisationMemberCategoryService
  ) { }

  ngOnInit(): void {
    this.setupEvents();
    this.setupBroadcastForm();
    this.loadBroadcastLists();
    this.loadMembershipCategories();
  }

  ngOnDestroy() {
    this.formChangesSubscription?.unsubscribe();
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  setupBroadcastForm(values: Partial<SmsBroadcast> = {}) {
    const smsAccount = this.smsAccountService.getOrganisationAccount();

    this.formChangesSubscription?.unsubscribe();

    this.broadcastForm = new UntypedFormGroup({
      id: new UntypedFormControl(),
      module_sms_account_id: new UntypedFormControl(smsAccount.id, Validators.required),
      module_sms_broadcast_list_id: new UntypedFormControl(null),
      organisation_member_category_id: new UntypedFormControl(null),
      message: new UntypedFormControl('', Validators.required),
      send_at_date: new UntypedFormControl('', [Validators.required]),
      send_at_time: new UntypedFormControl('', [Validators.required]),
      send_at: new UntypedFormControl(),
    }, { validators: [this.sendAtNotInPast] });

    this.broadcastForm.patchValue(values, { emitEvent: false });

    this.formChangesSubscription = this.broadcastForm.valueChanges.subscribe((formValues) => {
      const rawMessage = formValues.message || '';
      const message = this.smsTagService.processMessageTags(rawMessage);
      this.previews = this.chunkMessageStrings(message, this.messageCharLimit);
      this.charsEntered  = rawMessage.length;

      if( formValues.module_sms_broadcast_list_id ) {
        this.selectedList = this.broadcastListService.getItem(formValues.module_sms_broadcast_list_id);
      } else {
        this.selectedList = undefined;
      }
    });

    this.broadcastForm.updateValueAndValidity({ emitEvent: true });
  }

  private chunkMessageStrings(str: string, size: number): string[] {
    const numChunks = Math.ceil(str.length / size)
    const chunks = new Array(numChunks)

    for (let i = 0, o = 0; i < numChunks; ++i, o += size) {
      chunks[i] = str.substr(o, size);
    }

    return chunks
  }

  setupEvents() {
    this.events.on('SmsBroadcast:created', () => {
      Swal.fire(
        this.translate.instant('SMS Broadcast Created Successfully'),
        '',
        'info'
      );
      this.cancelCompose();
    });

    this.events.on('SmsBroadcast:updated', () => {
      Swal.close();
      this.cancelCompose();
    });
  }

  loadBroadcastLists(page = 1, limit = 10) {
    const smsAccount = this.smsAccountService.getOrganisationAccount();
    const sub = this.broadcastListService.getAll({
      module_sms_account_id: smsAccount.id,
      page, limit, sort: 'name:asc'
    }).subscribe({
      next: (broadcastLists) => this.broadcastLists = broadcastLists,
      error: () => {},
      complete: () => {}
    });

    this.subscriptions.push(sub);
  }

  loadMembershipCategories() {
    const sub = this.categoryService.getAll({ limit: 1000 }).subscribe();
    this.subscriptions.push(sub);
  }

  cancelCompose() {
    this.isEditMode = false;
    this.cancel.emit();
    this.modalRef?.close();
  }

  show() {
    if (!this.isEditMode) {
      this.saveBtnText = "Send Broadcast";
      this.setupBroadcastForm();
    }

    this.modalRef = this.modalService.open(this.composerModal(), { size: 'xl'});
  }

  onSubmit(e: Event) {
    e.preventDefault();

    // Re-check: the chosen time may have slipped into the past while the form was open
    this.broadcastForm.updateValueAndValidity();

    if( !this.broadcastForm.valid ) {
      return;
    }

    const broadcast = new SmsBroadcast(this.smsBroadcastService.removeEmpty(this.broadcastForm.value));

    if( !broadcast.module_sms_broadcast_list_id && !broadcast.organisation_member_category_id ) {
      Swal.fire('List Required', 'Please select a broadcast or membership category', 'error');
      return;
    }

    broadcast.send_at = broadcast.send_at_date + ' ' + broadcast.send_at_time;
    broadcast.sent_offset = 0;
    broadcast.sent_pages = 0;
    broadcast.sent_count = 0;

    const params = { contain: ['sms_broadcast_list'].join() };

    if (broadcast.id) {
      Swal.fire(
        this.translate.instant('Updating SMS Broadcast'),
        this.translate.instant('Please wait') + '...',
        'info'
      );
      Swal.showLoading();

      return this.smsBroadcastService.update(broadcast, params);
    }

    Swal.fire(
      this.translate.instant('Creating SMS Broadcast'),
      this.translate.instant('Please wait') + '...',
      'info'
    );
    Swal.showLoading();

    this.smsBroadcastService.setPrepredItems(true);
    return this.smsBroadcastService.create(broadcast, params);
  }

  setBroadcast(broadcast: SmsBroadcast) {
    this.broadcast = broadcast;

    if( broadcast ) {
      this.isEditMode = true;
      this.saveBtnText = "Save Changes";
      const sendAtValue = broadcast.send_at || [broadcast.send_at_date, broadcast.send_at_time].filter(Boolean).join(' ');
      const sendAt = moment(sendAtValue);

      const values = Object.assign({}, broadcast, {
        module_sms_broadcast_list_id: broadcast.module_sms_broadcast_list_id || null,
        organisation_member_category_id: broadcast.organisation_member_category_id || null,
        message: (broadcast as any).message || '',
        send_at_date: sendAt.isValid() ? sendAt.format('YYYY-MM-DD') : (broadcast.send_at_date || ''),
        send_at_time: sendAt.isValid() ? sendAt.format('HH:mm') : (broadcast.send_at_time || '')
      });

      this.setupBroadcastForm(values);
    }
  }

  getMinDateToSchedule() {
    return moment().format('YYYY-MM-DD');
  }

  /**
   * The time input can only be bounded when today is selected; for future
   * dates any time is fine.
   */
  getMinTimeToSchedule() {
    const date = this.broadcastForm?.value.send_at_date;
    return date === this.getMinDateToSchedule() ? moment().format('HH:mm') : null;
  }

  /**
   * Group validator: the combined date + time must not be earlier than the
   * current minute. Native `min` attributes don't stop typed values.
   */
  sendAtNotInPast = (group: AbstractControl): ValidationErrors | null => {
    const { send_at_date, send_at_time } = group.value || {};

    if (!send_at_date || !send_at_time) {
      return null; // handled by the required validators
    }

    const sendAt = moment(`${send_at_date} ${send_at_time}`, 'YYYY-MM-DD HH:mm');

    return sendAt.isValid() && sendAt.isBefore(moment().startOf('minute')) ? { sendAtInPast: true } : null;
  };
}
