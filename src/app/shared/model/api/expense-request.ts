import { AppModel } from './app.model';
import { Currency } from './currency';
import { Organisation } from './organisation';
import { OrganisationMember } from './organisation-member';

export class ExpenseRequest extends AppModel {

  public organisation_id!: number;
  public voucher_no!: string;
  public request_dt!: string;
  public currency_id!: number;
  public amount!: number;
  public requested_by_id!: number | null;
  public approved_by_id!: number | null;
  public approved_at!: string | null;
  public requested_by!: string | null;
  public approved_by!: string | null;
  public rejected_at!: string | null;
  public notes!: string | null;

  public _organisation!: Organisation | null;
  public _currency!: Currency | null;
  public _requester!: OrganisationMember | null;
  public _approver!: OrganisationMember | null;

  constructor(data: object) {
    super(data);
  }

  set organisation(value) {
    this._organisation = value ? new Organisation(value) : null;
  }

  get organisation(): Organisation | null {
    return this._organisation;
  }

  set currency(value) {
    this._currency = value ? new Currency(value) : null;
  }

  get currency(): Currency | null {
    return this._currency;
  }

  set requester(value) {
    this._requester = value ? new OrganisationMember(value) : null;
  }

  get requester(): OrganisationMember | null {
    return this._requester;
  }

  set approver(value) {
    this._approver = value ? new OrganisationMember(value) : null;
  }

  get approver(): OrganisationMember | null {
    return this._approver;
  }
}