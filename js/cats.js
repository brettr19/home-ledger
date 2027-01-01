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

// What belongs in each category. Shown as a pop-up when choosing a category.
export const DESC = {
  housing: 'Rent or mortgage, HOA, property tax, homeowner\'s insurance, repairs and maintenance.',
  utilities: 'Electric, gas, water and sewer, trash, solar or wind programs.',
  phone_internet: 'Cell phone plans and home internet.',
  groceries: 'Food from the store. (Tick Traveling for groceries bought on a trip.)',
  dining: 'Restaurants, coffee, takeout and snacks. (Tick Traveling for meals on a trip.)',
  transportation: 'Gas, charging, tolls, parking, rideshare, transit, car washes. (Tick Traveling for fuel, Supercharging, tolls and parking on a trip.)',
  vehicle: 'Car payment, car insurance, registration, repairs, tires, inspections.',
  insurance: 'Life insurance and other insurance that is not for the car or the home.',
  health: 'Doctor, pharmacy, dental, vision, gym. FEHB premiums come out of the annuity, so leave those out.',
  travel: 'Lodging, airfare, rental cars, cruises and tours.',
  entertainment: 'Concerts, movies, events, games and hobbies.',
  subscriptions: 'Anything that renews automatically: streaming, news, apps, cloud storage, memberships.',
  shopping: 'Clothes, household goods, online orders and gifts.',
  services: 'Haircuts, lawn care, cleaning, tax preparation and other paid help.',
  education: 'Tuition and school payments.',
  family: 'Money given to family members.',
  taxes: 'Estimated payments and tax due at filing.',
  'i:paycheck': 'Take-home pay from a job.',
  'i:pension': 'Monthly annuity deposits.',
  'i:supplement': 'FERS supplement payments.',
  'i:socsec': 'Social Security benefits.',
  'i:interest': 'Bank and savings interest.',
  'i:cashback': 'Card rewards and cash back.',
  'i:refunds': 'Refunds, returns and money paid back to you.',
  'i:side': 'Side income such as pet sitting or freelance work.',
  'i:other': 'Anything else that came in.',
  food_unsplit: 'Older history entered as one Food & Drink total.',
  unsorted: 'Older history: cash, Venmo and PayPal payments that were never sorted. Do not use for new entries.',
};
export const descOf = (type, id) => DESC[type === 'i' ? 'i:' + id : id] || '';
