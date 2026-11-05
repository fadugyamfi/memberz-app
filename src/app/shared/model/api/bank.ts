
import { AppModel } from './app.model';

export type BankCategory = 'BANK' | 'TELCO' | 'RETAIL_MERCHANT';

export const BANK_CATEGORY_LABELS: Record<BankCategory, string> = {
  BANK: 'Banks',
  TELCO: 'Mobile Money',
  RETAIL_MERCHANT: 'Retail Merchants',
};

/** Groups banks for <optgroup>s in a fixed order, dropping empty groups. */
export function groupBanksByCategory(banks: Bank[]): { label: string; banks: Bank[] }[] {
  return (Object.keys(BANK_CATEGORY_LABELS) as BankCategory[])
    .map(cat => ({ label: BANK_CATEGORY_LABELS[cat], banks: banks.filter(b => (b.category ?? 'BANK') === cat) }))
    .filter(g => g.banks.length);
}

export class Bank extends AppModel {


  public name!: string;
  public short_code!: string;
  public category!: BankCategory;

  constructor(data: object) {
    super(data);
  }
}
