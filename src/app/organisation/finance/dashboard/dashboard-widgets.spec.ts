import { FINANCE_WIDGETS, mergeWidgetPrefs } from './dashboard-widgets';

describe('mergeWidgetPrefs', () => {
  const defaults = FINANCE_WIDGETS.map(w => ({ id: w.id, visible: true }));

  it('returns defaults for null, undefined and garbage', () => {
    expect(mergeWidgetPrefs(null)).toEqual(defaults);
    expect(mergeWidgetPrefs(undefined)).toEqual(defaults);
    expect(mergeWidgetPrefs('garbage')).toEqual(defaults);
  });

  it('keeps saved order and visibility', () => {
    const r = mergeWidgetPrefs([{ id: 'account-balances', visible: false }, { id: 'income-trend', visible: true }]);
    expect(r[0]).toEqual({ id: 'account-balances', visible: false });
    expect(r[1]).toEqual({ id: 'income-trend', visible: true });
    expect(r.length).toBe(FINANCE_WIDGETS.length);
  });

  it('drops unknown ids', () => {
    const r = mergeWidgetPrefs([{ id: 'nope', visible: true }]);
    expect(r).toEqual(defaults);
  });

  it('appends missing registry ids as visible', () => {
    const r = mergeWidgetPrefs([{ id: 'income-trend', visible: false }]);
    expect(r.length).toBe(FINANCE_WIDGETS.length);
    expect(r[0].visible).toBe(false);
    expect(r.slice(1).every(p => p.visible)).toBe(true);
  });

  it('keeps duplicate ids only once', () => {
    const r = mergeWidgetPrefs([{ id: 'income-trend', visible: false }, { id: 'income-trend', visible: true }]);
    expect(r.filter(p => p.id === 'income-trend').length).toBe(1);
    expect(r[0].visible).toBe(false);
  });
});
