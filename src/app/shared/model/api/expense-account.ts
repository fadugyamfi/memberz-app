import { AppModel } from './app.model';
import { Bank } from './bank';
import { Country } from './country';
import { Currency } from './currency';
import { Organisation } from './organisation';

export class ExpenseAccount extends AppModel {

  public organisation_id!: number;
  public name!: string;
  public description!: string;
  public account_type!: 'Current' | 'Savings' | 'Investment' | 'Cash' | string;
  public bank_id!: number;
  public amount!: number;
  public currency_id!: number;
  public deleted!: boolean;

  public _organisation!: Organisation | null;
  public _country!: Country | null;
  public _bank!: Bank | null;
  public _currency!: Currency | null;

  constructor(data: object) {
    super(data);
  }

  set organisation(value) {
    this._organisation = value ? new Organisation(value) : null;
  }

  get organisation(): Organisation | null {
    return this._organisation;
  }

  set country(value) {
    this._country = value ? new Country(value) : null;
  }

  get country(): Country | null {
    return this._country;
  }

  set bank(value) {
    this._bank = value ? new Bank(value) : null;
  }

  get bank(): Bank | null {
    return this._bank;
  }

  set currency(value) {
    this._currency = value ? new Currency(value) : null;
  }

  get currency(): Currency | null {
    return this._currency;
  }
}