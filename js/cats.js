// Category lists. "legacy" categories only appear in imported history, never in the entry form.
export const EXP_GROUPS = [
  ['Home', [['housing','Housing'],['utilities','Utilities'],['phone_internet','Phone & Internet']]],
  ['Food & Drink', [['groceries','Groceries'],['dining','Dining & Snacks']]],
  ['Getting Around', [['transportation','Transportation'],['vehicle','Vehicle Costs']]],
  ['Insurance & Health', [['insurance','Insurance'],['health','Health & Wellness']]],
  ['Lifestyle', [['travel','Travel'],['entertainment','Entertainment'],['subscriptions','Subscriptions'],['shopping','Shopping'],['gifts','Gifts'],['services','Services']]],
  ['People & Money', [['education','Education'],['family','Family Support'],['taxes','Federal/State Taxes (due Apr. 15th)']]],
];
export const LEGACY_EXP = { groups: { food_unsplit: 'Food & Drink', shopping_unsplit: 'Lifestyle', unsorted: 'Other / Unsorted' },
  names: { food_unsplit: 'Food & Drink (before split)', shopping_unsplit: 'Shopping & Gifts (before split)', unsorted: 'Cash / Venmo / PayPal (older, unsorted)' } };
export const INCOME = [['paycheck','Paycheck'],['pension','Pension'],['supplement','FERS Supplement'],['socsec','Social Security'],
  ['interest','Interest'],['cashback','Cash Back'],['refunds','Refunds & Reimbursements'],['side','Side Income'],['other','Other']];
export const PAY = [['card','Credit card'],['checking','Checking / debit'],['cash','Cash'],['applecash','Apple Cash'],['venmo','Venmo'],['paypal','PayPal'],['other','Other']];

export const NAME = {}, GROUP = {};
for (const [g, list] of EXP_GROUPS) for (const [id, nm] of list) { NAME[id] = nm; GROUP[id] = g; }
for (const [id, nm] of INCOME) NAME['i:' + id] = nm;
Object.assign(NAME, LEGACY_EXP.names); Object.assign(GROUP, LEGACY_EXP.groups);
export const expOrder = () => [...EXP_GROUPS.flatMap(([, l]) => l.map(x => x[0])), 'food_unsplit', 'shopping_unsplit', 'unsorted'];
export const catName = (type, id) => type === 'i' ? (NAME['i:' + id] || id) : (NAME[id] || id);
export const groupOf = id => GROUP[id] || 'Other / Unsorted';

// What belongs in each category. Shown as a pop-up when choosing a category.
export const DESC = {
  housing: 'Rent or mortgage, HOA, real estate tax, homeowner\'s insurance, repairs and maintenance, pest control.',
  utilities: 'Electric, gas, water and sewer, trash, solar or wind programs.',
  phone_internet: 'Cell phone plans and home internet.',
  groceries: 'Food from the store. (Tick Traveling for groceries bought on a trip.)',
  dining: 'Restaurants, coffee, takeout and snacks. (Tick Traveling for meals on a trip.)',
  transportation: 'Gas, charging, tolls, parking, rideshare, transit, car washes. (Tick Traveling for fuel, Supercharging, tolls and parking on a trip.)',
  vehicle: 'Car payment, car insurance, registration, repairs, tires, inspections, and Missouri personal property tax on cars, boats, motorcycles and similar.',
  insurance: 'Life insurance and other insurance that is not for the car or the home.',
  health: 'Doctor, pharmacy, dental, vision, gym.',
  travel: 'Lodging, airfare, rental cars, cruises and tours. (No need to tick Traveling here, since this category is already all travel.)',
  entertainment: 'Concerts, movies, events, games and hobbies. (Tick Traveling for things you do on a trip.)',
  subscriptions: 'Anything that renews automatically: streaming, news, apps, cloud storage, memberships.',
  shopping: 'Clothes, household goods, electronics and online orders for yourselves or the home. Presents go under Gifts.',
  gifts: 'Presents, cards and flowers for birthdays, holidays, weddings and other occasions. Money you hand to family goes under Family Support.',
  services: 'Haircuts, lawn care, tax preparation and other paid help.',
  education: 'Tuition and school payments.',
  family: 'Money given to family members. (Not gifts.)',
  taxes: 'Federal and state income tax paid with your return or as estimated payments. Other taxes go in their own categories.',
  'i:paycheck': 'Take-home pay from a job.',
  'i:pension': 'Monthly annuity deposits.',
  'i:supplement': 'FERS supplement payments.',
  'i:socsec': 'Social Security benefits.',
  'i:interest': 'Bank and savings interest.',
  'i:cashback': 'Card rewards and cash back.',
  'i:refunds': 'Refunds, returns and money paid back to you.',
  'i:side': 'Side income such as pet sitting or freelance work.',
  'i:other': 'Anything else that came in.',
  shopping_unsplit: 'Older history entered as one Shopping & Gifts total.',
  food_unsplit: 'Older history entered as one Food & Drink total.',
  unsorted: 'Older history: cash, Venmo and PayPal payments that were never sorted. Do not use for new entries.',
};
export const descOf = (type, id) => DESC[type === 'i' ? 'i:' + id : id] || '';

export const FLAG_TIP = {
  one: 'Tick for things that will not repeat: a car payoff, a big repair, a house sale cost, a one-off gift or family payment. One-time items are left out of the everyday average the Plan uses.',
  tr: 'Tick for food, gas, parking, tolls and entertainment bought while on a trip. Not needed for the Travel category, which is already all travel. Later this helps set how much of each category counts as travel.',
};
