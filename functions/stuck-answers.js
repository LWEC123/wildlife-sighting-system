// "I'm stuck": the CHECKED answers behind the button (Zeriah, 26 Dec 2026).
//
// The SAME file runs in two places, so the student and the server always say the same thing:
//   - the portal loads it as a script (help/stuck.js shows the answers at once, without the internet service);
//   - functions/help.js gives it to the automatic assistant when a student types their own question.
//
// EVERY course works without anything being added here: the answers are built from that course's own
// to-do steps (poe-steps.js: what, how, when) and the kind of step (video, test, upload, form ...).
// A course with a practical phase (PHASE in LWECCourses.html) can add its own checked answers per stage:
// add a block to PHASES below, like SP900026 (New Venture Creation).
//
// Rules for this text: short sentences, exact button names, at most 6 lines per answer. NEVER test
// answers, memo content, marks, or the answers to a task: say HOW to do it and WHERE to look.
//
// An answer is {t: [lines], b: [buttons]}. Buttons:
//   {l:'label', doc:'part of a file name'}   opens one of the stage's own documents (always the newest version)
//   {l:'label', url:'help/...'}              opens a page
//   {l:'label', act:'upload'|'handin'|'guide'|'module'|'journal'|'logbook'|'type'}  does something in the portal
//   {l:'label', act:'send', q:'...'}         sends this question to the college
(function (api) {
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.LWECStuck = api;
})((function () {
  const UP = { l: '⬆️ Upload now', act: 'upload' }, HAND = { l: '❓ How to hand in (pictures)', act: 'handin' };
  const VID = { l: '🎬 Calculator videos', url: 'help/nvc/calculator-videos.html' };
  const QA = { l: '❓ Questions other students asked', url: 'help/nvc/pricing-questions.html' };
  const WORDS = { l: '📖 Outfitter Words', doc: 'Outfitter_Words' };
  const GUIDE = { l: '📘 Open the Module 8 guide', act: 'guide' };
  const JOURNAL = { l: '✍️ Write in my pricing journal', act: 'journal' };
  const BUILDER = { l: '🏗️ Business Builder', doc: 'Outfitter_Business_Builder_v' };

  // ---------- the choices ----------
  const REASONS = {
    do: "I don't know what to do here",
    hand: "I don't know what to hand in",
    upload: "My upload doesn't work",
    calc: "I don't understand the calculator",
    word: "I don't understand a word",
    play: "The video or page doesn't work",
    test: "My test doesn't open or hand in",
    wait: "I'm waiting for someone",
    locked: 'My next module is locked',
    else: 'Something else (type it)'
  };

  // ---------- New Venture Creation: the 10 stages of Practical NVC ----------
  const NVC = {
    name: 'Practical NVC', calc: true,
    nobody: ['You can do this stage yourself. You don\'t have to wait for anyone.',
      'After you upload, your assessor checks it. You may start the next stage while you wait.',
      'Is there still something you need from the college? Send a message with the button below.'],
    stages: {
      1: { do: { t: ['You talk to a working outfitter or professional hunter for about one hour.',
            '1. Ask the college for a date. Your facilitator arranges the visit or the call.',
            '2. Open the Module 8 guide at Stage 1. There are 8 questions ready for you.',
            '3. Ask them one by one and write down the answers.',
            '4. Then write at least 5 sentences: what did I hear that changes my business idea or my prices?',
            'Did you already do this in Module 3? Talk to a different professional hunter and add two questions of your own.'], b: [GUIDE] },
        hand: { t: ['Hand in two things:', '1. Your interview notes: the 8 questions with the answers.', '2. Your own answer of at least 5 sentences: what changes in my business idea or my prices?',
            'Clear photos of handwritten pages are fine. Use only a first name or a code for clients, never an ID or passport number.'], b: [UP, HAND] },
        wait: { t: ['Your facilitator arranges the talk with the outfitter. Ask for the date now.', 'While you wait: read the 8 questions in the guide, and start with Stage 2. You can do most of Stage 2 without anyone.'],
          b: [{ l: '📨 Ask for a date', act: 'send', q: 'Please arrange my talk with a working outfitter (Stage 1) and send me a date.' }, GUIDE] } },
      2: { do: { t: ['Do it in this order:',
            '1. Pricing Preparation: work through the example of a full quote, then compare 3 to 5 real outfitters.',
            '2. Business Builder, Steps 1 to 4.',
            '3. Price a Real Client Enquiry. The answers are at the back, so you can check yourself.',
            '4. Get 3 real supplier quotes and 3 competitors\' prices. Write down the name, the date and how you got each price.',
            '5. Type your own figures into calculator tabs 1 to 5, then write your 4 sentences.'],
          b: [{ l: '📄 Pricing Preparation', doc: 'Pricing_Preparation' }, VID, BUILDER, { l: '✉️ Client Enquiry', doc: 'Client_Enquiry' }] },
        hand: { t: ['Hand in these six things. Each one has its own Upload button:', '1. Your price comparison with "My price and why".', '2. The signed coaching record.', '3. Your 3 supplier quotes.', '4. Your table with 3 competitors\' prices.',
            '5. Calculator tab 3 (your daily rates) and one tab 5 quote for a 7-day hunt.', '6. Your 4 sentences: is my daily rate inside the competitors\' range, and what will I change?',
            'Every price needs a source (name, date, how you got it) and must be less than 3 months old.'], b: [UP, HAND] },
        wait: { t: ['Only the coaching hour needs another person. Your facilitator books it.', 'You can do everything else in Stage 2 now, on your own.'],
          b: [{ l: '📨 Ask for my coaching hour', act: 'send', q: 'Please book my coaching hour for the Pricing Preparation (Stage 2) and send me a date.' }] } },
      3: { do: { t: ['1. Open calculator tab 6 and do the practice round in the guide. Skip it if you did it in Module 5.',
            '2. Do Business Builder Steps 5 and 6: a package and a special.',
            '3. Type your own season into tab 6: your hunter days for each month and your peak months.',
            '4. Design one special for your quiet months.',
            '5. Check that all five rules in tab 6 say Yes. If one says No, change the price, the months or the number of hunts.'],
          b: [{ l: '🎬 Watch video 4 (tab 6)', url: 'help/nvc/calculator-videos.html' }, BUILDER, QA, GUIDE] },
        hand: { t: ['Hand in two things:', '1. Calculator tab 6 with your own season (print it to PDF or take a clear photo).', '2. Your "My special" table from the guide, with your floor price and your special price.'], b: [UP, HAND] } },
      4: { do: { t: ['1. Open calculator tab 7, Hunt Budget. The example hunt for Dale from Texas is already filled in.',
            '2. Answer questions a to c in the guide. Skip them if you did them in Module 5.',
            '3. Now budget one hunt for your own business: your own staff, food, water and drinks, with your own prices.',
            '4. Read the CHECK at the bottom of the tab. If it warns you, fix your daily costs in tab 3.'],
          b: [{ l: '🎬 Watch video 5 (tabs 7 and 8)', url: 'help/nvc/calculator-videos.html' }, GUIDE] },
        hand: { t: ['Hand in two things:', '1. Calculator tab 7 for your OWN hunt, not the Dale example.', '2. Your answers to the questions in the guide.'], b: [UP, HAND] } },
      5: { do: { t: ['1. Finish tab 6 first. Tab 8 uses your season from tab 6.',
            '2. Open calculator tab 8, Year Budget. Put in your marketing costs month by month.',
            '3. Find your lowest cash month, and how much you must save each month of the season.',
            '4. Answer questions a to e in the guide.',
            '5. Do the Your First Season practice. The answers are at the back.'],
          b: [{ l: '🌦️ Your First Season', doc: 'Your_First_Season' }, { l: '🎬 Watch video 5 (tabs 7 and 8)', url: 'help/nvc/calculator-videos.html' }, GUIDE] },
        hand: { t: ['Hand in two things:', '1. Calculator tab 8 for your own business.', '2. Your answers to questions a to e in the guide.'], b: [UP, HAND] } },
      6: { do: { t: ['You make four pieces, with your own business name and your own prices:',
            '1. A brochure (1 to 2 pages).', '2. A season price list (1 page). Business Builder Step 9 helps you.', '3. A hunting specials flyer (1 page), with your special from Stage 3.', '4. The LWEC Marketing Plan worksheet.',
            'Use Word or Canva, or make them by hand and take a clear photo. Your own photos or credited photos only, no AI pictures. The guide has a table of what each piece must show.'],
          b: [GUIDE, BUILDER] },
        hand: { t: ['Hand in 4 files: brochure, price list, specials flyer and marketing plan.', 'Before you upload, check:', '1. Every price is the same as in your calculator.', '2. Your special passes all five rules in tab 6.', '3. Every photo is your own, or shows the photographer\'s name.'], b: [UP, HAND] } },
      7: { do: { t: ['You spend two days at Africa Expectation Safaris (AES).',
            '1. Ask the college for your two dates.',
            '2. Take the Your First Client checklist with you and tick each step you see.',
            '3. Follow one hunt from booking to export, and fill in the table in the guide.',
            '4. Ask your host to sign your record at the end of EACH day.',
            '5. Afterwards, write 3 things you will do differently in your own business. You watch, ask and help: you do not hunt or handle firearms.'],
          b: [{ l: '✅ First Client checklist', doc: 'Your_First_Client' }, GUIDE] },
        hand: { t: ['Hand in two things:', '1. Your outfitter days record, signed by your host for each day.', '2. Your 3 points: what will I do differently because of what I saw?', 'Never hand in copies of clients\' personal documents.'], b: [UP, HAND] },
        wait: { t: ['Your facilitator arranges your two days at AES. Ask for the dates now.', 'While you wait, you can do Stage 8 and start on Stage 9.', 'Waiting for your host\'s signature? Send a clear photo of the record to your host and ask them to sign it.'],
          b: [{ l: '📨 Ask for my two dates', act: 'send', q: 'Please give me the dates for my two outfitter days at AES (Stage 7).' }] } },
      8: { do: { t: ['1. Open the Compliance and Risk Workbook, with the one-page Compliance Roadmap next to you.',
            '2. Task 1: phone, email or look up what each permit costs, how long it takes, and who gives it.',
            '3. Task 2: say what you would do in each of the 5 scenarios.', '4. Task 3: read the 4 short cases and answer the questions.', '5. Task 4: write down at least 6 risks for your own business.',
            'Stuck in the workbook? Read the box "Stuck? Look here first" on page 2.'],
          b: [{ l: '⚖️ Workbook', doc: 'Compliance_and_Risk_Workbook' }, { l: '🗺️ Compliance Roadmap', doc: 'Compliance_Roadmap' }, { l: '✅ First Client checklist', doc: 'Your_First_Client' }] },
        hand: { t: ['Hand in the workbook with Tasks 1 to 4 done, and its record page.', 'You may upload one file for each task, for example "Task 2 Scenarios - your name".'], b: [UP, HAND] } },
      9: { do: { t: ['1. Look at the Mopane Ridge example business file first. It shows what a finished file looks like.',
            '2. Open the business plan template with 11 sections in the Module 8 guide.',
            '3. Fill in one section at a time. Most of it comes from your own Stages 1 to 8.',
            '4. Use your own figures and your own words. Do not copy the example.'],
          b: [{ l: '📂 Mopane Ridge example', doc: 'Example_Business_File' }, GUIDE] },
        hand: { t: ['Hand in one file: your business plan with all 11 sections.', 'Check that the prices in your plan are the same as in your calculator and your marketing pack.'], b: [UP, HAND] } },
      10: { do: { t: ['On your panel day you do four things:',
            '1. Present your business plan for 15 minutes.', '2. Answer the panel\'s questions for 10 minutes.', '3. Take a 10-minute call from an "overseas client".', '4. Write a follow-up email in 15 minutes.',
            'The guide has a list of questions the panel may ask. Practise them out loud. Bring your business file, marketing pack and calculator.'], b: [GUIDE] },
        hand: { t: ['Hand in your slides or printed pages.', 'Your assessor keeps the records of the panel and the client call.', 'Also upload your Workplace Phase record, signed by you.'], b: [UP, HAND] },
        wait: { t: ['Your assessor sets your panel date. When it is set, you see it under "When" at the top of the Practical NVC box.', 'Upload Stages 1 to 9 at least 2 weeks before your panel.', 'While you wait: practise your 15 minutes, and practise the client call with a friend.'],
          b: [{ l: '📨 Ask for my panel date', act: 'send', q: 'Please tell me the date of my panel (Stage 10).' }] } }
    },
    // the calculator: a second choice, because "the calculator" is too big for one answer
    calcMenu: [
      ['I can\'t find or open it', { t: ['1. Open Module 5 or Module 8.', '2. Scroll down to 🧰 Templates and tools.', '3. Next to the Pricing Calculator, press ⬇️ Excel to download it.', '4. Open it in Excel, best on a computer. If a yellow bar says Enable Editing, click it.',
        '5. Click File, then Save As, and give it your own name. Now you have your own copy.'], b: [VID] }],
      ['I can\'t type in it', { t: ['1. Did a yellow bar at the top say Enable Editing? Click it.', '2. Only type in the YELLOW boxes. Green boxes are answers and work themselves out.', '3. Type numbers only: 45000, not R45 000. Then press Enter.', '4. Made a mistake? Hold Ctrl and press Z.'], b: [VID] }],
      ['Tabs 1 to 5: my prices and quote', { t: ['Tab 1 Settings: business name, hunter days, mark-up, VAT, exchange rate.', 'Tab 2 Fixed Costs: what you pay every month, even with no clients.', 'Tab 3 Daily Costs: what one hunter costs for one day. The green box is your daily rate.', 'Tab 4 Trophy Fees: your price for each animal.', 'Tab 5 Quote: one client\'s hunt. The final price is in the dark green box.',
        'Videos 1, 2 and 3 show this step by step.'], b: [VID, { l: '📄 Worked example', doc: 'Pricing_Preparation' }, QA] }],
      ['Tab 6: season and specials', { t: ['Tab 6 checks your special against the five rules.', 'The floor price is the money that really leaves your pocket for that hunt. Never ask less.', 'Video 4 shows this tab. Business Builder Step 6 has a full example.'], b: [VID, BUILDER, QA] }],
      ['Tabs 7 and 8: budgets', { t: ['Tab 7 is the budget for ONE hunt: staff, food, water and drinks.', 'Tab 8 is your whole YEAR: month by month, with your lowest cash month. It uses your season from tab 6, so finish tab 6 first.', 'Video 5 shows both.'], b: [VID, { l: '🌦️ Your First Season', doc: 'Your_First_Season' }] }],
      ['Tabs 9 to 12: start-up, vehicle, animals, package', { t: ['Tab 9 Start-up Costs: what you must buy before you open.', 'Tab 10 Vehicle Costs: what your vehicle costs. If it says TO DO, type that number where it tells you.', 'Tab 11 Animal Margins: what you really keep on each animal.', 'Tab 12 Package Builder: one price for set days and set animals.', 'Video 6 shows tabs 9 to 11, and video 7 shows tab 12.'], b: [VID, BUILDER] }],
      ['It says LOSS or MARGINAL', { t: ['Red LOSS: your price is below what the hunt costs you. Never sell at that price.', 'Amber MARGINAL: you cover your costs, but there is no safety margin.', 'To fix it, try one thing at a time: raise the price, take out an animal, or make the hunt shorter. Watch the light change.', 'Still red? Check your costs in tab 3 for a typing mistake.'], b: [QA, BUILDER] }],
      ['Something else in the calculator', null]
    ]
  };
  const PHASES = { SP900026: NVC };

  // ---------- every course: answers by kind of step ----------
  const UPLOAD = { t: ['Try these in order:', '1. Use Wi-Fi. Big photos and videos are slow on mobile data.', '2. Keep the page open until the portal says your file is uploaded or received.',
      '3. Check the file: photo, PDF, Word, Excel, PowerPoint, MP4 or MOV, up to 500 MB.', '4. Reload the page and try again. On a phone, close the tab and open the portal again. Use Chrome, Edge or Safari.',
      '5. Still not working? Take a photo or screenshot of the page and upload that instead, or press "No, I\'m still stuck" and tell us what the screen says.'], b: [{ l: '⬆️ Try the upload again', act: 'upload' }, HAND] };
  const PLAY = { t: ['Try these in order:', '1. Use Wi-Fi. The video loads once and can be 50 to 100 MB.', '2. Stay on the page while it plays. It pauses if you open another tab or app.', '3. You can pause and go back, but you can\'t skip ahead.',
      '4. Reload the page. On a phone, close the tab and open the portal again.', '5. Use Chrome, Edge or Safari, or try a computer.'], b: [] };
  const TEST = { t: ['1. The test opens after you have watched at least 90% of the module video. The portal shows "Watched" with your %.', '2. Taught in class? Your facilitator opens the test for you. Reload the page.', '3. Your answers save by themselves.',
      '4. To finish, tick the box that says it is your own work, then press Hand in for marking.', '5. Handed in already? Then wait for marking.'], b: [HAND] };
  const LOCKED = { t: ['Modules open one at a time. A module opens when:', '1. your assessor has marked the module before it Competent, and', '2. you have done "Evaluate this module" and "Answer your assessor\'s feedback" in its to-do list, when they are ready for you.',
      'Open the module before it and look for a step without a green tick.', 'All green and still locked? Press "No, I\'m still stuck" and we will check it.'], b: [] };
  const WAIT = { t: ['Your assessor marks your work and sends you feedback in the portal. You don\'t need to do anything while it says "waiting".', 'Waiting for a signature, a date or a report from your mentor? Send them a friendly message today.', 'If you think we forgot about you, press the button below. We will look at it.'], b: [{ l: '📨 Ask the college', act: 'send', q: 'I am waiting for the college. Please look at my course and tell me what happens next.' }] };
  const WORD = { t: ['Type the word below and press Send. You get a short, plain explanation at once.'], b: [{ l: '⌨️ Type the word', act: 'type' }] };

  // One to-do step {t, what, how, when} -> what to do
  const HOWTO = {
    watch: ['1. Open the module and scroll to 🎬 Module video. Press "Load the video".', '2. Watch it to the end. You need at least 90% before the test opens.', '3. You can pause and go back as often as you like.'],
    test: ['1. Watch the whole video first and read the learner guide.', '2. Scroll down to the test in this module.', '3. Tap your choice for A, B, C, D questions and type the long answers. They save by themselves.', '4. Tick the box that it is your own work, then press Hand in for marking.'],
    up: ['1. Do the work: Word, PDF or a clear photo of your page.', '2. In your to-do list, press ⬆️ Upload next to the document and choose your file.', '3. Wait until the portal says it received your file.'],
    items: ['1. Press the button next to this step in your to-do list.', '2. Fill in every box.', '3. Sign with your finger or your mouse, then save.'],
    third: ['1. Press "Get link" next to this step.', '2. Send the link by WhatsApp or email.', '3. They fill it in on their own phone. They don\'t need a login.'],
    wait: ['You don\'t have to do anything on the portal for this step. Your assessor starts it.', 'Get ready by reading your learner guide again.'],
    log: ['1. Press "Open Field Logbook" next to this step.', '2. Sign in with the same email and password as the portal.', '3. Fill in the date, the place and what you did.', '4. Your mentor signs it in the logbook.'],
    mack: ['1. Read your assessor\'s written feedback for this module.', '2. Press "Answer", write your answer and sign.', 'It opens after the module is marked Competent and your assessor has signed the feedback.'],
    meval: ['1. Press "Evaluate" next to this step. It takes about a minute.', '2. Rate the module and say what we should improve.', 'It opens as soon as the module is marked Competent.']
  };
  const BTN = { up: [UP, HAND], log: [{ l: '📒 Open Field Logbook', act: 'logbook' }], watch: [], test: [HAND] };
  const lines = a => a.filter(Boolean);
  function stepDo(s) {
    const kind = HOWTO[s.t] ? s.t : 'up';
    return { t: lines([s.what + (s.how ? ': ' + s.how : ''), s.when ? 'When: ' + s.when : ''].concat(HOWTO[kind])), b: BTN[kind] || [] };
  }
  function stepHand(s) {
    if (s.t === 'up') return { t: lines(['For this step you hand in: ' + (s.how || s.what), s.min > 1 ? 'You need at least ' + s.min + ' files in total.' : '', s.when ? 'When: ' + s.when : '',
      'Name your file with what it is and your name. Photos must be sharp, and the whole page must show.']), b: [UP, HAND] };
    const no = { watch: 'You don\'t hand in anything for the video. The portal sees that you watched it.', test: 'You hand in the test itself: answer on the screen, then press Hand in for marking. No file is needed.',
      items: 'You don\'t upload a file. Fill in the form on the portal and sign it: then it is handed in.', third: 'You don\'t upload a file. You send the link, and their answers come back to the portal by themselves.',
      wait: 'You don\'t hand in anything here. Your assessor does this step with you.', log: 'You don\'t upload a file here. Your day goes in the Field Logbook, and your mentor signs it there.',
      mack: 'You don\'t upload a file. You answer and sign on the portal.', meval: 'You don\'t upload a file. You answer a few questions on the portal.' };
    return { t: lines([no[s.t] || s.how, s.when ? 'When: ' + s.when : '']), b: [HAND] };
  }

  // ---------- which choices, and which answer ----------
  // ctx = { code, stage (1..), step: {t, what, how, when, min} or null, module: 'Module 3', inTest }
  function reasonsFor(ctx) {
    const P = PHASES[ctx.code], s = ctx.step;
    if (ctx.inTest) return ['play', 'test', 'else'];
    if (ctx.stage) return ['do', 'hand', 'upload'].concat(P && P.calc ? ['calc'] : [], ['word', 'wait', 'else']);
    if (!s) return ['play', 'test', 'upload', 'locked', 'word', 'wait', 'else'];
    const k = s.t;
    return ['do'].concat(k === 'watch' ? ['play'] : k === 'test' ? ['test', 'play'] : ['hand'], k === 'up' ? ['upload'] : [], P && P.calc && k === 'up' ? ['calc'] : [], ['word', 'wait', 'else']);
  }
  function answer(reason, ctx) {
    const P = PHASES[ctx.code], st = P && ctx.stage ? P.stages[ctx.stage] : null, own = st && st[reason];
    if (own) return own;
    if (reason === 'upload') return UPLOAD;
    if (reason === 'play') return PLAY;
    if (reason === 'test') return TEST;
    if (reason === 'locked') return LOCKED;
    if (reason === 'word') return P && P.calc ? { t: ['Look in Outfitter Words first: 28 words on one page, in plain language.'].concat(WORD.t), b: [WORDS].concat(WORD.b) } : WORD;
    if (reason === 'wait') return st ? { t: P.nobody, b: [{ l: '📨 Ask the college', act: 'send', q: 'I am waiting for the college at this stage. Please tell me what happens next.' }] } : WAIT;
    const s = ctx.step;
    if (reason === 'do' && s) return stepDo(s);
    if (reason === 'hand' && s) return stepHand(s);
    // a practical phase of another course without its own checked answers: use the text on the stage itself
    if (ctx.stageText) return { t: lines(reason === 'hand' ? [ctx.stageText.upload, ctx.stageText.who] : [ctx.stageText.what, ctx.stageText.who]), b: reason === 'hand' ? [UP, HAND] : [] };
    return null;
  }

  // Plain text for the automatic assistant: what we have already checked for this course.
  function guideFor(code, stage) {
    const P = PHASES[code]; if (!P) return '';
    const out = ['# ' + P.name.toUpperCase() + ' (after the 8 modules of New Venture Creation; 10 stages, in the gold "Practical NVC" box under the module list)'];
    Object.keys(P.stages).forEach(n => { const s = P.stages[n];
      out.push('## Stage ' + n + (+n === +stage ? ' (THE STUDENT IS HERE)' : ''), 'What to do: ' + s.do.t.join(' '), 'What to hand in: ' + s.hand.t.join(' '), 'Waiting: ' + (s.wait ? s.wait.t : P.nobody.slice(0, 2)).join(' ')); });
    if (P.calcMenu) { out.push('## The LWEC Outfitter Pricing Calculator (Excel, in "Templates and tools" of Modules 5 and 8)'); P.calcMenu.forEach(c => { if (c[1]) out.push(c[0] + ': ' + c[1].t.join(' ')); }); }
    return out.join('\n');
  }
  const COMMON = '# COMMON PROBLEMS IN EVERY COURSE\nUpload: ' + UPLOAD.t.join(' ') + '\nVideo: ' + PLAY.t.join(' ') + '\nTest: ' + TEST.t.join(' ') + '\nNext module locked: ' + LOCKED.t.join(' ') + '\nWaiting: ' + WAIT.t.join(' ');

  return { REASONS, PHASES, reasonsFor, answer, guideFor, COMMON };
})());
