// Hover notes. After each screen draws, labels and column headings that have an entry below get a dotted underline
// and a small pop-up that explains them. Nothing here holds personal numbers; it is all plain explanation.

const ALL = {
  'include one-time items': 'Also count the entries you ticked One-time. They are off by default so one big payment does not hide your normal spending.',
};

const T = {
  month: {
    'income': 'Everything that came in this month: pay, pension, interest, refunds.',
    'spent': 'Everything you spent this month. Entries ticked One-time are left out and shown in the next box.',
    'left over': 'Income minus spending for the month.',
    'one-time items': 'Entries you ticked One-time, such as a car payoff or a big repair. They are kept out of your everyday totals.',
    'copy bills from last month': 'Copies last month\'s regular bills into this month so you do not retype them. You can change the amounts after.',
    'date': 'The day the money left your account, or the day of the card purchase.',
    'type': 'Expense is money going out. Income is money coming in.',
    'amount': 'Enter the amount as a positive number. The Type decides whether it counts as spending or income.',
    'payee or bill': 'Who you paid, such as Ameren or Costco. It feeds the By payee screen, and the app remembers the category next time.',
    'paid with': 'How you paid. Enter card purchases by purchase date. Do not enter the card bill payment itself, or the spending is counted twice.',
    'note': 'Anything that helps later, such as "December service". Notes are searchable.',
  },
  dashboard: {
    'outcome': 'Whether the money lasts to the age you chose for the plan.',
    'lowest balance on the way': 'The smallest total savings you will have in any year. If this is close to zero, the plan is tight.',
    'is the plan resting on real numbers?': 'The health check lists inputs that are missing or doubtful. Fix these before trusting the results.',
    'stress tests': 'Reruns your plan with things going wrong, to see whether the money still lasts.',
    'if this happens': 'The bad-luck situation being tested.',
    'lowest balance': 'The smallest total savings in any year under that situation.',
    'result': 'Whether every year is funded under that situation.',
    'as planned': 'Your plan with no surprises.',
    'stock market falls 20% then 10% in the first two years': 'A bad start to retirement, when you are withdrawing. Early losses hurt far more than the same losses later.',
    'returns 2 points lower every year, inflation 1.5 points higher': 'Weaker growth and higher prices every year at once.',
    'spending 20% higher than planned': 'What happens if everyday spending runs a fifth above the plan.',
    'travel 40% higher than planned': 'What happens if travel costs 40% more than the travel budget.',
    'travel 40% lower than planned': 'What happens if you travel 40% less than the travel budget.',
    'lives to 100': 'The plan runs to age 100 instead of the age you chose.',
    'when money is needed, take it first from': 'The order the plan uses to pay for spending your income does not cover.',
    'move tsp / ira money into roth before required withdrawals begin': 'Roth conversions. You pay tax now, at low rates, so the money grows tax-free and avoids higher rates later. The choice sets how high a tax bracket to fill.',
    'coming in': 'Money arriving this year from pensions, Social Security and wages.',
    'going out': 'What you spend this year.',
    'total income': 'All income for the year before taxes are paid.',
    'everyday living': 'Normal spending without travel, grown each year for inflation.',
    'travel': 'The travel budget for the year, grown for inflation.',
    'medicare part b': 'The Part B premium, plus any income surcharge, once Medicare starts.',
    'total spending': 'Everyday living, travel, Medicare, planned costs and taxes for the year.',
    'cash': 'Savings and checking. Spent first in most withdrawal orders.',
    'taxable accounts': 'Ordinary brokerage accounts. Only the gain is taxed when you sell, so they are usually used before tax-deferred money.',
    'tsp / ira': 'Tax-deferred money. Everything taken out is taxed as income, and withdrawals become required at the RMD age.',
    'roth': 'Tax-free money with no required withdrawals. Usually used last.',
    'source': 'Where the year\'s gap is filled from.',
    'the plan takes': 'What the plan draws from each account type to cover the gap.',
    'you choose': 'Type your own amount to override what the plan takes for that year.',
    'recommended order of withdrawals': 'The order that leaves the most after tax over the whole plan, out of the strategies compared below.',
    'use this strategy': 'Sets the withdrawal order and Roth conversion choice in the plan to the recommendation.',
    'strategy': 'The order accounts are used, and how much is moved to Roth.',
    'keeps after tax': 'What is left at the end of the plan, after taxes, under that strategy.',
    'federal tax over the plan (est.)': 'A rough total of the federal tax paid across all plan years.',
    'biggest required withdrawal': 'The largest forced withdrawal from tax-deferred accounts in any year. Big ones push you into higher brackets.',
    'moved to roth': 'The total converted from TSP or IRA to Roth under that strategy.',
    'where the money is, year by year': 'Balances of each account type at the start of each year.',
    'your ledger, average month': 'Your real entries from the ledger, averaged per month.',
    'guaranteed income': 'Pension, supplement and Social Security across all the plan years.',
    'taken from savings': 'Everything the plan withdraws from savings to cover spending and tax.',
    'required withdrawals (rmd)': 'Minimums the IRS forces out of tax-deferred accounts each year once you reach the required age.',
  },
  inputs: {
    'inflation': 'How fast prices rise. Spending, travel, costs and tax thresholds all grow at this rate. Many planners use 2.5% to 3%.',
    'investment growth': 'Yearly growth of your investments in the early years. Use a number you would be comfortable being wrong about.',
    'growth once more conservative': 'Yearly growth after the switch age, when many people hold steadier investments.',
    'switch to conservative at age': 'The age, for the older of you, when growth changes to the lower rate.',
    'travel budget': 'What trips cost per year in today\'s dollars. Travel in the ledger is taken out of everyday spending so it is not counted twice.',
    'medicare part b': 'The standard monthly Part B premium. The higher-income surcharge is added by the app.',
    'health insurance increase': 'How fast health and Medicare premiums rise each year. They have risen faster than prices.',
    'growth and inflation': 'How fast prices rise and how fast your money grows.',
    'costs': 'Health insurance, Medicare and travel.',
    'cash and savings growth': 'What your savings, money market and checking accounts earn per year. It is much lower than the stock-market rate, and the interest is taxed every year. A high-yield savings account pays about 3% to 4%; plain checking pays close to nothing.',
    'taxable accounts: yearly income': 'Dividends and interest that brokerage accounts pay out. They are taxed every year whether or not you spend them.',
    'brett pays this share of travel': 'Brett\'s share of travel costs. Julie pays the rest.',
    'or split by income': 'Shares travel in proportion to what each person brings in today: take-home pension, supplement, Social Security, pay, and pay put into the TSP.',
    'fill in from income': 'Sets the travel share from the income split. You can still type your own percent afterward.',
    'or split by savings': 'Shares travel in proportion to each person\'s savings.',
    'fill in from savings': 'Sets the split from each person\'s share of total account balances.',
    'groceries and dining out': 'The share of food spending counted as travel. Groceries and dining are combined.',
    'entertainment': 'The share of entertainment spending counted as travel.',
    'transportation (gas, charging, tolls)': 'The share of transportation counted as travel. Home charging is cheap; tolls, parking and trip fuel are mostly travel.',
    'first year of the plan': 'Move this forward each January so the plan starts from this year\'s balances.',
    'date of birth': 'Sets ages, full retirement age and when required withdrawals begin.',
    'retirement date': 'When work pay stops and the pension begins.',
    'status of these numbers': 'Estimate until the retirement office confirms the figures, then Final.',
    'plan through age': 'The age the plan runs to. Pick a long one, since outliving the plan is the risk.',
    'age required withdrawals begin': 'When the IRS forces withdrawals from TSP and IRA money. 73 if born 1951 to 1959, 75 if born 1960 or later.',
    'gross pension': 'Your monthly FERS annuity before premiums and withholding, from your OPM statement.',
    'health insurance (fehb)': 'Your monthly health premium taken from the annuity.',
    'dental and vision': 'Monthly dental and vision premiums taken from the annuity.',
    'tax withheld': 'Federal tax taken out of each annuity payment.',
    'life insurance (fegli)': 'Monthly life insurance premium taken from the annuity.',
    'net pension per month': 'The pension after premiums and tax withholding. It is calculated for you.',
    'gross supplement': 'The monthly FERS supplement before tax. It is paid from retirement until 62.',
    'tax rate': 'A rough tax rate on this income. The plan also calculates tax for the whole year separately.',
    'starts': 'The first month this payment begins.',
    'ends': 'The last month this payment is paid.',
    'net supplement per month': 'The supplement after tax. It is calculated for you.',
    'amount if claimed at 62': 'Monthly benefit at 62 from your Social Security statement.',
    'amount at full retirement age': 'Monthly benefit at full retirement age (67 if born in 1960 or later) from your statement.',
    'amount at 70': 'Monthly benefit at 70 from your statement. It is the highest you can get.',
    'net social security per month': 'Social Security after the rough tax rate. It is calculated for you.',
    'everyday spending per month': 'Normal monthly spending without travel. Used until the ledger has 12 months.',
    'plan everyday spending from': 'Choose the typed number, or let the plan follow your ledger once it has a full year.',
    'your ledger says': 'What your own entries average to, excluding one-time items.',
    'use this': 'Copies the ledger average into the typed spending number.',
    'start counting the ledger from': 'Months before this are ignored. Use it to skip months from before your retired life began.',
    'how everyday spending is worked out': 'Shows which months and categories count, and how much of each is removed as travel.',
    'category': 'The ledger category.',
    'a month': 'The average per month in that category.',
    'everyday': 'What is left after the travel share is removed.',
    'owner': 'Whose account it is.',
    'account': 'A name you will recognize.',
    'kind': 'Cash, taxable, tax-deferred (TSP or traditional IRA) or Roth. The kind decides how it is taxed and the order it is used.',
    'balance': 'What it holds. Update at least once a year.',
    'roth part': 'For a TSP, how much of the balance is Roth money.',
    'growth rate': 'Optional. Leave blank to use the plan\'s rate for this kind of account. Fill in a yearly percent for an account that earns something different, such as an annuity or a savings account. It stays fixed: it does not drop at the switch age and a market crash does not touch it.',
    'balance as of': 'The date the balance was true. Old dates trigger a reminder.',
    'whose': 'Whose income it is.',
    'what': 'A short name, such as a job or pet sitting.',
    'per month': 'The monthly amount. Take-home if tax is taken out, before tax if not.',
    'tax taken out': 'Tick for a paycheck with tax already withheld. Leave unticked for self-employed income; the plan then pays tax on it.',
    '+ add account': 'Adds another row for an account.',
    '+ add savings': 'Adds a row for pay that goes into a TSP or IRA.',
    '+ add income': 'Adds a paycheck or side income.',
    '+ add a cost': 'Adds a planned one-time or repeating cost, such as a car or a home project.',
    'payroll savings into tsp or ira': 'Money taken out of your paycheck and put into a retirement account. Your take-home pay is already after it.',
    'goes into': 'Roth grows and comes out tax free. Traditional is pre-tax and is taxed when you take it out.',
    'wages and side income': 'Pay you still earn or expect to earn, such as a job in retirement or pet sitting.',
    'one-time costs you\'re planning': 'Things that will happen once or every few years, such as a car or a home project. They grow with inflation.',
    'accounts': 'Every account the plan can draw from, with its balance and type.',
    'assumptions for the whole plan': 'Settings that apply to both of you.',
    'yearly checklist': 'Short yearly tasks that keep the plan accurate.',
  },
  projection: {
    'income': 'Show the income columns.',
    'spending': 'Show the spending columns.',
    'where withdrawals come from': 'Show how much comes from each account type.',
    'account balances': 'Show the balance of each account type.',
    'year': 'The plan year.',
    'age': 'Age during that year.',
    'pension': 'Your FERS annuity for the year.',
    'supplement': 'The FERS supplement, which runs until 62.',
    'social security': 'Social Security received in the year, in that year\'s dollars.',
    'wages': 'Pay and side income for the year.',
    'medicare b': 'The Part B premium for the year, net of any surcharge.',
    'medicare surcharge': 'The extra Part B cost when income two years earlier was above the limit.',
    'total coming in': 'Income plus everything taken out of savings that year, not counting money moved into Roth. Compare it with Spending.',
    'income sources': 'Where this year\'s income comes from: pension, supplement, Social Security and wages.',
    'spending breakdown': 'What this year\'s spending is made of.',
    'short by': 'Spending that income does not cover. It is taken from savings.',
    'rmd': 'The required minimum withdrawal from tax-deferred accounts.',
    'cash': 'In the balance columns: what cash hold at the END of that year, after a full year of growth and that year\'s withdrawals and conversions. In the withdrawal columns: what was taken out that year.',
    'taxable': 'In the balance columns: what taxable accounts hold at the END of that year, after a full year of growth and that year\'s withdrawals and conversions. In the withdrawal columns: what was taken out that year.',
    'tsp / ira': 'In the balance columns: what tax-deferred accounts hold at the END of that year, after a full year of growth and that year\'s withdrawals and conversions. In the withdrawal columns: what was taken out that year.',
    'roth': 'In the balance columns: what Roth accounts hold at the END of that year, after a full year of growth and that year\'s withdrawals and conversions. In the withdrawal columns: what was taken out that year.',
    'total': 'All account types together, at the end of the year.',
    'unfunded': 'Spending the plan could not pay. This should be empty in every year.',
  },
  withdrawals: {
    'key ages': 'Ages where a rule changes.',
    'milestone': 'The rule or event.',
    'penalty-free withdrawals from tsp / ira (age 59½)': 'At 59½ you can take money from IRAs and most retirement accounts without the 10% early penalty.',
    'earliest social security (62)': 'The earliest age you can claim Social Security, at a permanently reduced amount.',
    'medicare (65)': 'When Medicare eligibility begins.',
    'full retirement age (social security)': 'The age you get 100% of your benefit. It is 67 if you were born in 1960 or later.',
    'latest useful social security start (70)': 'Waiting past 70 adds nothing.',
    'required withdrawals begin': 'When the IRS forces withdrawals from tax-deferred accounts.',
    'withdrawal log': 'A record of money you actually took out. It does not change the balances in the plan.',
    'from account': 'The account the money came out of.',
    'the plan\'s withdrawals, year by year': 'What the plan takes each year, by account type.',
    'spending beyond income': 'What income does not cover.',
    'required minimums': 'Forced withdrawals from tax-deferred accounts.',
    'from cash': 'Taken from savings and checking.',
    'from taxable': 'Taken from brokerage accounts.',
    'from tsp / ira': 'Taken from tax-deferred accounts.',
    'from roth': 'Taken from Roth accounts.',
  },
  ss: {
    'claim at': 'The age you start Social Security.',
    'starts': 'The month the first payment is paid.',
    'monthly, in today\'s dollars': 'The monthly benefit at that claim age. It is raised each year for inflation.',
    'total received by 90': 'All Social Security you would collect up to age 90.',
    'lowest balance': 'The smallest total savings in any year if you claim then.',
    'use age 69 in the plan': 'Sets the plan\'s Social Security start date to the best age shown.',
    'extra medical cost a year without part b': 'Your estimate of extra yearly medical cost if you skip Part B. It matters for the Part B comparison.',
    'start part b': 'When you enroll. Each full year of delay adds 10% to the premium for life.',
    'premiums and late penalty paid': 'All Part B premiums, plus the late penalty, over the plan.',
    'compared with at 65': 'How much more or less you pay than if you enrolled at 65.',
    'never': 'You skip Part B. You then carry the extra medical costs yourself.',
    'use "never" in the plan': 'Sets the plan to skip Part B.',
  },
  roth: {
    'tax numbers used here': 'The tax figures the conversion advice is based on. They are for the year shown.',
    'standard deduction': 'The amount of income not taxed at all.',
    'top of the 22% bracket': 'Income above this is taxed at a higher rate.',
    'those figures are for': 'The tax year the figures come from.',
    'year': 'The conversion year.',
    'age': 'Your age in that year.',
    'taxable income before conversion': 'Income after the standard deduction, before converting anything.',
    'tax rate now': 'The bracket your next dollar falls in before converting.',
    'room under the limit': 'How much more income fits before the next bracket.',
    'recommendation': 'The amount the plan suggests converting that year.',
    'tax on it': 'The federal and Missouri tax on the conversion.',
    'why': 'The reason for the recommendation.',
    'recommended in total': 'The total suggested for conversion across the years.',
    'estimated tax on it': 'A rough total of the tax on all conversions.',
  },
  settings: {
    'who is using this computer?': 'Entries you add are filed under this person.',
    'export ledger (csv)': 'Downloads every ledger entry as a spreadsheet file.',
    'back up the plan (file)': 'Saves a copy of your plan inputs as a file.',
    'clear this device\'s copy': 'Removes the data stored in this browser. It stays in your private repository.',
    'github username': 'The account that owns your private data repository.',
    'data repository (must be private)': 'Where your finance files are stored. The app refuses to sync if it is public.',
    'branch': 'Usually main.',
    'access token': 'The key that lets this device read and write the repository. Keep it private.',
    'save & connect': 'Tests the connection and starts syncing.',
    'sync now': 'Sends your changes and fetches anyone else\'s.',
  },
};
T.reconcile = {
  'statement total spent': 'The total purchases or payments on the statement for this month. Leave out card payments and transfers between your own accounts.',
  'statement money in': 'Refunds, rewards or deposits on the statement. Income you entered in the ledger counts here.',
  'mark reconciled': 'Marks this account as checked for the month. You can reopen it if you need to change something.',
  'reopen this month': 'Removes the reconciled mark so you can keep working on it.',
  'date': 'The entry date in the ledger.', 'payee or bill': 'Who the entry was paid to.', 'category': 'The ledger category.', 'amount': 'The amount in the ledger.',
};
T.year = T.payee = {};

