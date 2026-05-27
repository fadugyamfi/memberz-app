
import { AppModel } from './app.model';
import { OrganisationAccount } from './organisation-account';

export class SmsBroadcast extends AppModel {

  
  public sms_broadcast_list: any;
  public organisation_member_category: any;
  public _metadata: any;
  public send_at: any;
  public send_at_date: any;
  public send_at_time: any;
  public sent_offset = 0;
  public sent_pages = 0;
  public sent_count = 0;
  public _scheduler!: OrganisationAccount | null;
  public organisation_member_category_id!: number;
  public module_sms_broadcast_list_id!: number;

  constructor(data: object) {
    super(data);
  }

  get sentTo() {
    return this.sms_broadcast_list
      ? this.sms_broadcast_list.name
      : this.organisation_member_category
        ? this.organisation_member_category.name
        : 'Everyone';
  }

  set scheduled_by(value: object) {
    this._scheduler = value ? new OrganisationAccount(value) : null;
  }

  get scheduler(): OrganisationAccount | null {
    return this._scheduler;
  }

  set metadata(value: any) {
    if (!value) {
      this._metadata = null;
      return;
    }

    if (typeof value === 'string') {
      try {
        this._metadata = JSON.parse(value);
      } catch (error) {
        this._metadata = null;
      }
      return;
    }

    this._metadata = value;
  }

  get metadata(): any {
    return this._metadata;
  }

  get sendAttempt(): any {
    return this.metadata?.send_attempt || null;
  }

  get sendAttemptFailed(): boolean {
    return this.sendAttempt?.status === 'failed';
  }

  get sendAttemptBlocked(): boolean {
    return this.sendAttempt?.status === 'blocked';
  }

  get sendAttemptFailureReason(): string {
    return this.sendAttemptFailed && this.sendAttempt?.reason
      ? this.sendAttempt.reason
      : '';
  }

  get sendAttemptBlockedReason(): string {
    return this.sendAttemptBlocked && this.sendAttempt?.reason
      ? this.sendAttempt.reason
      : '';
  }

  get sendAttemptCount(): number {
    return this.sendAttempt?.attempts || 0;
  }
}
