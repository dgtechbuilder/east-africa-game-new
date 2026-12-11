/* Mwananchi — content: looks, enemies, bosses, decision memos, civic notebook, red-flag quiz */
(function () {
  'use strict';
  const G = window.G;

  G.COUNTRY = 'Republic of Mzalendia';
  G.CUR = 'Sh';

  // ---------- looks ----------
  G.SKINS = ['#5a3a22', '#6b4429', '#7d5133', '#8d5e3c', '#a0704a', '#3f281a', '#c58c5c'];
  G.SHIRTS = ['#e74c3c', '#3498db', '#2ecc71', '#f1c40f', '#9b59b6', '#e67e22', '#1abc9c', '#ecf0f1', '#ff6fa8', '#34495e'];
  G.PANTS = ['#2c3e50', '#34495e', '#1d3557', '#4a4a4a', '#6d4c41', '#22313f', '#1b5e20'];
  G.HATS = [null, 'cap', 'afro', 'headwrap', 'bucket', 'beanie'];

  G.youthLook = () => ({
    skin: G.pick(G.SKINS), shirt: G.pick(G.SHIRTS), pants: G.pick(G.PANTS),
    hat: G.pick(G.HATS), hatColor: G.pick(G.SHIRTS), face: 'smile', scale: 0.92,
  });

  G.LOOKS = {
    imp: { skin: '#e2483b', shirt: '#b3261e', pants: '#7a1a14', scale: 0.72, horns: true, face: 'angry', shirtText: '%' },
    shark: { skin: '#7d93a3', shirt: '#2d3e50', pants: '#1d2833', fin: true, face: 'grin', phone: true, shirtText: 'LOAN' },
    golem: { skin: '#efe6cf', shirt: '#e8dcb8', pants: '#cdbf98', scale: 1.45, face: 'angry', shirtText: 'UNGA\nSh 250' },
    goon: { skin: '#6b4429', shirt: '#f1c40f', pants: '#2c3e50', hat: 'cap', hatColor: '#f1c40f', face: 'angry', shirtText: 'VOTE\n4 ME' },
    ghost: { skin: '#f4f8ff', shirt: '#f4f8ff', pants: '#e6ecf5', face: 'blank', alpha: 0.5, shirtText: 'PAYROLL\n#4471' },
    recruiter: { skin: '#5a3a22', shirt: '#17171c', pants: '#17171c', suit: true, tie: '#c0392b', face: 'shades', clipboard: true },
    commission: { skin: '#8d5e3c', shirt: '#7f8c8d', pants: '#5d6d7e', suit: true, tie: '#34495e', face: 'specs', scale: 1.05 },
    tumbo: { skin: '#6b4429', shirt: '#24357a', pants: '#1c2850', suit: true, tie: '#e74c3c', belly: true, face: 'grin', scale: 1.4 },
    tenda: { skin: '#7d5133', shirt: '#8e44ad', pants: '#2c2c34', chain: true, face: 'shades', scale: 1.3, phone: true, shirtText: '$' },
    sijui: { skin: '#5a3a22', shirt: '#95a5a6', pants: '#566573', suit: true, tie: '#f39c12', face: 'specs', scale: 1.35, hat: 'beanie', hatColor: '#2c3e50' },
    kiti: { skin: '#3f281a', shirt: '#111', pants: '#111', suit: true, tie: '#f1c40f', face: 'grin', scale: 1.6, chair: true, medal: true },
  };

  // ---------- enemies ----------
  G.ENEMY = {
    imp: { name: 'Inflation Imp', hp: 30, speed: 3.3, dmg: 6, range: 0.95, cd: 0.9, wind: 0.35, look: 'imp', coins: [8, 20], steal: 12,
      quips: ['Prices UP!', '+12%!', 'Bei juu!', 'Your shilling? Mine now!'], codex: 'inflation' },
    shark: { name: 'Loan-App Shark', hp: 45, speed: 2.4, dmg: 5, range: 1.0, cd: 1.0, wind: 0.4, look: 'shark', coins: [20, 40],
      ranged: { proj: 'sms', cd: 2.0, range: 6.5 }, quips: ['PAY NOW!!!', 'Your loan is due in 3 minutes', 'We will SMS your mother', 'Interest: yes'], codex: 'loanapps' },
    golem: { name: 'Unga Price Golem', hp: 130, speed: 1.6, dmg: 16, range: 1.5, cd: 1.6, wind: 0.75, look: 'golem', heavy: true, coins: [40, 70],
      quips: ['UNGA IS NOW Sh 250', 'FEEL THE PRICE', 'GRRR-OCERY BILL'], codex: 'inflation' },
    goon: { name: 'Hired Goon', hp: 42, speed: 2.9, dmg: 8, range: 1.0, cd: 1.0, wind: 0.42, look: 'goon', coins: [12, 28], evidence: 0.3,
      quips: ['Kitu kidogo!', 'Who paid us? Nobody!', 'I came for the Sh 200', 'Mheshimiwa said so!'], codex: 'handouts' },
    ghost: { name: 'Ghost Worker', hp: 26, speed: 3.1, dmg: 5, range: 0.95, cd: 0.9, wind: 0.35, look: 'ghost', phase: true, coins: [30, 50], evidence: 0.45,
      quips: ['I am on payroll!', 'Present! ...ish', 'Salary received ✔', 'Work? What work?'], codex: 'ghostworkers' },
    recruiter: { name: 'Agent Fursa', hp: 55, speed: 2.7, dmg: 7, range: 1.0, cd: 1.2, wind: 0.45, look: 'recruiter', recruiter: true, coins: [30, 50],
      quips: ['Europe! Good salary!', 'Sign here, hurry!', 'Passport please', 'Contract? At the airport!'], codex: 'trafficking' },
    arsonist: { name: 'Paid Arsonist', hp: 34, speed: 3.3, dmg: 6, range: 0.95, cd: 1.0, wind: 0.38, look: 'goon', coins: [18, 34], evidence: 0.35, raider: true,
      quips: ['Burn it, boss pays!', 'Sh 500 a building!', 'Nothing personal!', 'Mheshimiwa said chaos!'], codex: 'unrest' },
    vandal: { name: 'Rungu Vandal', hp: 64, speed: 2.4, dmg: 11, range: 1.1, cd: 1.3, wind: 0.5, look: 'goon', coins: [22, 40], evidence: 0.3, raider: true,
      quips: ['SMASH!', 'Break the windows!', 'Who will fix it? Not us!', 'Paid per window!'], codex: 'unrest' },
    commission: { name: 'Commission Member', hp: 60, speed: 1.5, dmg: 2, stun: 1.1, range: 1.0, cd: 1.8, wind: 0.6, look: 'commission', coins: [10, 20],
      quips: ['Report in 6 months', 'We shall look into it', 'Adjourned!', 'Per diem please'], codex: 'commissions' },
  };

  // ---------- bosses ----------
  G.BOSSES = {
    tumbo: {
      name: 'Mheshimiwa Tumbo, MP', title: 'Member of Parliament for Ahadi Constituency', hp: 360, speed: 2.2, look: 'tumbo',
      intro: '"Mwananchi! I have come to listen... to myself! Have a wheelbarrow!"',
      moves: 'Belly Bump • Empty Promises • Handout Rain (summons hired goons)',
      fact: 'Handouts at rallies — cash, flour, T-shirts, wheelbarrows — buy short-term loyalty. They don\'t build clinics, classrooms or jobs. Informed voters ask: "What did you deliver last term?"',
      defeat: 'Tumbo has been voted out — by people who checked his record. "But... I gave you a wheelbarrow!"',
      codex: 'handouts',
      promises: ['Free laptops!', 'Stadium in every ward!', '1 Million jobs!', 'Tarmac to your bedroom!', 'Free Wi-Fi in the river!', 'Next year, for sure!'],
    },
    tenda: {
      name: 'Bwana Tenda', title: 'Tenderpreneur, CEO of Everything Supplies Ltd', hp: 400, speed: 2.6, look: 'tenda',
      intro: '"I supply roads, hospitals, pens and air. Prices? Inflated. Delivery? Pending."',
      moves: 'Inflated Invoices • Ghost Road barricades • Brown-Envelope Dash',
      fact: 'Inflated and rigged public tenders mean roads that never get built and medicine that never arrives. Open contracting — publishing every contract, price and progress report — lets citizens spot ghost projects.',
      defeat: 'Audit complete. Bwana Tenda\'s firm is blacklisted and the money is going back into the road fund.',
      codex: 'tenders',
    },
    sijui: {
      name: 'Waziri Sijui', title: 'Cabinet Minister for Not-My-Docket', hp: 440, speed: 2.4, look: 'sijui',
      intro: '"Medicine shortage? Not my docket. Potholes? Not my docket. This fight? ...Also not my docket."',
      moves: '"Not My Docket!" teleport • Commission of Inquiry (stuns) • Press Conference shockwave',
      fact: 'When every official blames someone else, nothing gets fixed. Clear responsibilities, public performance targets and independent oversight make it obvious whose docket it is.',
      defeat: 'Waziri Sijui resigns, live on TV. For once, it was his docket.',
      codex: 'commissions',
    },
    kiti: {
      name: 'Mzee Kiti', title: 'His Excellency the Eternal Chair', hp: 600, speed: 2.3, look: 'kiti',
      intro: '"Term limits? I have amended them. Twice. This chair and I are one."',
      moves: 'Chair Slam • Term Extension (heals — interrupt it!) • Summons the whole system',
      fact: 'Term limits, independent courts, a free press and fair elections stop leaders from holding power forever. Power that can\'t be removed answers to no one.',
      defeat: 'The chair is finally empty. The constitution holds. Elections are announced for Tuesday.',
      codex: 'impunity',
    },
  };
  G.BOSS_ORDER = ['tumbo', 'tenda', 'sijui', 'kiti'];

  // ---------- decision memos ----------
  // fx keys: n.* nation, h.* hospital, s.* school, hh.* household. Special: mpAnger, flag, later:[{in, fx, msg}]
  G.MEMOS = [
    { id: 'wheelbarrows', from: 'Hon. Tumbo, MP', icon: '🛒', title: 'Wheelbarrow Empowerment™',
      text: 'Hon. Tumbo wants Sh 2 Bn to hand out 10,000 wheelbarrows to youths — each one printed with his face. "This is how we create jobs!"',
      options: [
        { label: 'Approve the wheelbarrows', hint: 'Quick popularity. Not real jobs.', fx: { 'n.treasury': -2, 'n.unemployment': -0.5, 'n.corruption': 4, 'n.trust': 3, mpAnger: -1 },
          later: [{ in: 3, fx: { 'n.trust': -5 }, msg: 'The wheelbarrows are rusting in a store. Hon. Tumbo\'s face is peeling off them.' }] },
        { label: 'Fund a vocational training centre instead', hint: 'Slower, but builds real skills.', fx: { 'n.treasury': -2, mpAnger: 1 },
          later: [{ in: 3, fx: { 'n.unemployment': -3, 'n.trust': 3 }, msg: 'First class of plumbers and electricians graduates — and gets hired!' }] },
        { label: 'Reject it outright', hint: 'He will NOT be happy.', fx: { 'n.trust': 1, mpAnger: 2 } },
      ],
      fact: 'Handouts at rallies — wheelbarrows, cash, flour — are a classic way to buy loyalty without fixing the jobs crisis. Ask: does it build skills or income that lasts?', codex: 'handouts' },

    { id: 'cousin_meds', from: 'Hospital Procurement', icon: '💊', title: 'A "Very Affordable" Supplier',
      text: 'Cousin Pharma Ltd — owned by the Health Minister\'s cousin — offers medicine 40% cheaper than the Central Medical Store. Their office is a phone number.',
      options: [
        { label: 'Switch to Cousin Pharma', hint: 'Cheaper... suspiciously.', fx: { 'h.supplier': 'cousin', 'n.corruption': 5 } },
        { label: 'Stay with the Central Medical Store', hint: 'Boring. Safe.', fx: { 'h.supplier': 'central' } },
        { label: 'Stay — and publish all medicine tenders online', hint: 'Costs a little. Builds trust.', fx: { 'h.supplier': 'central', 'n.corruption': -3, 'n.trust': 2, 'n.treasury': -0.3 } },
      ],
      fact: 'The WHO has estimated that around 1 in 10 medical products in low- and middle-income countries is substandard or falsified. Buying through vetted, transparent channels protects patients.', codex: 'procurement' },

    { id: 'leased_machines', from: 'Ministry of Health', icon: '🩻', title: 'The Shiny Machines Deal',
      text: 'A firm offers to lease fancy scanners to every county hospital for 7 years. The payments are huge. Nobody has asked whether there are radiographers to run them.',
      options: [
        { label: 'Sign the 7-year lease', hint: '−0.6 Bn every day. Forever-ish.', fx: { 'h.leased': true, 'h.equipment': 25, 'n.corruption': 4 } },
        { label: 'Train radiographers first, buy later', hint: 'Staff before machines.', fx: { 'n.treasury': -1, 'h.staff': 6 } },
        { label: 'Decline', hint: 'No shiny things.', fx: {} },
      ],
      fact: 'Big equipment deals can look like progress while draining budgets. Without trained staff, power and maintenance, machines sit idle. Always ask: who runs it, and what does it cost over its whole life?', codex: 'procurement' },

    { id: 'nurse_strike', from: 'Health Workers\' Union', icon: '🩺', title: 'Nurses Unpaid for 3 Months',
      text: 'Nurses threaten to down tools. The ward is quiet except for one patient yelling "I only came for paracetamol!"',
      options: [
        { label: 'Pay the arrears now', hint: 'Expensive, but wards reopen.', fx: { 'n.treasury': -1.5, 'h.staff': 15, 'n.trust': 3 } },
        { label: 'Promise to pay "very soon"', hint: 'An Empty Promise™.', fx: { 'h.staff': -15, 'n.trust': -5 } },
        { label: 'Hire cheap casual staff', hint: 'Bodies, not skills.', fx: { 'n.treasury': -0.5, 'h.staff': 4, 'h.maintenance': -5 } },
      ],
      fact: 'Health-worker strikes over late pay and poor conditions have repeatedly shut public hospitals in the region. When pay is late, patients who can\'t afford private care suffer first.', codex: 'health' },

    { id: 'curriculum', from: 'Ministry of Education', icon: '📚', title: 'Curriculum Change #7',
      text: 'A consultant proposes yet another new curriculum. Highlights: coding (on chalkboards) and goat-based mathematics. Every textbook must be reprinted.',
      options: [
        { label: 'Roll it out nationwide tomorrow!', hint: 'Chaos, but very modern chaos.', fx: { 's.chaos': 15, 'n.treasury': -1, 'n.corruption': 2 } },
        { label: 'Pilot it in 10 schools first', hint: 'Test before you bet.', fx: { 'n.treasury': -0.2 },
          later: [{ in: 3, fx: { 's.books': 6 }, msg: 'Pilot results: kids liked the goats. The good bits get kept.' }] },
        { label: 'No. Train teachers on the current one', hint: 'Stable and boring. Works.', fx: { 'n.treasury': -0.5, 's.teachers': 6 } },
      ],
      fact: 'Frequent, rushed curriculum changes force parents to buy new books and leave teachers untrained. Reforms work best with piloting, teacher training and stable funding.', codex: 'education' },

    { id: 'feeding', from: 'School Board', icon: '🍲', title: 'School Feeding Programme',
      text: 'Many kids arrive hungry and leave by lunchtime. A feeding programme costs money but keeps kids in class.',
      options: [
        { label: 'Fund it fully', hint: 'Full bellies, full classrooms.', fx: { 'n.treasury': -1, 's.feeding': 25 } },
        { label: 'Buy from local farmers (cheaper)', hint: 'Feeds kids AND farmers.', fx: { 'n.treasury': -0.5, 's.feeding': 15, 'n.economy': 1 } },
        { label: '"Kids should bring their own lunch"', hint: 'Not every family can.', fx: { 's.feeding': -15 } },
      ],
      fact: 'School meals are one of the best-proven ways to raise attendance and learning — a hungry child can\'t concentrate. Buying the food locally also supports farmers.', codex: 'education' },

    { id: 'ghost_audit', from: 'Public Service Commission', icon: '👻', title: 'The Payroll Has... Extra People',
      text: 'An intern noticed 3,000 workers on the payroll who have never been seen. One is listed as 147 years old.',
      options: [
        { label: 'Run a biometric headcount', hint: 'Costs a bit. Saves a lot.', fx: { 'n.treasury': -0.5, 'n.corruption': -6, flag: 'payrollAudit' },
          later: [{ in: 1, fx: { 'n.treasury': 3 }, msg: 'Ghost workers removed from payroll! Sh 3 Bn saved for real services.' }] },
        { label: 'Form a committee to discuss forming a committee', hint: 'Classic.', fx: { 'n.corruption': 2 } },
        { label: 'Fire the intern', hint: 'Shoot the messenger.', fx: { 'n.corruption': 6, 'n.trust': -4 } },
      ],
      fact: 'Ghost workers are fake or departed employees who still draw salaries. Headcounts and payroll audits across the region have repeatedly found thousands of them — money that should pay real nurses and teachers.', codex: 'ghostworkers' },

    { id: 'overseas_deal', from: 'Overseas Jobs Bureau', icon: '✈️', title: '"Government-Backed" Jobs Abroad!',
      text: 'A smooth agency wants your official endorsement to send 5,000 youths abroad as "security guards and drivers". Contracts? "Will be given at the airport."',
      options: [
        { label: 'Endorse it — jobs are jobs!', hint: 'Unemployment dips... for now.', fx: { 'n.unemployment': -2, 'n.recruiterHeat': 25, 'n.awareness': -10 },
          later: [{ in: 3, fx: { 'n.trust': -10 }, msg: 'Families report sons who flew out as "guards" now calling from a war front. The agency\'s phone is off.' }] },
        { label: 'Demand licensed agencies & signed contracts', hint: 'Vetting protects people.', fx: { 'n.recruiterHeat': -10, 'n.awareness': 5, 'n.treasury': -0.3 } },
        { label: 'Run a red-flags awareness campaign on radio', hint: 'Informed youths say no.', fx: { 'n.awareness': 15, 'n.treasury': -0.4 } },
      ],
      fact: 'Since 2023, governments and journalists have reported young Africans — including Kenyans — lured with offers of civilian jobs abroad who ended up fighting in Russia\'s war in Ukraine. Red flags: upfront fees, no contract before travel, unlicensed agents, "urgent" deadlines, and handing over your passport.', codex: 'trafficking' },

    { id: 'eurobond', from: 'National Treasury', icon: '💸', title: 'A Big Shiny Loan',
      text: 'International lenders offer Sh 20 Bn today. Interest: "only" a lot. Payback: your grandchildren.',
      options: [
        { label: 'Take it all', hint: 'Cash now, interest every day after.', fx: { 'n.treasury': 20, 'n.debt': 24 } },
        { label: 'Take half — for roads only', hint: 'Borrow for things that pay back.', fx: { 'n.treasury': 6, 'n.debt': 11, 'n.roadQuality': 8 } },
        { label: 'Decline', hint: 'Live within means.', fx: { 'n.trust': 1 } },
      ],
      fact: 'Borrowing can fund things that pay back over time, but when debt grows faster than the economy, interest eats the money meant for hospitals and schools. Several East African governments now spend a large share of revenue just servicing debt.', codex: 'debt' },

    { id: 'finance_bill', from: 'National Treasury', icon: '🧾', title: 'The Finance Bill',
      text: 'To raise revenue, Treasury proposes new taxes on bread, cooking oil and mobile money. The MPs\' car grant is, of course, untouched.',
      options: [
        { label: 'Pass it', hint: 'Revenue up. Everyone\'s shopping bill up.', fx: { 'n.taxRate': 2, 'n.costIndex': 0.08, 'n.trust': -12 },
          later: [{ in: 1, fx: { 'n.trust': -4 }, msg: 'Youth-led protests fill the streets: "Tax us fairly — and stop stealing!"' }] },
        { label: 'Tax luxury cars & cut MPs\' perks instead', hint: 'Fairer. MPs furious.', fx: { 'n.treasury': 2, 'n.trust': 6, mpAnger: 2 } },
        { label: 'Withdraw the bill', hint: 'Find money elsewhere.', fx: { 'n.trust': 3 } },
      ],
      fact: 'Taxes on basic goods hit poor families hardest, because food is a bigger share of their budget. In 2024, mass youth-led protests in Kenya forced the government to withdraw a Finance Bill. Fair tax systems ask more of those who can pay more — and show where the money goes.', codex: 'tax' },

    { id: 'ghost_road', from: 'Roads Authority', icon: '🚧', title: 'The Invisible Road',
      text: 'Bwana Tenda\'s company was paid 100% for Mtaa Road. Construction progress: one sign that says "ROAD COMING SOON".',
      options: [
        { label: 'Pay his "variation claim" too', hint: 'More money, still no road.', fx: { 'n.treasury': -1.5, 'n.corruption': 5 } },
        { label: 'Audit the contract & blacklist the firm', hint: 'Recover the money.', fx: { 'n.treasury': -0.3, 'n.corruption': -4 },
          later: [{ in: 2, fx: { 'n.treasury': 1, 'n.roadQuality': 6 }, msg: 'Funds recovered! Mtaa Road actually gets built.' }] },
        { label: 'Publish ALL contracts online (Open Contracting)', hint: 'Sunlight is a disinfectant.', fx: { flag: 'openContracting', 'n.corruption': -3, 'n.trust': 3 } },
      ],
      fact: 'Tenderpreneurs win public contracts through connections, inflate prices, or deliver nothing. Open contracting — publishing who got which contract, for how much, and the progress — lets citizens and journalists spot ghost projects.', codex: 'tenders' },

    { id: 'whistleblower', from: 'An anonymous nurse', icon: '📣', title: 'A Whistleblower Appears',
      text: 'A nurse has evidence that the hospital\'s medicine is being sold out the back door to a private chemist.',
      options: [
        { label: 'Protect her & investigate', hint: 'Medicine stays in the hospital.', fx: { 'n.corruption': -7, 'h.medicine': 10, flag: 'whistleblower' } },
        { label: 'Transfer her to a remote clinic', hint: 'Problem "solved".', fx: { 'n.corruption': 5, 'n.trust': -4 } },
        { label: 'Ask her to "keep it quiet"', hint: 'Shhh.', fx: { 'n.corruption': 3 } },
      ],
      fact: 'Whistleblowers often face retaliation — transfers, firing, threats. Strong whistleblower protection laws and safe reporting channels are among the cheapest anti-corruption tools.', codex: 'oversight' },

    { id: 'perk_grant', from: 'Parliamentary Committee', icon: '🚙', title: 'A Third Car, For Service',
      text: 'MPs propose a "mobility grant" so each one can buy a third car "to reach constituents faster".',
      options: [
        { label: 'Approve — keep them happy', hint: 'MPs calm. Public fuming.', fx: { 'n.treasury': -1.5, 'n.trust': -6, 'n.corruption': 2, mpAnger: -2 } },
        { label: 'Reject — buy ambulances instead', hint: 'Patients win. MPs sulk.', fx: { 'n.treasury': -1.5, 'h.equipment': 8, 'n.trust': 5, mpAnger: 2 } },
        { label: 'Approve... but bicycles', hint: 'Healthy MPs!', fx: { 'n.treasury': -0.1, 'n.trust': 3, mpAnger: 1 } },
      ],
      fact: 'Lawmakers\' pay and allowances are often many times the average income. When leaders vote themselves perks during hard times, public trust drops — and low trust makes people less willing to pay taxes.', codex: 'perks' },

    { id: 'commission', from: 'State House', icon: '🔎', title: 'Scandal! Form a Commission?',
      text: 'A Sh 4 Bn scandal at the Ministry of Stuff. The options are on the table (the table was also overpriced).',
      options: [
        { label: 'Form a Commission of Inquiry', hint: 'Takes months. Report may "disappear".', fx: { 'n.treasury': -0.3 },
          later: [{ in: 3, fx: { 'n.trust': -3 }, msg: 'The Commission report was... misplaced. Nobody was charged.' }] },
        { label: 'Let the independent prosecutor act', hint: 'Real consequences.', fx: { 'n.corruption': -6, 'n.trust': 4, mpAnger: 1 } },
        { label: '"Let\'s move on and unite the country"', hint: 'Translation: nothing happens.', fx: { 'n.corruption': 5, 'n.trust': -5 } },
      ],
      fact: 'Commissions of inquiry can uncover the truth, but many reports are shelved and never acted on. Accountability needs independent investigators, prosecutors and courts that follow through.', codex: 'commissions' },

    { id: 'health_levy', from: 'Ministry of Health', icon: '🏥', title: 'New Health Insurance Levy',
      text: 'Deduct 2.75% from every worker\'s pay for a new health fund. The IT system was built in three weeks.',
      options: [
        { label: 'Launch it tomorrow', hint: 'Teething problems likely.', fx: { 'n.treasury': 1, 'n.costIndex': 0.03, 'h.medicine': -5, 'n.trust': -4 },
          later: [{ in: 2, fx: { 'h.medicine': 12 }, msg: 'The health fund finally pays hospitals. Pharmacy shelves fill up.' }] },
        { label: 'Launch slowly & test the system', hint: 'Patience pays.', fx: { 'n.treasury': -0.3 },
          later: [{ in: 3, fx: { 'h.medicine': 10, 'n.trust': 3 }, msg: 'Health fund rolled out smoothly. Wow, that\'s new.' }] },
        { label: 'Scrap it', hint: 'Families pay out of pocket.', fx: {} },
      ],
      fact: 'Health insurance can protect families from ruinous medical bills — but only if contributions are fair, money actually reaches hospitals, and the systems work. Rushed rollouts can leave patients stranded at the counter.', codex: 'health' },

    { id: 'brain_drain', from: 'Doctors\' Union', icon: '🛫', title: 'The Doctors Are Leaving',
      text: 'Half the young doctors are applying to work abroad. Pay is low and they work 36-hour shifts.',
      options: [
        { label: 'Raise pay & hire more', hint: 'Costly. Keeps skills home.', fx: { 'n.treasury': -1.5, 'h.staff': 12 } },
        { label: 'Bond them: serve 5 years first', hint: 'Keeps them... grumpily.', fx: { 'h.staff': 3, 'n.trust': -3 } },
        { label: '"Let them go, we have WhatsApp doctors"', hint: 'Uh oh.', fx: { 'h.staff': -10 } },
      ],
      fact: 'When trained health workers emigrate ("brain drain"), clinics are left understaffed. Better pay, safe workloads and career paths keep them at home.', codex: 'health' },

    { id: 'bursary', from: 'Hon. Tumbo, MP', icon: '🎓', title: 'Bursary Day!',
      text: 'Hon. Tumbo will personally hand out school bursaries at a rally. Only to kids whose parents wear his party T-shirt.',
      options: [
        { label: 'Let him', hint: 'Bursaries become campaign tools.', fx: { 'n.corruption': 3, mpAnger: -1 } },
        { label: 'Use a transparent, needs-based portal', hint: 'Money reaches needy kids.', fx: { 'n.trust': 4, 'n.corruption': -2, 's.books': 5, mpAnger: 1 } },
      ],
      fact: 'Bursaries and constituency funds are meant for needy students, but are often handed to political supporters. Clear criteria and published beneficiary lists help money reach the kids who need it.', codex: 'handouts' },

    { id: 'fuel', from: 'Energy Regulator', icon: '⛽', title: 'Fuel Prices Spike',
      text: 'Global oil prices jumped overnight. Matatu fares and food prices will follow.',
      options: [
        { label: 'Subsidise fuel (expensive)', hint: 'Prices steady. Treasury drained.', fx: { 'n.treasury': -2, 'n.costIndex': -0.03 } },
        { label: 'Pass it on to consumers', hint: 'Everyone pays more.', fx: { 'n.costIndex': 0.08, 'n.trust': -4 } },
        { label: 'Cut fuel tax, fund it by cutting MPs\' perks', hint: 'Shared pain. Mostly theirs.', fx: { 'n.costIndex': 0.02, 'n.trust': 3, mpAnger: 1 } },
      ],
      fact: 'Fuel price shocks spread to everything — transport, food, school costs. Blanket subsidies ease pain short-term but cost a lot; targeted support for the poorest is usually cheaper.', codex: 'inflation' },

    { id: 'loan_apps', from: 'Central Bank', icon: '📱', title: 'Loan Apps Gone Wild',
      text: 'Digital lenders are charging monster interest and texting borrowers\' entire contact lists to shame them.',
      options: [
        { label: 'License & regulate digital lenders', hint: 'Fewer sharks.', fx: { flag: 'lenderRules', 'n.trust': 3 } },
        { label: 'Do nothing — free market!', hint: 'Sharks multiply.', fx: { 'n.costIndex': 0.02 } },
        { label: 'Launch a low-interest youth hustle fund', hint: 'Cheaper credit for small biz.', fx: { 'n.treasury': -1, 'n.unemployment': -1.5 } },
      ],
      fact: 'Instant mobile loans can trap families in debt cycles with hidden fees and harassment. Licensing digital lenders, capping abusive practices and teaching financial literacy help people borrow safely.', codex: 'loanapps' },

    { id: 'streetlights', from: 'County Works', icon: '💡', title: 'Darkness on Mtaa Road',
      text: 'Streetlights have been broken for a year. Muggings are up and kiosks close early.',
      options: [
        { label: 'Install solar streetlights', hint: 'Safer streets, longer business hours.', fx: { 'n.treasury': -1, 'n.roadQuality': 5, 'n.economy': 1, 'n.trust': 3 } },
        { label: 'Announce streetlights (don\'t install)', hint: 'Ribbon-cutting energy.', fx: { 'n.trust': 2 },
          later: [{ in: 2, fx: { 'n.trust': -5 }, msg: 'The streetlight launch had ribbons, speeches... and no lights.' }] },
      ],
      fact: 'Basic infrastructure like lighting and drainage has big effects on safety and small businesses. "Launching" projects that never get built is a common trick — follow the budget, not the ribbon.', codex: 'tenders' },

    { id: 'teachers', from: 'Teachers Service', icon: '🧑‍🏫', title: 'Classrooms of 80',
      text: 'Some classes have 80 pupils per teacher. Meanwhile, thousands of trained teachers are jobless.',
      options: [
        { label: 'Hire 5,000 teachers permanently', hint: 'Big cost, big payoff.', fx: { 'n.treasury': -2, 's.teachers': 15, 'n.unemployment': -1 } },
        { label: 'Hire interns on short contracts', hint: 'Cheaper, less stable.', fx: { 'n.treasury': -0.7, 's.teachers': 7 } },
        { label: '"Make classes bigger. Kids are small."', hint: 'Learning drops.', fx: { 's.teachers': -8 } },
      ],
      fact: 'Overcrowded classes make learning nearly impossible. Hiring and fairly paying trained teachers is one of the clearest ways budgets turn into better futures.', codex: 'education' },

    { id: 'budget_portal', from: 'Civil Society', icon: '🌐', title: 'Open the Books?',
      text: 'Activists want every budget line published online, in plain language.',
      options: [
        { label: 'Yes — publish everything', hint: 'Citizens can follow the money.', fx: { 'n.trust': 6, 'n.corruption': -5, 'n.treasury': -0.2, mpAnger: 1 } },
        { label: 'Publish a 900-page PDF scan. Sideways.', hint: 'Technically transparent.', fx: { 'n.trust': -2 } },
      ],
      fact: 'Budget transparency lets citizens, journalists and auditors check that money reaches clinics and classrooms. Plain-language "citizen budgets" make it usable by everyone.', codex: 'oversight' },
  ];

  // ---------- ministry policies ----------
  G.POLICIES = [
    { id: 'openContracting', name: 'Open Contracting Portal', cost: 0.3, desc: 'Publish every tender online. Corruption ↓, Tenderpreneur impunity ↓' },
    { id: 'whistleblower', name: 'Whistleblower Protection Act', cost: 0.1, desc: 'Safe reporting channels. Corruption ↓' },
    { id: 'agencyCrackdown', name: 'Recruitment Agency Licensing', cost: 0.4, desc: 'Shut unlicensed job agencies. Recruiters ↓↓' },
    { id: 'lifestyleAudit', name: 'Lifestyle Audits for Officials', cost: 0.2, desc: 'Big houses on small salaries get questions. Corruption ↓, MPs angry' },
    { id: 'fuelSubsidy', name: 'Fuel & Unga Subsidy', cost: 1.2, desc: 'Cost of living ↓, but expensive every day' },
    { id: 'lenderRules', name: 'Digital Lender Regulation', cost: 0.1, desc: 'Loan-app sharks ↓, household debt cheaper' },
  ];

  G.HOSP_FEES = [0, 200, 500, 1000];
  G.SCHOOL_FEES = [0, 40, 120, 250];

  // ---------- civic notebook ----------
  G.CODEX = {
    inflation: { t: 'Inflation & the cost of living', icon: '📈',
      b: 'When prices rise faster than incomes, every shilling buys less. Taxes on basic goods, fuel shocks, weak currencies and heavy government borrowing can all push prices up. Poor families feel it first because most of their money goes on food, rent and transport.',
      d: 'Watch for: VAT on staples, fuel levies, budget deficits. What helps: fair taxes, stable policy, targeted support for the poorest, more local production.' },
    loanapps: { t: 'Loan apps & debt traps', icon: '📱',
      b: 'Instant mobile loans feel easy, but fees and short deadlines can add up to very high effective interest. Some lenders shame borrowers by messaging their contacts. Families borrow to pay old loans and fall deeper.',
      d: 'Before borrowing: check total cost (not just "fee"), check the lender is licensed, never borrow to repay another loan. Savings groups (chamas) and SACCOs are often cheaper.' },
    trafficking: { t: 'Fake jobs abroad & trafficking', icon: '🛂',
      b: 'Since 2023, governments and journalists have reported young Africans recruited with promises of jobs abroad — security guards, drivers, factory workers — who ended up as soldiers in Russia\'s war in Ukraine. Similar schemes have pushed people into scam compounds and forced labour elsewhere.',
      d: 'RED FLAGS: fees paid by the worker • no written contract before you travel • unlicensed agent • "urgent, leave this week" • salary far above normal for no experience • they keep your passport • contact only on WhatsApp. SAFER: use government-licensed agencies, verify the employer and visa with the embassy, keep your own passport, tell family exactly where you are going.' },
    handouts: { t: 'Handouts & vote buying', icon: '🎁',
      b: 'Cash, flour, T-shirts and wheelbarrows at rallies buy short-term loyalty. Hired youth crowds are paid a few hundred shillings to cheer — or to disrupt opponents. None of it builds lasting services.',
      d: 'Ask candidates: What did you deliver last term? Where is the budget for your promises? Check public records of constituency funds.' },
    ghostworkers: { t: 'Ghost workers', icon: '👻',
      b: 'Ghost workers are fake, dead or long-departed employees still on the payroll. Their salaries flow to someone\'s pocket. Audits in the region have repeatedly found thousands of them.',
      d: 'Fixes: biometric headcounts, linking payroll to ID systems, publishing staff numbers per facility, regular audits.' },
    tenders: { t: 'Tenderpreneurs & ghost projects', icon: '🚧',
      b: 'Public contracts ("tenders") are sometimes awarded to connected firms at inflated prices, or paid for work never done — roads that exist only on paper.',
      d: 'Open contracting publishes who won, for how much, and progress. Citizens can visit sites and report gaps. Blacklisting firms and recovering money deters repeat offenders.' },
    procurement: { t: 'Procurement & fake medicines', icon: '💊',
      b: 'How a government buys things matters. Cheap suppliers with political links may deliver substandard or falsified medicine. Expensive equipment leases can cost more than buying — and sit unused without staff.',
      d: 'Good procurement: competitive bidding, quality testing, published prices, whole-life costing.' },
    health: { t: 'Health financing', icon: '🩺',
      b: 'Hospitals need staff, medicine, equipment and maintenance — all funded. When budgets are cut or stolen, nurses go unpaid, shelves empty, and families pay out-of-pocket at private chemists or skip treatment.',
      d: 'High user fees keep the poorest away. Insurance schemes help only if money reaches facilities. Health worker pay and conditions decide whether they stay.' },
    education: { t: 'Education funding', icon: '📚',
      b: 'Learning depends on enough trained teachers, books, safe classrooms and full stomachs. When capitation (per-pupil funding) is late, schools charge parents extra fees — and kids get sent home.',
      d: 'What works: fair teacher hiring, school meals, stable curricula, removing hidden fees for poor families.' },
    debt: { t: 'Public debt', icon: '💸',
      b: 'Governments borrow to cover gaps. Debt is not always bad — but interest must be paid every year. When debt grows faster than the economy, interest swallows money that would go to health and schools, and leads to new taxes.',
      d: 'Ask: What is the loan for? Will it pay back? Are the terms public?' },
    tax: { t: 'Taxes & Finance Bills', icon: '🧾',
      b: 'Taxes fund public services. But taxes on basic goods (bread, cooking oil, mobile money) hit low-income families hardest. In 2024, youth-led protests in Kenya forced the withdrawal of a Finance Bill.',
      d: 'Fair systems ask more from those who can pay more, close loopholes for the powerful, and show clearly where money goes.' },
    oversight: { t: 'Oversight & whistleblowers', icon: '🔍',
      b: 'Auditors, parliamentary committees, journalists, courts and whistleblowers are the immune system of government. When they are underfunded or threatened, corruption grows and every budget "leaks".',
      d: 'Strong oversight = more of each shilling reaches the hospital. In this game, Oversight budget and anti-corruption policies directly lower the "Leakage" and bosses\' Impunity armour.' },
    perks: { t: 'Leaders\' perks', icon: '🚙',
      b: 'Allowances, car grants and travel can make leaders\' packages many times the average income. When leaders vote themselves more during hard times, trust collapses.',
      d: 'Independent pay commissions and public disclosure keep perks in check.' },
    commissions: { t: 'Commissions & accountability', icon: '🔎',
      b: 'Inquiries can reveal truth, but if reports are shelved and nobody is charged, they become a way to wait out public anger. "Not my docket" blame games mean nothing gets fixed.',
      d: 'Accountability needs clear responsibility, independent prosecutors, and courts that act — plus public follow-up on every report.' },
    unrest: { t: 'Hired goons & political violence', icon: '🔥',
      b: 'Around elections and protests, politicians have been accused of paying jobless youths a few hundred shillings to disrupt rivals, loot, burn property and scare voters. Shops, markets, clinics and schools pay the price — and the same communities rebuild them.',
      d: 'Follow the money behind the gangs, prosecute the sponsors (not just the foot soldiers), fund police and fire services properly, create real jobs, and back local peace committees that warn early when trouble is being organised.' },
    impunity: { t: 'Impunity & term limits', icon: '🪑',
      b: 'Impunity is when powerful people face no consequences. Term limits, independent courts, a free press and credible elections stop power from becoming permanent.',
      d: 'In this game, bosses wear "Impunity armour" that grows with corruption. Fund oversight, open the books, protect whistleblowers — and your punches land harder.' },
    infrastructure: { t: 'Potholes & infrastructure', icon: '🕳️',
      b: 'Roads budgets that leak become potholes. Potholes damage boda bodas and matatus, slow trade and raise transport costs — which raises food prices.',
      d: 'Maintenance is cheaper than rebuilding. Publish road contracts and inspect the work.' },
  };

  // ---------- red-flag quiz ----------
  G.QUIZ_FLAGS = [
    'Pay a "processing fee" of Sh 150,000 before you travel',
    'Contract will be given to you on arrival',
    'Salary: $3,000/month, no experience needed!',
    'URGENT: flight leaves in 5 days — decide today!',
    'Hand your passport to the agent "for safekeeping"',
    'Contact us ONLY on WhatsApp',
    'Job location: "Europe" (city to be confirmed)',
    'Free "military-style" security training provided',
    'Agency is not on the government\'s licensed list',
    'Don\'t tell your family yet — it\'s confidential',
  ];
  G.QUIZ_SAFE = [
    'Written contract you can read BEFORE you travel',
    'Agency is listed on the government licensed-agencies register',
    'Employer name & address you can verify independently',
    'No fees charged to the worker',
    'The embassy can confirm the work visa',
    'You keep your own passport at all times',
  ];
  G.makeQuiz = function () {
    const nf = G.randi(3, 4), ns = 5 - nf;
    const items = G.shuffle([
      ...G.shuffle(G.QUIZ_FLAGS).slice(0, nf).map((t) => ({ t, flag: true })),
      ...G.shuffle(G.QUIZ_SAFE).slice(0, ns).map((t) => ({ t, flag: false })),
    ]);
    const jobs = [G.L('Security Guards'), G.L('Drivers'), G.L('Warehouse Staff'), G.L('Hotel Cleaners'), G.L('Factory Workers')];
    return { title: G.L('NOW HIRING: {job} ABROAD!!', { job: G.pick(jobs) }), items };
  };

  G.YOUTH_NAMES = ['Kevo', 'Achieng', 'Baraka', 'Wanjiru', 'Otieno', 'Halima', 'Musa', 'Njeri', 'Kip', 'Amani', 'Zawadi', 'Neema', 'Brayo', 'Faith', 'Juma', 'Atieno', 'Hassan', 'Mercy', 'Kamau', 'Imani'];

  G.HIT_WORDS = ['POW!', 'BAM!', 'WUEH!', 'AKI!', 'KAPOW!', 'SAWA!', 'BOOM!', 'NGORI!'];
})();
