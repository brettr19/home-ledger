// The user guide. Plain explanations only: no personal numbers live here, because this file is in the public repository.
// Rules and dollar figures are the 2026 ones and change every year; the last section says where to check them.

const SECTIONS = [
['start', 'Read this first', `
<p>Home Ledger does two jobs. The <b>Ledger</b> records what you actually spend, month by month. The <b>Plan</b> looks ahead to the end of your lives and shows whether your pensions, Social Security, TSP and other savings will cover your spending, what tax you will pay, and which choices (when to claim Social Security, when to start Medicare Part B, whether to convert to Roth, which account to draw from) leave you best off.</p>
<p>It is built around a federal (FERS) retirement, so the rules it models are FERS, TSP, Social Security, Medicare, federal tax and Missouri tax. Each person has their own plan. It assumes single-filer taxes and separate money, so nothing in the Plan is combined.</p>
<div class="warnbox"><b>What this guide is not.</b> It is not tax, legal or investment advice. It explains the 2026 rules as best they could be researched and shows how to use the app to compare choices. Rules change every year. Before any one-way decision (claiming Social Security, enrolling or not enrolling in Part B, electing a survivor annuity, buying a TSP annuity, a large Roth conversion) check the current rule on the official site listed at the end, and consider an hour with a fee-only planner or a tax preparer who knows federal retirement.</div>
<p><b>Your money stays private.</b> The app's code is public, but your financial data is stored only in your private <i>finance-data</i> repository. The app refuses to sync if that repository is ever made public. The access token you type in Settings is saved only in this browser. Never paste it into a chat, an email or a document. Turn on two-factor sign-in for your GitHub account.</p>
`],

['quick', 'Quick start: the first hour', `
<ol>
<li><b>Settings.</b> Choose who is using this computer, paste your GitHub token, and check that the data repository is private and synced.</li>
<li><b>Plan inputs, top to bottom.</b> Check each person's dates, pension, Social Security, plan-through age and balances. Every number has a plain-words label. The Plan only knows what you tell it, so this step decides how good everything else is.</li>
<li><b>Enter your accounts</b> with today's balances and the date they were true. Mark how much of each TSP is Roth.</li>
<li><b>Dashboard.</b> Look at the <b>health check</b> first. It lists things that are missing or look wrong. Fix them before you trust any result.</li>
<li><b>Social Security &amp; Medicare.</b> See the best claim age and the Part B timing table, then pick your choices.</li>
<li><b>Roth conversions.</b> See whether converting in low-tax years helps.</li>
<li><b>Ledger.</b> From January, enter spending as it happens. After a full year of real spending the Plan can follow your actual life instead of a guess.</li>
</ol>
<p>Everything saves as you type. There is no Save button. If two of you edit at the same time, the most recent edit to a plan file wins, and ledger entries from each person merge.</p>
`],

['layout', 'How the app is organized', `
<p>The left menu has three groups.</p>
<ul>
<li><b>Ledger</b>: <i>Month</i> (every entry), <i>Year</i> (category totals by month), <i>By payee</i> (where the money goes, store by store and bill by bill). These have a <b>Brett | Julie | Household</b> switch at the top. Each person enters their own spending; Household simply adds the two together.</li>
<li><b>Plan</b>: <i>Dashboard</i>, <i>Plan inputs</i>, <i>Year by year</i>, <i>Withdrawals</i>, <i>Social Security &amp; Medicare</i>, <i>Roth conversions</i>. These have a <b>Brett | Julie</b> switch only, because retirement plans are separate. Whatever you change in Plan inputs shows up on every other screen immediately.</li>
<li><b>Settings</b>: who is using this computer, and the GitHub connection.</li>
</ul>
<p><b>Hover notes.</b> Words with a dotted underline (labels, column headings, section titles and buttons) show a short explanation when you point at them. The Category box and the One-time and Traveling boxes do too. If a term is unfamiliar, hover over it first.</p>
<p>The line at the bottom left of the menu shows when the app was last updated.</p>
<p>This guide is in the left menu under <b>Help</b>. Use the Print button at the top of it if you would like paper.</p>
`],

['ledger', 'The Ledger', `
<h4>Entering spending</h4>
<p>On <b>Month</b>, use the quick-add row for everyday entries (date, payee, amount, category) or the full entry form for more detail. Categories are fixed lists so the totals stay comparable from year to year. Income goes in the same way so the month shows what came in and what went out.</p>
<h4>The two checkboxes that matter for the Plan</h4>
<ul>
<li><b>One-time.</b> Tick this for things that will not repeat: paying off a car, a house sale cost, a gift, a big repair. One-time entries are left out of the everyday average the Plan uses, so one unusual month does not inflate your future spending. The Year screen hides them by default; tick <i>Include one-time items</i> to see them.</li>
<li><b>Traveling.</b> Tick this for food, gas, parking, tolls and similar items bought while on a trip. Today the flag is saved with the entry and shown for your information. After you have some months of flagged entries it is what lets the travel percentages be set from your real behavior instead of an estimate.</li>
</ul>
<h4>Year and By payee</h4>
<p><b>Year</b> shows each category by month with totals, averages and notes. <b>By payee</b> sorts the same money by who you paid, which is the fastest way to find a subscription you forgot or a bill that crept up. 2025 and 2026 were imported as history; the live ledger starts in January 2027.</p>
<h4>Why the ledger matters to the Plan</h4>
<p>The Plan needs one number for everyday spending: what you spend in a normal month excluding travel. Setting <b>Plan everyday spending from: the ledger</b> makes the app take that number from your real entries. It waits for 12 full months from the start month you choose, so yearly bills (insurance, property tax, car registration) are counted once, and months from before your retired life began are ignored. Until then it uses the number you typed. On Plan inputs, the card <i>How everyday spending is worked out</i> shows the months, the categories and the travel share removed.</p>
`],

['reconcile', 'Reconciling each month', `
<p>Reconciling means checking that the ledger agrees with what each account's statement says. Do it once a month, after the statements are out. It catches a forgotten purchase, a typo or a double entry while you still remember what it was.</p>
<ol>
<li>Open <b>Reconcile</b> in the Ledger group and choose the month. Each account (credit card, checking, Apple Cash, Venmo, PayPal) has its own card. Switch between Brett and Julie at the top; you can only change your own.</li>
<li>Open an account. Enter the statement's <b>total spent</b>, and <b>money in</b> if it has any (refunds, rewards, deposits).</li>
<li>The app shows whether it matches the ledger, or by how much it is off.</li>
<li>If it is off, tick each entry as you find it on the statement. The note beneath shows how much is still unticked. When that equals the difference, the unticked entries are the ones to look at: a typo, a duplicate, or a missing one.</li>
<li>When it balances, press <b>Mark reconciled</b>.</li>
</ol>
<p><b>Leave out:</b> paying a credit card bill, and moving money between your own accounts. The ledger does not record them, so they should not be in the statement totals you type. For checking, type the total of what was spent, not the card payments or transfers. Months imported from the old spreadsheet have no individual entries, so there is nothing to reconcile there.</p>
`],

['inputs', 'Plan inputs, section by section', `
<p>Every card can be folded with a click on its title, and so can each section of the Brett and Julie table.</p>
<h4>Yearly checklist</h4>
<p>Nine short tasks for each year, saved by year. It reminds you in January and February on the Dashboard. The tasks are the habits the rest of this guide describes: update balances, check the annuity statement, review the health plan at open season, and so on.</p>
<h4>Assumptions (apply to both of you)</h4>
<ul>
<li><b>Inflation</b>: how fast prices rise. Spending, travel, pensions after COLA and tax thresholds all grow from this. Long-run planners often use 2.5% to 3%.</li>
<li><b>Return before and after the switch age</b>: the growth rate of investments while you are younger and after a set older age, when many people shift to a steadier mix. In each person's own view the switch follows that person's own age. A higher return makes everything look better; use a number you would be comfortable being wrong about.</li>
<li><b>Health insurance increase</b>: FEHB and Medicare premiums have risen faster than prices for years. The default is 4.5%.</li>
<li><b>Medicare Part B</b>: the standard monthly premium today ($202.90 in 2026). The higher-income surcharge is added on top by the app.</li>
<li><b>Travel budget</b>: the yearly cost of trips in today's dollars, and who pays what share (a percentage box plus two buttons that set it from each person's share of savings or of income today).</li>
<li><b>Cash and savings growth</b>: the interest rate your savings, money market and checking accounts earn. It is kept separate from the investment rate because cash does not earn stock-market returns. Default 3%. The interest is taxed every year.</li>
<li><b>Taxable accounts: yearly income</b>: dividends and interest that brokerage accounts pay out and that are taxed every year whether or not you spend them. Default 2%.</li>
<li><b>Advanced</b>: the first year of the plan (move it forward each January), and how much of each ledger category counts as travel (groceries and dining 30%, entertainment 30%, transportation 50% by default; tune them once the Traveling flag has data).</li>
</ul>
<h4>The Brett | Julie table</h4>
<p>One row per fact, one column per person, in sections:</p>
<ul>
<li><b>Basics</b>: birth date, retirement date, the age each plan runs through (life expectancy; choose a long one, because outliving a plan is the risk), and the monthly everyday spending you type until the ledger can take over.</li>
<li><b>Pension</b>: the gross monthly annuity from your OPM statement, health, dental and vision premiums that come out of it, and tax withheld. The app uses your gross annuity and the premiums you actually pay.</li>
<li><b>FERS supplement</b>: the monthly amount, start and end dates, for people who retire before 62 (explained later).</li>
<li><b>Social Security</b>: the monthly amount at 62, at full retirement age and at 70 from your SSA statement, and the date you plan to start. The start date is what sets your claim age everywhere in the app.</li>
<li><b>Required withdrawals</b>: the age they begin (75 for anyone born in 1960 or later).</li>
</ul>
<h4>Accounts</h4>
<p>Each account has an owner, type (cash, taxable brokerage, tax-deferred such as TSP traditional or IRA, or Roth), a balance and the date the balance was true. For a TSP, enter the whole balance as tax-deferred and put the Roth part in its Roth box; the app tracks it as a separate pot. <b>Update balances at least once a year</b>; the plan treats them as the start of the plan year.</p>
<p><b>Growth rate</b> (optional, per account): leave it blank and the account uses the plan's rate for its kind (cash, taxable, tax-deferred or Roth). Fill in a yearly percent for an account that earns something different, such as an annuity or a particular savings account. A filled-in rate is fixed: it does not drop at the switch age and the market-crash tests do not touch it. When several accounts of the same kind have different rates, the plan blends them by balance at the start.</p>
<h4>Wages and side income</h4>
<p>Pay you still earn, a job in retirement, or side income such as pet sitting. Tick <i>Tax taken out</i> for a paycheck and enter the take-home amount. Leave it unticked for self-employed income and enter what you earn before tax; the plan then pays federal, Missouri and self-employment tax on it. Give it a start month and an end month or leave the end empty. Amounts rise with inflation.</p>
<h4>Payroll savings into TSP or IRA</h4>
<p>Use this when part of your pay goes into a retirement account, for example a big TSP Roth contribution in your last months of work. Your take-home pay is already after that money, so the plan pays your spending from savings for the gap and puts the amount into the account. Your total savings do not drop. Choose Roth or Traditional, a start month, and an end month or leave it as retirement. Only months after the latest balance date of your tax-deferred and Roth accounts are counted, so when you update a balance, earlier months drop out by themselves. Traditional savings also lower your taxable pay, which the plan does not model.</p>
<h4>Splitting travel</h4>
<p>Shared travel is divided three ways, your choice: type a percent yourself, press <i>Fill in from savings</i> to use each person's share of total account balances today, or press <i>Fill in from income</i> to use what each of you brings in today (take-home pension once retired, the supplement and Social Security once they start, pay and side income that is running, and pay going into the TSP). The buttons set the percent once; nothing changes later until you press one again or type a new number, so press it again after a retirement date or a Social Security start.</p>
<h4>One-time costs you are planning</h4>
<p>Things that will happen once or every few years: a car every ten years, finishing a basement, a family trip, help for the kids. Enter the first year, the amount in today's prices, whose it is and how often it repeats. The plan inflates it.</p>
<h4>Live panel</h4>
<p>The panel on the right shows each person's result as you type: where they end up, the lowest point, and whether any year runs short.</p>
`],

['dashboard', 'The Dashboard', `
<p>Use the Brett | Julie switch at the top. Everything on this screen is that person's own plan. The box beside the switch, <b>Combined savings and investments</b>, adds up every account on Plan inputs for both of you, so you can see the two together whichever person is on screen. Point at it to see each person's part. It is savings and investments only, not your home or what you owe.</p>
<ul>
<li><b>Health check.</b> The first thing to read. Click its heading to open it; it starts folded so the chart is the first thing you see, and the heading shows how many things need a look. It flags things such as a Roth amount you have not confirmed, a plan that starts in the wrong year, and other missing or doubtful inputs. If it lists something, fix it before relying on anything below.</li>
<li><b>Stress tests.</b> The plan is run again with things going wrong: markets fall 20% and 10% in the first two years, returns are lower and inflation higher, spending is 20% higher, travel is 40% higher or lower, and an everything-at-once case where you also live to 100. Click the heading to open the table; it starts folded and the heading shows how many tests run short. The table says plainly whether the money lasts. A plan that only works when nothing goes wrong is not a plan you can count on.</li>
<li><b>Income chart.</b> For each year, bars show where the money comes from: pension, supplement, Social Security, wages, then withdrawals from savings, with a line for spending. Pick the withdrawal order and the Roth conversion ceiling above the chart to see how it changes. When conversion is on, light green is money moved into Roth (on top of what you spend) and red is the tax on it, paid from cash or other savings. Boxes under each year let you choose the exact amount to take out.</li>
<li><b>Recommended withdrawal order.</b> A card that compares four orders of drawing from cash, taxable, tax-deferred and Roth accounts, and four levels of Roth conversion, and recommends the one that leaves you with the most after taxes. It only recommends conversions when they win by a clear margin.</li>
<li><b>Balance chart</b> and <b>ledger snapshot.</b> The balances year by year, and how real spending is running against the plan.</li>
</ul>
<p>Read the results as a range, not a prediction. Use the stress tests to decide how much cushion you want.</p>
`],

['yby', 'Year by year', `
<p>The full table behind the charts: one row per year, with age, each income source, spending (living, travel, Medicare B, Medicare surcharge, planned costs), withdrawals from each account type, balances and any shortfall. <b>Unfunded</b> should be empty in every year. If it is not, the plan runs out of money that year. The <b>RMD</b> column is the required minimum withdrawal from tax-deferred accounts.</p>
<ul>
<li><b>Show columns.</b> The boxes at the top turn on the detail for Income, Spending, Where withdrawals come from, and Account balances. Each group you turn on gets a heading above it and a dark line on each side. The heading stays centered over the part of the group you can see as you scroll sideways.</li>
<li><b>Frozen columns.</b> Year and Age stay in place when you scroll sideways, so you always know which year you are reading.</li>
<li><b>Highlight a row.</b> Click any row to highlight it in yellow, and click it again to clear it. Use it to keep your place while you read across. The highlights stay until you close the page.</li>
<li><b>Total coming in.</b> The column next to Income. It is income plus everything taken out of savings that year, not counting money moved into Roth. Compare it with Spending. When it is larger, the extra is a required withdrawal you did not need for spending; the plan saves it in a taxable account or uses it for taxes.</li>
<li><b>Balances are the end of the year.</b> A Roth balance shown for the first year is the balance you typed, grown through that year, so it is higher than the number you entered.</li>
</ul>
<p>Use this screen to answer specific questions: what happens the year the supplement ends, the first year of required withdrawals, or the years Medicare's income surcharge applies.</p>
`],

['withdrawals', 'Withdrawals', `
<p>For the person selected at the top, this screen shows the <b>key ages</b> that trigger rules, the <b>required minimum withdrawal</b> for the current year (and when it starts), a year-by-year schedule, and a <b>log</b> where you record what you actually took from each account. The log does not change balances. When you update your account balances, that is what the plan sees.</p>
<p>The ages worth knowing: 55 (no early-withdrawal penalty on TSP if you leave federal service in or after the year you turn 55), 59&#189; (withdrawals from IRAs and other retirement accounts are free of the 10% early penalty), 62 (Social Security possible, FERS cost-of-living raises begin, the supplement ends), 65 (Medicare), your full retirement age (67 for anyone born in 1960 or later), 70 (Social Security stops growing), 73 or 75 (required withdrawals start, 75 for anyone born in 1960 or later).</p>
`],

['ss', 'Social Security &amp; Medicare', `
<p>This screen does two comparisons by running your whole plan both ways.</p>
<h4>When to claim Social Security</h4>
<p>A table of every claim age from 62 to 70 shows the monthly benefit and where your plan ends up if you start then, with the best age highlighted and a button to use it. The start date you set in Plan inputs decides the claim age, and the table marks the one in the plan.</p>
<h4>When to enroll in Medicare Part B</h4>
<p>A table of start options (at 65, a year or more later, or never) with total cost over the plan, the late penalty, and the result. At the top is your initial enrollment window, which runs from three months before to three months after the month you turn 65. A separate note shows whether the Medicare income surcharge applies to you in any year.</p>
<p>Always go through <b>Plan inputs &rarr; Social Security start date</b> to change the claim date, or use the buttons here. Both change the same setting.</p>
`],

['roth', 'Roth conversions', `
<p>A Roth conversion moves money from a tax-deferred account to a Roth account and you pay income tax on it now. The idea is to pay tax at a low rate in a low-income year so you avoid paying at a higher rate later, when required withdrawals, Social Security and a pension stack up together.</p>
<p>In the plan, the <i>Move TSP / IRA money into Roth</i> box converts on top of what you take for spending. Spending comes from your chosen order first, then the plan fills the rest of the chosen bracket with a conversion of at least $500 (the TSP's minimum). The whole converted amount goes into Roth, and the tax is paid from cash or taxable savings, the way the TSP works, because it withholds nothing. Because the tax uses up cash, cash can run out a year or so earlier than without conversions, and the Roth conversions table is figured the same way so it matches the plan.</p>
<p>For each year of the conversion window (the years after you stop working and before required withdrawals begin), this screen shows your rate now, the rate the plan expects later, and a recommended amount: up to the top of the highest tax bracket that is at least three points below the later rate. If the rates are too close (a gap under three points), it says so and recommends nothing. The tax on the conversion, federal and Missouri, is paid from cash or taxable savings, not from the converted money, and the chart shows it as its own color. The table shows what the plan would do if you followed the recommendation every year, so later years already allow for cash being spent on the tax. The recommendation does not change the plan by itself: choose the conversion level in the box above the Dashboard chart, or press <i>Use this strategy</i>, and the plan, the chart and your Roth balances then include it.</p>
<p><b>In the TSP.</b> Since January 2026 a TSP participant who has left federal service can do a Roth in-plan conversion inside the TSP. There is a minimum, a yearly limit on the number of conversions and no tax withholding, so you must have cash outside the TSP to pay the tax. A required withdrawal cannot be converted. Check the current rules at tsp.gov. Converted money is not a withdrawal, so it does not help your spending, and the tax paid from outside funds is a real cost to your cash that year.</p>
<p><b>Side effects to watch.</b> A conversion raises that year's income, which can make more of your Social Security taxable and can push you over a Medicare income-surcharge threshold two years later. The app includes both in its numbers.</p>
`],

['numbers', 'How the numbers are worked out', `
<h4>Each year, in order</h4>
<ol>
<li>Income: pension (with the yearly cost-of-living raise starting at age 62), the supplement while it lasts, Social Security from your start date (indexed for inflation), and wages.</li>
<li>Spending: everyday living (from the ledger or your typed number, grown by inflation), travel, health premiums, Medicare Part B and the income surcharge, and any planned costs.</li>
<li>The gap between spending and income is filled by the withdrawal order you chose: cash, then taxable accounts, then tax-deferred, then Roth, unless the recommendation or your own choices say otherwise. Required minimums from tax-deferred accounts are taken no matter what.</li>
<li>Tax is worked out on ordinary income plus anything taken from tax-deferred accounts, at single-filer rates, plus Missouri tax. It is paid from cash and taxable accounts in the order you chose for withdrawals, then Roth, then tax-deferred money (which makes the withdrawal bigger). The tax on a Roth conversion is paid the same way.</li>
<li>Balances grow by the return you set. A year that cannot be funded is marked unfunded.</li>
</ol>
<h4>What it assumes</h4>
<ul>
<li>Federal tax: the 2026 single brackets and standard deduction, raised each year with inflation. Taxable Social Security is figured with the standard rule. Capital gains on taxable accounts are taxed at the lower rates, with about 40% of a sale counted as gain.</li>
<li>Missouri: a flat rate of about 4.7% on income after the federal standard deduction. Social Security is not taxed by Missouri for most retirees. Public pensions are exempt up to a yearly cap. TSP and IRA withdrawals, conversions and wages are taxed.</li>
<li>FERS annuity: the small part that returns your own after-tax contributions is tax-free until recovered. The app uses the share of each payment shown on your Form 1099-R.</li>
<li>Medicare: Part B starts at the age you pick, with a 10% late penalty per year of delay. Part A is free with enough work credits. The income surcharge uses 2026 single-filer tiers on income from two years earlier.</li>
<li>Everyone lives to the plan-through age you set. The plan ends in the year of the later of the two ages in household views and in the year of your own in individual views.</li>
</ul>
<h4>What it does not model</h4>
<ul>
<li>Changes to tax law, Social Security or Medicare. Plan for the rules as they are and re-run every year.</li>
<li>The extra standard deduction at 65 and any temporary senior deductions; these only make the plan a little more cautious.</li>
<li>The surcharge on drug coverage (you are assumed to use your federal health plan for prescriptions), long-term care costs unless you enter them as planned costs, and state or local taxes other than Missouri income tax.</li>
<li>Investment risk in detail. The plan uses smooth returns; the stress tests show what a bad start does.</li>
<li>Gifts, inheritances and the value of your home unless you enter them.</li>
</ul>
`],

['fers', 'Everything a FERS retiree should know', `
<h4>1. The three legs</h4>
<p>A FERS retirement stands on three things: the <b>pension (basic annuity)</b>, <b>Social Security</b>, and the <b>TSP</b>. Health insurance (FEHB) and Medicare sit alongside. Plan each one separately, then fit them together.</p>

<h4>2. The pension (basic annuity)</h4>
<ul>
<li><b>Formula:</b> 1% of your average highest three consecutive years of pay (high-3) for each year of service. If you retire at 62 or older with at least 20 years of service it is 1.1%.</li>
<li><b>Immediate retirement</b> starts right away and is not reduced if you meet one of: your <b>minimum retirement age (MRA)</b> with 30 years of service; 60 with 20 years; or 62 with 5 years. The MRA is between 55 and 57 depending on birth year (57 for anyone born in 1970 or later).</li>
<li><b>MRA with 10 years</b> can start right away but is reduced 5% for each year under 62 unless you have 20 or more years, or you can postpone the start to avoid the reduction.</li>
<li><b>Unused sick leave</b> adds to your length of service when the annuity is calculated, and <b>unused annual leave</b> is paid as a lump sum after retirement (a taxable one-time item; enter it in the ledger as income).</li>
<li>The first annuity payment usually comes one to three months after retirement. Interim payments are about 80% of the final amount until OPM finalizes the case, then a catch-up payment arrives. Keep the paperwork OPM sends.</li>
<li>Each month's payment is the gross annuity less FEHB and other premiums, less tax withholding. Enter the gross amount in the app and the deductions separately.</li>
</ul>

<h4>3. Survivor annuity</h4>
<p>At retirement you elect whether the annuity will continue for a surviving spouse. A full survivor benefit pays 50% of your annuity and reduces your own annuity by 10%; a partial one pays 25% and costs 5%. If you are married, your spouse must consent to any election that is less than the full survivor benefit. It cannot be added later except in narrow windows, and it ends if the survivor remarries before age 55. If you are not married, an <i>insurable interest</i> election for a person with an insurable interest in you is possible at a larger reduction. The survivor election is a one-way door, so decide it carefully with your family.</p>

<h4>4. The FERS supplement (special retirement supplement)</h4>
<ul>
<li>If you retire on an <b>immediate, unreduced</b> pension before age 62 (MRA+30 or 60+20, not MRA+10), OPM adds a supplement that roughly equals the Social Security you earned while in FERS, until you turn 62. It is meant to bridge the gap until Social Security.</li>
<li>It starts when your annuity starts (or at MRA if you postponed), ends at 62 whether or not you claim Social Security, and is <b>not</b> increased by COLA.</li>
<li>It has an <b>earnings test</b>: it is reduced by $1 for every $2 of wages or self-employment earnings over the limit ($24,480 in 2026, $25,560 in 2027). OPM sends a yearly earnings survey. Rover-type income counts.</li>
<li>It is federal taxable income. The app treats it as taxable in Missouri, which may be conservative; confirm with your tax preparer.</li>
</ul>

<h4>5. Cost-of-living raises (COLA)</h4>
<ul>
<li>FERS retirees normally get no COLA until age 62 (exceptions: some special groups, disability and survivors).</li>
<li>The FERS COLA is smaller than the Social Security COLA when inflation is above 2%. If inflation is 2% or less, it equals inflation. Between 2% and 3%, it is 2%. Above 3%, it is inflation minus 1 point. The 2026 COLA was 2.0%, and the 2027 COLA is 2.6%.</li>
<li>So a FERS pension loses ground to inflation every year that inflation is above 2%. The app models exactly this, which is why your pension's buying power shrinks in the plan. This is the main reason the TSP and Social Security timing matter.</li>
</ul>

<h4>6. Health insurance (FEHB) and related benefits</h4>
<ul>
<li>You can keep FEHB into retirement if you were covered for the five years before you retired (or from the first opportunity). Premiums are deducted from your annuity and change every January.</li>
<li><b>Open season</b> runs from mid-November to mid-December. It is your once-a-year chance to change plans. Compare total cost (premium plus expected out-of-pocket), not just premium. Use it every year.</li>
<li>Dental and vision are separate (FEDVIP), also chosen at open season.</li>
<li><b>FEGLI</b> life insurance: the basic coverage keeps going at a reduced level, and the optional coverage premiums rise with age. Decide at retirement what to keep.</li>
<li><b>Long-term care</b> is not covered by FEHB or Medicare for extended stays. Consider the Federal Long Term Care Insurance Program before you are 65 or have health issues, or plan to self-insure by setting money aside and entering a planned cost.</li>
</ul>

<h4>7. Medicare and FEHB</h4>
<ul>
<li>You become eligible at 65. Part A (hospital) is premium-free if you paid Medicare tax for 40 quarters, which federal service almost always gives you. Part B (doctors and outpatient) has a monthly premium.</li>
<li><b>For a federal retiree, Part B is optional.</b> FEHB is not treated as "current employment" coverage once you are retired, so if you skip Part B at 65 and sign up later, you pay a permanent <b>10% penalty for each full year you waited</b> and you can only enroll in the general enrollment period (January through March, with coverage starting the next month).</li>
<li>Part A and FEHB together already cover the big things. Part B mainly lowers your out-of-pocket cost and unlocks a few benefits offered by some FEHB plans. Some FEHB plans reimburse part of the Part B premium or lower your costs when you have it, and many do not; read your plan brochure's Medicare section before deciding. The app compares the total cost both ways, using the extra out-of-pocket cost per year that you enter as your estimate of what you would pay without Part B.</li>
<li>FEHB drug coverage counts as creditable, so you are not forced into Part D and do not get a late penalty for skipping it.</li>
<li><b>Income surcharge (IRMAA).</b> If your income two years earlier was above $109,000 as a single filer in 2026, Part B costs more, in tiers. This is why large one-time income years (a big Roth conversion, a large sale, a big required withdrawal, even a car paid for from the TSP) can cost more than the income tax alone. It is a cliff: one dollar over a limit costs the whole tier for that year, so a single spike year can cost a few thousand dollars two years later. The limits rise with inflation. You file separately, so each of you gets the single-filer limits. The plan counts only the Part B part of the surcharge.</li>
</ul>

<h4>8. The TSP in retirement</h4>
<ul>
<li>You can leave your money in the TSP for as long as you like. Its costs are very low and there is no reason to hurry out of it. You must start required withdrawals at the age described above.</li>
<li><b>Ways to withdraw after you leave federal service:</b> partial withdrawals whenever you like (minimum $1,000 at a time); monthly, quarterly or yearly <b>installments</b> (a set dollar amount, or an amount based on life expectancy that the TSP recalculates); a <b>life annuity</b> bought through the TSP's outside provider (minimum balance applies, the purchase is final, and it is not part of the TSP after that); or a mix.</li>
<li><b>Traditional or Roth source.</b> If you have both balances, you can choose to take a withdrawal from the traditional balance only, the Roth balance only, or pro rata from both. The TSP's default is pro rata. Pulling from the traditional balance first preserves tax-free Roth money; that is the app's default assumption.</li>
<li>All withdrawals come out proportionally from the funds you are invested in.</li>
<li><b>Rule of 55.</b> If you leave federal service in or after the calendar year you turn 55, TSP withdrawals are not hit by the 10% early-withdrawal penalty. Rolling the money to an IRA first loses this protection until 59&#189;.</li>
<li><b>Roth TSP</b> has no required withdrawals since 2024. Roth withdrawals are tax-free once you are 59&#189; and five years have passed since January 1 of the year of your first Roth contribution.</li>
<li>Withholding: 20% federal tax is usually withheld from a withdrawal paid to you, unless you roll it over. Decide whether that is enough for your bracket, and make estimated payments if it is not.</li>
<li><b>Investing:</b> the TSP offers index funds, the lifecycle funds, and a government securities fund. The bigger decision is how much is in stocks versus safer investments. Too safe can run out against inflation; too aggressive can sink a plan after a bad start. See the note on sequence risk below.</li>
<li>Name your beneficiaries on the TSP's own form. A will does not control where a TSP account goes.</li>
</ul>

<h4>9. Social Security</h4>
<ul>
<li>You can claim from 62 to 70. Your full retirement age is 67 if you were born in 1960 or later. Claiming at 62 cuts a benefit of full retirement age by about 30% permanently. Waiting past 67 adds 8% per year until 70, about 24% more in total. The benefits are indexed to inflation for life.</li>
<li>Federal retirees covered by FERS are under the normal Social Security rules. The pension offsets that apply to older civil servants (CSRS) do not apply to FERS.</li>
<li>Working before full retirement age reduces benefits by $1 for every $2 earned over the limit ($24,480 in 2026). The withheld benefits are paid back later as a higher benefit, but it feels like a loss in the meantime.</li>
<li>Up to 85% of Social Security can be taxed by the federal government, based on a combined income that includes half of it. The income thresholds are not indexed for inflation, so more of it gets taxed each year.</li>
<li>Claiming later is like buying an inflation-protected annuity. It is the best protection against living a very long life. The cost is that you spend other money first. With a sizeable tax-deferred balance, the low-income years before claiming are often the best years for Roth conversions.</li>
<li>If you are not legally married to each other, there are no spousal or survivor Social Security benefits between you, and each claim decision stands on its own record.</li>
</ul>

<h4>10. Taxes in retirement</h4>
<ul>
<li>The pension, supplement, TSP and IRA withdrawals, and most wages are ordinary income. Roth withdrawals, qualified, are not.</li>
<li>Take the tax out of your annuity with Form W-4P, and choose the TSP withholding, or you will owe at filing. Estimated payments are due in April, June, September and January.</li>
<li>Your tax bracket is the rate on the <i>next</i> dollar, not your average rate. The app shows both ideas: the Roth screen uses brackets, the projection uses the full tax calculation.</li>
<li>Keep the documents: Form 1099-R from OPM and from the TSP, SSA-1099, and year-end statements.</li>
<li>Missouri does not tax Social Security for most retirees and partly exempts public pensions; the app models this. It does tax TSP and IRA withdrawals.</li>
</ul>

<h4>11. Risks that a plan like this has to respect</h4>
<ul>
<li><b>Sequence-of-returns risk:</b> the order of good and bad years matters a lot early in retirement. A big market drop in your first few years, while you are withdrawing, does far more damage than the same drop later. The stress tests include this. Defenses: a cash buffer of one to three years of needed withdrawals, flexibility in travel spending in bad years, and starting with a sensible stock share.</li>
<li><b>Inflation:</b> a fixed pension loses value every year. Social Security and stocks are your inflation protection.</li>
<li><b>Longevity:</b> one of you may live past 95. Choose a long plan-through age.</li>
<li><b>Health and long-term care:</b> the largest unplanned cost in late life.</li>
<li><b>Tax law:</b> today's lower brackets are scheduled by law to change. Conversions now are a hedge against that.</li>
<li><b>Behavior:</b> the largest risk is often reacting to a bad year by selling. Decide your rules in advance, in this app, when you are calm.</li>
</ul>
`],

['decide', 'How to use the app to make the big decisions', `
<p>Make one decision at a time, in this order. Each choice changes the next.</p>

<h4>Step 1: Make the plan true</h4>
<ul>
<li>Clear the health check on the Dashboard.</li>
<li>Read the stress tests. If the everything-goes-wrong case runs out of money, do not panic: look for the year and the cause, then decide whether to build a buffer, spend less, or delay Social Security.</li>
</ul>

<h4>Step 2: Social Security start (per person)</h4>
<ul>
<li>Open <b>Social Security &amp; Medicare</b>. Look at how much each claim age changes the ending balance. If the ages 67 to 70 are close, prefer the later one for protection against a long life.</li>
<li>Look at the stress tests again with the new date. A later claim reduces the money you have to draw on early, so check that the early years stay funded.</li>
<li>Consider your health, family history and whether another person depends on your income. Single filers have no spousal benefits, so the decision rests on your own record.</li>
<li>Remember the tax side: a later claim lowers taxable income in your early 60s, which creates room for Roth conversions at low rates.</li>
</ul>

<h4>Step 3: Medicare Part B</h4>
<ul>
<li>The table shows the total cost of enrolling at 65, later, or never. Weigh it against your health plan's brochure and your expected use of care.</li>
<li>The app's estimate of the savings from skipping relies on the yearly out-of-pocket amount you enter, so be honest with it and try a higher number.</li>
<li>Skipping is a one-way door: the penalty is 10% per year and lasts for life, and you can only re-enroll in the general enrollment period.</li>
<li>If the plan shows that Medicare's income surcharge applies in some years, check whether a smaller conversion or a different withdrawal pattern avoids crossing the line.</li>
</ul>

<h4>Step 4: Roth conversions</h4>
<ul>
<li>Use the Roth screen. Convert only when the gap between your rate now and later is clear. Prefer to fill low brackets, not to jump up a bracket.</li>
<li>Pay the tax from money outside the account being converted, as the TSP requires. The plan does this too: the whole amount goes into Roth and the tax comes from cash or taxable savings, so converting uses up cash and the plan shows cash running out sooner.</li>
<li>Re-run every year, after your actual income for the year is known. The recommendation is a range to aim at, not a precise target.</li>
<li>Check Medicare's surcharge lines and the taxable share of Social Security before a large conversion.</li>
<li>The best time is after you stop working and before required withdrawals and Social Security begin.</li>
</ul>

<h4>Step 5: Withdrawal order</h4>
<ul>
<li>The Dashboard recommendation compares four orders and picks the one with the highest after-tax result. In general: spend cash first, then taxable accounts (where only the gain is taxed), then tax-deferred, and leave Roth for last because it grows tax-free and has no required minimum.</li>
<li>Required minimums are taken no matter what, so the order only controls the rest.</li>
<li>In low-income years, draw more from tax-deferred accounts on purpose to fill the low brackets. In high-income years, lean on taxable and Roth money.</li>
<li>For the TSP itself, choose a single source for your withdrawals (traditional first) and set up installments or a monthly partial withdrawal for the amount the plan calls for.</li>
</ul>

<h4>Step 6: Spending</h4>
<ul>
<li>Use the ledger numbers after 12 months. Compare the plan's spending line against what you actually spent each year. If you are spending more than planned, the Plan's "everything at once" test tells you how much room you have.</li>
<li>Set guardrails in advance. For example: if the stress-test ending balance falls below a level you choose, cut travel by some amount until it recovers.</li>
<li>Keep the travel split between the two of you in line with who pays for trips.</li>
</ul>

<h4>Step 7: The survivor and estate questions</h4>
<ul>
<li>Beneficiary forms for the TSP, IRAs and life insurance override a will. Check them each year.</li>
<li>If one of you depends on the other's pension, the survivor annuity election at retirement is the only way to protect it, and it costs 5% to 10% of the annuity.</li>
<li>Both of you should have a will, a power of attorney and a health care directive. Keep a list of accounts and logins where the other can find it.</li>
</ul>
`],

['rhythm', 'Your yearly rhythm', `
<table class="tbl"><thead><tr><th>When</th><th>What to do</th></tr></thead><tbody>
<tr><td>January</td><td>Update every account balance to December 31. Move the plan's first year forward. Check your new annuity amount (COLA and premium changes take effect) and update Plan inputs. Look at the Dashboard health check.</td></tr>
<tr><td>January to February</td><td>Collect tax documents: 1099-R from OPM and the TSP, SSA-1099, brokerage statements. Review last year's plan against what happened.</td></tr>
<tr><td>March to April</td><td>File taxes. April 15 is also the first estimated payment date. Check the required minimum amount if you are in your required-withdrawal years (deadline December 31, except the first year, which can wait until April 1).</td></tr>
<tr><td>Spring</td><td>Answer OPM's earnings survey if you get a supplement. Update your wages and side income.</td></tr>
<tr><td>Summer</td><td>Mid-year check: is spending on track with the ledger? Make estimated tax payments (June, September).</td></tr>
<tr><td>October</td><td>The Social Security COLA is announced. Ask your planner or the app how it changes the plan.</td></tr>
<tr><td>Mid-November to mid-December</td><td><b>FEHB open season.</b> Compare plans using last year's real out-of-pocket costs. Change FEDVIP dental and vision if needed.</td></tr>
<tr><td>By December 31</td><td>Take required withdrawals, Roth conversions and any other moves that must happen in this tax year. Check the amount of income in the year against the next bracket and Medicare threshold before the last move.</td></tr>
</tbody></table>
<h4>Life events that should trigger a re-run</h4>
<ul>
<li>The year before you turn 62 or 65 (Social Security, COLA, Medicare, the end of the supplement).</li>
<li>A large change in the markets, in spending, or in health.</li>
<li>Selling or buying a home, or a large gift.</li>
<li>A change in your family's situation or in the tax law.</li>
<li>A new job or side income.</li>
</ul>
`],

['limits', 'Limits you should know', `
<ul>
<li>The plan is a careful estimate, not a promise. It uses smooth returns and fixed rules. Real markets, laws and health are rougher.</li>
<li>The app needs accurate inputs. Statements from OPM, SSA and the TSP beat memory, and estimates beat blanks.</li>
<li>Two numbers are the app's own estimates unless you replace them: the Social Security amounts at full retirement age and 70 if you did not enter them, and the yearly out-of-pocket cost of going without Part B.</li>
<li>Rules shown here are 2026 rules. Tax brackets, Medicare premiums, thresholds and limits change every year. The app lets you change the main ones in Plan inputs.</li>
<li>It is built for single filers with separate finances. If you marry, combine finances or take on a dependent, the tax treatment and the Medicare and survivor rules change, and the app will need changes.</li>
<li>The app is not tax or legal advice.</li>
</ul>
`],

['faq', 'Questions and troubleshooting', `
<ul>
<li><b>A number I changed did not show up on another screen.</b> Reload once. The app updates itself in the background and sometimes needs one reload to pick up a new version. After that, changes show immediately.</li>
<li><b>Sync says the repository is public.</b> The app refuses to send data to a public repository. Make the finance-data repository private on GitHub.</li>
<li><b>The Dashboard says a year is short or unfunded.</b> Open Year by year, find the first year with a shortfall, and check what changed that year (the supplement ended, a planned cost, Medicare, a required withdrawal).</li>
<li><b>Ledger totals do not match my old spreadsheet.</b> Check three things: the person switch (Household adds both), the one-time filter on the Year screen, and whether the spreadsheet's month was a partial month.</li>
<li><b>Julie and I see different numbers.</b> Each plan is separate, and each person's spending is entered by that person. Check the Brett | Julie switch.</li>
<li><b>Why does a plan with a large taxable account grow it so much?</b> Required withdrawals from tax-deferred accounts are larger than spending, and the leftover after tax is deposited to the taxable account. Roth conversions earlier reduce this.</li>
<li><b>Why is my bracket different from my partner's?</b> Each person is taxed on their own income, with their own Social Security timing, pension and wages.</li>
<li><b>Where are my old scenarios?</b> They were replaced by the stress tests, which cover the same questions more clearly.</li>
<li><b>Can I use this on a phone?</b> It is designed for a desktop screen.</li>
</ul>
`],

['glossary', 'Glossary', `
<dl>
<dt>Annuity (FERS basic annuity)</dt><dd>Your monthly pension from OPM.</dd>
<dt>Bracket</dt><dd>The tax rate that applies to the next dollar of income. Your average rate is lower.</dd>
<dt>COLA</dt><dd>Cost-of-living adjustment, the yearly raise to a pension or Social Security.</dd>
<dt>FEHB</dt><dd>Federal Employees Health Benefits, the health plan you can keep in retirement.</dd>
<dt>FERS supplement</dt><dd>A temporary payment that bridges the gap from retirement to age 62 if you retire early with an unreduced pension.</dd>
<dt>FRA</dt><dd>Full retirement age for Social Security (67 if born in 1960 or later).</dd>
<dt>High-3</dt><dd>Your average pay over your three highest-paid consecutive years, used to calculate the pension.</dd>
<dt>IRMAA</dt><dd>The extra Medicare charge for higher income.</dd>
<dt>MRA</dt><dd>Minimum retirement age, 55 to 57 depending on when you were born.</dd>
<dt>RMD</dt><dd>Required minimum distribution: the amount you must withdraw each year from tax-deferred accounts, starting at 73 or 75.</dd>
<dt>Roth</dt><dd>An account funded with money already taxed. Qualified withdrawals are tax-free.</dd>
<dt>Roth conversion</dt><dd>Moving money from a tax-deferred account to a Roth account and paying tax on it now.</dd>
<dt>Sequence-of-returns risk</dt><dd>The damage from bad market years early in retirement, while you are withdrawing.</dd>
<dt>Tax-deferred</dt><dd>Accounts such as the traditional TSP and traditional IRA, where tax is paid when money comes out.</dd>
<dt>Taxable account</dt><dd>An ordinary brokerage account, taxed on yearly income and on gains when sold.</dd>
<dt>TSP</dt><dd>Thrift Savings Plan, the federal 401(k)-style account.</dd>
</dl>
`],

['sources', 'Where to check the rules', `
<ul>
<li><b>Pension, supplement, COLA, survivor elections:</b> opm.gov/retirement-center and your annuity statement.</li>
<li><b>TSP withdrawals, Roth conversions, forms:</b> tsp.gov.</li>
<li><b>Social Security estimates, claiming and the earnings limit:</b> ssa.gov and your My Social Security account.</li>
<li><b>Medicare and the income surcharge tables:</b> medicare.gov and ssa.gov.</li>
<li><b>FEHB plans, open season, Medicare coordination:</b> opm.gov/healthcare-insurance and each plan's brochure.</li>
<li><b>Federal tax:</b> irs.gov. <b>Missouri tax:</b> dor.mo.gov.</li>
</ul>
<p>When the rules change, update the matching value in Plan inputs. Where the app has no box for something, ask for it to be added.</p>
`],
];

export function renderGuide(host) {
  const root = document.createElement('div'); host.replaceChildren(root);
  root.className = 'guide';
  root.innerHTML = `<div class="card"><h3 style="margin-bottom:6px">User guide</h3>
    <p class="note">How to use Home Ledger, and what a FERS retiree needs to know. <button type="button" class="btn" data-print="1">Print</button></p>
    <div class="guide-toc">${SECTIONS.map(([id, t]) => `<button type="button" class="btn" data-go="${id}">${t}</button>`).join('')}</div></div>
    ${SECTIONS.map(([id, t, body]) => `<div class="card guide-sec" id="g-${id}"><h3>${t}</h3>${body}</div>`).join('')}`;
  root.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.print) return window.print();
    if (b.dataset.go) { const el = root.querySelector('#g-' + b.dataset.go); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  });
}
