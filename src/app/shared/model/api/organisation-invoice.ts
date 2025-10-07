
import { AppModel } from './app.model';
import { OrganisationInvoiceItem } from './organisation-invoice-item';
import { TransactionType } from './transaction-type';
import { Currency } from './currency';

export class OrganisationInvoice extends AppModel {

  
  public invoice_no!: string;
  public total_due!: number;
  public currency_id!: number;
  public due_date!: string;
  public paid!: boolean;
  public organisation_id!: number;
  public notes!: string;
  public _currency!: Currency | null;
  public _transaction_type!: TransactionType | null;
  public _organisation_invoice_items!: OrganisationInvoiceItem[] | null;

  constructor(data: object) {
    super(data);
  }

  set organisation_invoice_items(value) {
    this._organisation_invoice_items = value ? value.map(item => new OrganisationInvoiceItem(item)) : null;
  }

  get organisation_invoice_items(): OrganisationInvoiceItem[] | null {
    return this._organisation_invoice_items;
  }

  set transaction_type(value) {
    this._transaction_type = value ? new TransactionType(value) : null;
  }

  get transaction_type(): TransactionType | null {
    return this._transaction_type;
  }

  set currency(value) {
    this._currency = value ? new Currency(value) : null;
  }

  get currency(): Currency | null {
    return this._currency;
  }
}