// Labels that change with the data.
const RULES = [
  [/savings & investments today$/, 'All your cash, taxable, TSP / IRA and Roth balances added up, as of the dates you entered.'],
  [/^in \d{4}$/, 'What is left at the end of the plan, in that year\'s dollars rather than today\'s.'],
  [/ pension$/, 'Your FERS annuity for the year.'],
  [/ fers supplement$/, 'The FERS supplement, paid until 62.'],
  [/^short by /, 'Income does not cover spending this year. The difference comes from savings.'],
  [/^brett: years worth converting$|^julie: years worth converting$/, 'Years where converting to Roth looks worthwhile.'],
];

let tip, tab = () => '';
const ownText = el => [...el.childNodes].find(x => x.nodeType === 3 && x.textContent.trim()) || null;
export function decorate(root) {
  const t = T[tab()] || {};
  root.querySelectorAll('th, td:first-child, label, h3, h4, summary, .kpi small, button.btn, .badge, dt').forEach(el => {
    if (el.dataset.tipDone || el.closest('[data-notip]')) return;
    const n = ownText(el), k = (n ? n.textContent : el.textContent).trim().replace(/\s+/g, ' ').toLowerCase();
    if (!k || k.length > 80) return;
    let txt = t[k] || ALL[k];
    if (!txt) for (const [re, s] of RULES) if (re.test(k)) { txt = s; break; }
    if (!txt) return;
    el.dataset.tipDone = '1';
    // Only the words themselves get the dotted underline, not any small hint text beside them.
    if (n) { const sp = document.createElement('span'); sp.className = 'tipped'; sp.dataset.tip = txt; n.replaceWith(sp); sp.appendChild(n); }
    else { el.dataset.tip = txt; el.classList.add('tipped'); }
  });
}
function place(el) {
  const b = el.getBoundingClientRect();
  tip.textContent = el.dataset.tip; tip.hidden = false;
  const h = tip.offsetHeight;
  tip.style.left = Math.max(8, Math.min(b.left, innerWidth - 320)) + 'px';
  tip.style.top = (b.bottom + 6 + h > innerHeight ? Math.max(8, b.top - h - 6) : b.bottom + 6) + 'px';
}
export function installTips(view, getTab) {
  tab = getTab;
  tip = document.getElementById('cattip');
  if (!tip) { tip = document.createElement('div'); tip.id = 'cattip'; tip.hidden = true; document.body.appendChild(tip); }
  let timer = 0;
  const run = () => { tip.hidden = true; clearTimeout(timer); timer = setTimeout(() => decorate(view), 30); };
  new MutationObserver(run).observe(view, { childList: true, subtree: true });
  view.addEventListener('mouseover', ev => { const el = ev.target.closest && ev.target.closest('[data-tip]'); if (el) place(el); });
  view.addEventListener('mouseout', ev => { const el = ev.target.closest && ev.target.closest('[data-tip]'); if (el && !el.contains(ev.relatedTarget)) tip.hidden = true; });
  run();
}
