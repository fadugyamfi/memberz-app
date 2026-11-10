export interface FinanceWidgetPref { id: string; visible: boolean; colSize?: string; }

export const FINANCE_WIDGETS: readonly { id: string; title: string; colSize?: string }[] = [
  { id: 'income-vs-expenditure',      title: 'Income vs Expenditure', colSize: 'col-xl-8' },         // app-finance-income-vs-expenditure
  { id: 'account-balances',           title: 'Account Balances', colSize: 'col-xl-4' },              // app-finance-account-balances
  { id: 'income-trend',               title: 'Income Trend' },                  // app-finance-trend
  { id: 'expense-trend',              title: 'Expenditure Trend' },             // app-finance-expense-trend
  { id: 'income-category-breakdown',  title: 'Income Breakdown by Category' },  // app-finance-category-breakdown
  { id: 'expense-category-breakdown', title: 'Expense Breakdown by Category' }, // app-finance-expense-category-breakdown
  { id: 'income-totals-by-category',  title: 'Income Totals by Category' },     // app-finance-totals-by-category
  { id: 'income-weekly-breakdown',    title: 'Weekly Income Breakdown' },       // app-finance-weekly-breakdown
] as const;

/**
 * Saved order and visibility win; unknown ids are dropped;
 * widgets added to the registry after the save are appended visible.
 */
export function mergeWidgetPrefs(saved: unknown): FinanceWidgetPref[] {
  const known = new Set<string>(FINANCE_WIDGETS.map(w => w.id));
  const seen = new Set<string>();
  const result: FinanceWidgetPref[] = [];

  if (Array.isArray(saved)) {
    for (const p of saved) {
      if (p && known.has(p.id) && !seen.has(p.id)) {
        seen.add(p.id);
        result.push({ id: p.id, visible: !!p.visible, colSize: p.colSize });
      }
    }
  }

  for (const w of FINANCE_WIDGETS) {
    if (!seen.has(w.id)) {
      result.push({ id: w.id, visible: true, colSize: w.colSize });
    }
  }

  return result;
}
