import { AppModel } from './app.model';
import { Currency } from './currency';
import { ExpenseAccount } from './expense-account';
import { ExpenseRequest } from './expense-request';
import { ExpenseType } from './expense-type';
import { OrganisationFileImport } from './organisation-file-import';
import { OrganisationMember } from './organisation-member';

export class Expense extends AppModel {

  public organisation_id!: number;
  public expense_type_id!: number;
  public payment_voucher_id!: number | null;
  public expense_request_id!: number | null;
  public organisation_member_id!: number | null;
  public description!: string;
  public account_id!: number;
  public cheque_number!: string;
  public transaction_dt!: string;
  public transaction_type!: 'Debit' | 'Credit' | string;
  public amount!: number;
  public currency_id!: number;
  public organisation_file_import_id!: number | null;
  public active!: boolean;

  public _expense_type!: ExpenseType | null;
  public _organisation_member!: OrganisationMember | null;
  public _account!: ExpenseAccount | null;
  public _currency!: Currency | null;
  public _organisation_file_import!: OrganisationFileImport | null;
  public _expense_request!: ExpenseRequest | null;

  constructor(data: object) {
    super(data);
  }

  set expense_type(value) {
    this._expense_type = value ? new ExpenseType(value) : null;
  }

  get expense_type(): ExpenseType | null {
    return this._expense_type;
  }

  set organisation_member(value) {
    this._organisation_member = value ? new OrganisationMember(value) : null;
  }

  get organisation_member(): OrganisationMember | null {
    return this._organisation_member;
  }

  set account(value) {
    this._account = value ? new ExpenseAccount(value) : null;
  }

  get account(): ExpenseAccount | null {
    return this._account;
  }

  set currency(value) {
    this._currency = value ? new Currency(value) : null;
  }

  get currency(): Currency | null {
    return this._currency;
  }

  set organisation_file_import(value) {
    this._organisation_file_import = value ? new OrganisationFileImport(value) : null;
  }

  get organisation_file_import(): OrganisationFileImport | null {
    return this._organisation_file_import;
  }

  set expense_request(value) {
    this._expense_request = value ? new ExpenseRequest(value) : null;
  }

  get expense_request(): ExpenseRequest | null {
    return this._expense_request;
  }
}