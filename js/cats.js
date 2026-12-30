// Category lists. "legacy" categories only appear in imported history, never in the entry form.
export const EXP_GROUPS = [
  ['Home', [['housing','Housing'],['utilities','Utilities'],['phone_internet','Phone & Internet']]],
  ['Food & Drink', [['groceries','Groceries'],['dining','Dining & Snacks']]],
  ['Getting Around', [['transportation','Transportation'],['vehicle','Vehicle Costs']]],
  ['Insurance & Health', [['insurance','Insurance'],['health','Health & Wellness']]],
  ['Lifestyle', [['travel','Travel'],['entertainment','Entertainment'],['subscriptions','Subscriptions'],['shopping','Shopping & Gifts'],['services','Services']]],
  ['People & Money', [['education','Education'],['family','Family Support'],['taxes','Taxes']]],
];
export const LEGACY_EXP = { groups: { food_unsplit: 'Food & Drink', unsorted: 'Other / Unsorted' },
  names: { food_unsplit: 'Food & Drink (before split)', unsorted: 'Cash / Venmo / PayPal (older, unsorted)' } };
export const INCOME = [['paycheck','Paycheck'],['pension','Pension'],['supplement','FERS Supplement'],['socsec','Social Security'],
  ['interest','Interest'],['cashback','Cash Back'],['refunds','Refunds & Reimbursements'],['side','Side Income'],['other','Other']];
export const PAY = [['card','Credit card'],['checking','Checking / debit'],['cash','Cash'],['venmo','Venmo'],['paypal','PayPal'],['other','Other']];

export const NAME = {}, GROUP = {};
for (const [g, list] of EXP_GROUPS) for (const [id, nm] of list) { NAME[id] = nm; GROUP[id] = g; }
for (const [id, nm] of INCOME) NAME['i:' + id] = nm;
Object.assign(NAME, LEGACY_EXP.names); Object.assign(GROUP, LEGACY_EXP.groups);
export const expOrder = () => [...EXP_GROUPS.flatMap(([, l]) => l.map(x => x[0])), 'food_unsplit', 'unsorted'];
export const catName = (type, id) => type === 'i' ? (NAME['i:' + id] || id) : (NAME[id] || id);
export const groupOf = id => GROUP[id] || 'Other / Unsorted';
