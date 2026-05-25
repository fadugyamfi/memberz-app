import { AppModel } from './app.model';
import { ExpenseAccount } from './expense-account';
import { MemberAccount } from './member-account';
import { Organisation } from './organisation';

export class ExpenseAccountBalance extends AppModel {

  public organisation_id!: number;
  public module_contribution_account_id!: number;
  public balance!: number;
  public balance_dt!: string;
  public member_account_id!: number;
  public deleted!: boolean;

  public _organisation!: Organisation | null;
  public _account!: ExpenseAccount | null;
  public _member_account!: MemberAccount | null;

  constructor(data: object) {
    super(data);
  }

  set organisation(value) {
    this._organisation = value ? new Organisation(value) : null;
  }

  get organisation(): Organisation | null {
    return this._organisation;
  }

  set account(value) {
    this._account = value ? new ExpenseAccount(value) : null;
  }

  get account(): ExpenseAccount | null {
    return this._account;
  }

  set member_account(value) {
    this._member_account = value ? new MemberAccount(value) : null;
  }

  get member_account(): MemberAccount | null {
    return this._member_account;
  }
}