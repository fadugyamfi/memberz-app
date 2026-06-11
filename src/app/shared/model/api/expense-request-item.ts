import { AppModel } from './app.model';
import { Currency } from './currency';
import { ExpenseRequest } from './expense-request';
import { Organisation } from './organisation';
import { ExpenseType } from './expense-type';

export class ExpenseRequestItem extends AppModel {

  public organisation_id!: number;
  public expense_request_id!: number;
  public expense_type_id!: number;
  public description!: string;
  public currency_id!: number;
  public quantity!: number;
  public unit_price!: number;
  public total!: number;

  public _organisation!: Organisation | null;
  public _expense_request!: ExpenseRequest | null;
  public _currency!: Currency | null;
  public _expense_type!: ExpenseType | null;

  constructor(data: object) {
    super(data);
  }

  set organisation(value) {
    this._organisation = value ? new Organisation(value) : null;
  }

  get organisation(): Organisation | null {
    return this._organisation;
  }

  set expense_request(value) {
    this._expense_request = value ? new ExpenseRequest(value) : null;
  }

  get expense_request(): ExpenseRequest | null {
    return this._expense_request;
  }

  set currency(value) {
    this._currency = value ? new Currency(value) : null;
  }

  get currency(): Currency | null {
    return this._currency;
  }

  set expense_type(value) {
    this._expense_type = value ? new ExpenseType(value) : null;
  }

  get expense_type(): ExpenseType | null {
    return this._expense_type;
  }
}