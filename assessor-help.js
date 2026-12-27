/* LWEC Learning Portal: words for new assessors (Zeriah, 26 Dec 2026). Public file: no memos, no real learners.
     WHATDO    the "❓ What do I do here?" steps of every assessor page (pictures in help/assessor/)
     TOUR      the guided tour of "Work to check" (first sign-in; replay from the page)
     REASONS   the standard comments behind Accept and Send back on the one-item screen, per kind of work
     PRACTICE  the practice learner. Everything here is made up. It lives only in this file and on the
               assessor's screen: nothing is read from or written to the database, so it can never reach a
               record, report, count, email or PoE. */

export const WHATDO = {
  check: { title: 'Work to check', steps: [
    ['Look at the top name first.', 'Every student with work that waits is on this list. The longest wait is on top.', 'check-1.png'],
    ['Click the button next to the name.', 'All the work of that student opens, one piece at a time, in the right order.', 'check-2.png'],
    ['Clicked the wrong button?', 'Click Undo. You can do that for 10 minutes. The work waits for your decision again.', 'check-3.png'],
    ['New here? Practise first.', 'The practice learner is made up. You can click everything and nothing is saved.', 'check-4.png']] },
  item: { title: 'Checking one piece of work',
    table: { title: 'Gap answers: one is right and one is partly right. What now?', intro: 'Judge the answers together, not one by one. Ask yourself: has the learner now shown that they understand this outcome?',
      head: ['What you see', 'What to do'], rows: [
        ['Together, the answers cover the whole question.', 'Gap closed, with a tip in the comment.'],
        ['Something is still missing, but it is small.', 'Ask the learner by phone. If the answer is right, click Gap closed. Open "Change or add something" and choose "Oral questioning".'],
        ['The main idea is missing or wrong.', 'Send back: try again. Say exactly what to add.']],
      end: 'If one answer is wrong and contradicts the other, do not close the gap yet. Ask the learner first.' },
    steps: [
    ['Step 1: Read.', 'The work is already open. Read it, then click "I have read it".', 'item-1.png'],
    ['Need help to decide?', 'Next to the work you see it in short, with a suggested decision and a ready comment. Click Show details to see what is there and what is missing. The suggestions can be wrong. You decide.', 'item-2.png'],
    ['Step 2: Decide.', 'Click Accept or Send back. Nothing is sent yet.', 'item-3.png'],
    ['Step 3: Send.', 'The comment for the student is already filled in. Read it and click the button under it. You do not have to change anything.', 'item-4.png'],
    ['It says "Done".', 'Click Next for the next piece of work. Click Undo if it was a mistake.', 'item-5.png'],
    ['At the end: one message.', 'When all the work is checked, one message to the student is ready. Click Send the message.', 'item-6.png']] },
  marking: { title: 'Marking a test', steps: [
    ['Click a student\'s name.', 'Only that student\'s tests open.', 'marking-1.png'],
    ['Check each answer.', 'The pre-mark is next to the answer. Click Show memo to see the memo. Change any mark you do not agree with.', 'marking-2.png'],
    ['Click Competent or Not yet competent.', 'Competent opens the next module for the student. You have 10 minutes to undo a mistake.', 'marking-3.png']] },
  monitor: { title: 'Student monitor', steps: [
    ['Choose the programme and the course.', 'Use the two boxes in the coloured bar at the top.', 'monitor-1.png'],
    ['Click a student.', 'Their page opens under the table: modules, tests, outcomes and evidence.', 'monitor-2.png'],
    ['Find their work.', 'Gap answers are under Outcomes. Uploaded files are under Evidence file. Click Open and check.', 'monitor-3.png']] },
  tosign: { title: 'PoE forms to sign', steps: [
    ['Find the student\'s name.', 'Under it is every form that waits for you.', 'tosign-1.png'],
    ['Click Fill in and sign.', 'Read the form and complete the open boxes.', 'tosign-2.png'],
    ['Click Save and sign.', 'The form leaves the list. Save without signing keeps your work, but the form stays on the list.', 'tosign-3.png']] },
  staffres: { title: 'Staff resources', steps: [
    ['Choose the course.', 'Use the box at the top of the page.', 'staffres-1.png'],
    ['Open the guide or memo you need.', 'Files open for viewing only, and each opening is recorded.', ''],
    ['Keep memos private.', 'Never show or send a memo to a student.', '']] }
};

// sel: what the tour points at. act: what the portal does first (see tourAct in LWECCourses.html).
export const TOUR = [
  { sel: '#navCheck', act: 'list', t: 'Start here', x: 'Welcome. This page shows all the work that waits for an assessor. You can come back to it with this button.' },
  { sel: '#ckList .ckrow', act: 'practice', t: 'One block for each student', x: 'The student who waits the longest is on top. This one is a practice learner. The learner is made up, so you can click anything.' },
  { sel: '#ckList .ckgo', act: 'practice', t: 'Start', x: 'This button opens the work of this student, one piece at a time.' },
  { sel: '#wkSteps', act: 'open', t: 'Three steps', x: 'Read, decide, send. You only see the buttons of the step you are on.' },
  { sel: '#wkLeft', act: 'open', t: '1. Read', x: 'The work is already open for you. Read it first.' },
  { sel: '#wkSug', act: 'open', t: 'Help to decide', x: 'The work in short, a suggested decision and a ready comment. They can be wrong. You decide.' },
  { sel: '#wkBtns', act: 'decide', t: '2. Decide', x: 'Click one of these. Nothing is sent yet.' },
  { sel: '#wkDec', act: 'send', t: '3. Send', x: 'The comment is already filled in. You do not have to change anything. Read it, then click the button under it. You can undo it for 10 minutes.' },
  { sel: '#wkHelp', act: 'open', t: 'Stuck?', x: 'Every assessor page has this button. It shows the steps with pictures.' }
];

// Learners read these. Plain words, never an answer from a memo. One sentence or two, so they can be combined.
export const REASONS = {
  file: {
    no: [
      ['Something is missing', ['Part of the task is missing. Read the task again and add the missing part.', 'Please add your name and the date.', 'Please add the signature of your mentor or facilitator where the form asks for it.', 'Please say where your information comes from: the person, business, book or website, and the date.']],
      ['More detail or own work', ['Please give more detail. Say how, why and with an example.', 'Please write this in your own words, with an example from your own work or business idea.', 'This looks like the example, not your own work. Please use your own information and figures.', 'Two parts of your work do not agree with each other. Check them and correct the wrong one.']],
      ['The file itself', ['I cannot open or read this file. Please upload it again as a Word or PDF file.', 'This is the wrong file for this task. Please upload the right one.', 'Some pages are missing or cut off. Please upload the full document.']]],
    ok: [['Standard comments', ['Your work is complete and clear. Well done.', 'You used your own information and examples. Well done.', 'Your work does what the task asks. Keep this file for your Portfolio of Evidence.', 'Good work. Next time, give a little more detail.']]]
  },
  photo: ['The photo', ['The photo is not clear. Please take it again in good light, with the full page in the picture.', 'I cannot see that this is your own work. Please add one line that says what the photo shows, where and when.']],
  sheet: ['The spreadsheet', ['The figures look like the example. Please fill in your own figures.', 'Some boxes are still empty. Please fill them in and upload the file again.', 'The totals do not look right. Check your figures and upload the file again.', 'Please say where your prices come from.']],
  media: ['The recording', ['I cannot hear or see the recording clearly. Please record it again in a quiet place.', 'The recording stops too early. Please upload the full recording.']],
  gapPhoto: ['The photo', ['I cannot read your answer on the photo. Please take it again in good light, with the full page in the picture.', 'Part of your answer is cut off in the photo. Please take a new photo that shows the whole page.', 'Please write your name, the date and the question number on the page, and take the photo again.']],
  gap: {
    no: [['Standard reasons', ['Read that part of the guide again, then answer the question in your own words.', 'Your answer is too short. Say why, and give an example.', 'You answered a different question. Read the question again slowly.', 'Please give an example from your own work or business idea.', 'You have part of it. Think about what else could happen, and add it.']]],
    ok: [['Standard comments', ['Your new answers show that you understand this now. Well done.', 'Your own example shows that you can use this in your work.', 'You explained this correctly when we talked about it.']]]
  },
  test: {
    no: [['Standard reasons', ['Read the guide again for the questions you missed, then try the test again.', 'Your answers are too short. Say why, and give examples.']]],
    ok: [['Standard comments', ['Well done. Your answers are clear.', 'Good work. Look again at the questions where you lost marks.']]]
  }
};

const DEMO = 'Practice Learner (made up)';
export const PRACTICE = [
  { type: 'gap', key: 'p-gap', who: DEMO, us: 'Practice', title: 'Explain why you must know your own weaknesses before you start a business', days: 4, pct: 40,
    ans: [['Module 1, question 2: Why must an outfitter know their own weaknesses before starting?', 'If I do not know that I am weak with money, I can price my hunts too low and lose money. I will use the pricing calculator and ask my partner to check it.'],
      ['In your own words, with an example from your own business idea or work', 'Knowing my weaknesses helps me to plan for help early. I track well, but I am slow on a computer. So I will do a short course before my first season, and my sister will type the quotes until then.']],
    sug: { status: 'done', result: { verdict: 'closed', reason: 'Both answers now say how a weakness can hurt the business and what the learner will do about it. The example is their own.',
      answers: [{ ok: 'yes', why: 'Gives a real result (prices too low) and a plan.' }, { ok: 'yes', why: 'Own example, with a clear plan for help.' }],
      note_closed: 'You explained how a weakness can hurt your business and how you will get help. Your own example is clear.',
      note_again: 'Think about what could go wrong in your business because of this weakness, and what you will do about it.',
      oral: ['Which weakness could cost you the most in your first season, and why?'], check: '' } } },
  { type: 'file', key: 'p-file', who: DEMO, us: 'Practice', title: 'Price list and income statement', days: 2, name: 'My price list.docx',
    task: ['Your price list for a 5-day plains game hunt.', 'How you worked out your day fee.', 'Your income and expenditure statement for the month.'],
    html: '<h2>My price list: 5-day plains game hunt</h2><table><tr><th>Item</th><th>Price</th></tr><tr><td>Day fee, one hunter</td><td>R4 500 per day</td></tr><tr><td>Observer</td><td>R1 500 per day</td></tr><tr><td>Impala (trophy fee)</td><td>R3 800</td></tr><tr><td>Warthog (trophy fee)</td><td>R4 200</td></tr></table>'
      + '<h3>How I worked out my day fee</h3><p>My costs for one day are: guide R1 200, food R600, vehicle and fuel R900, farm fee R700. That is R3 400. I add R1 100 for profit. So my day fee is R4 500.</p>',
    sug: { status: 'done', result: { summary: 'A one-page price list for a 5-day plains game hunt. It shows how the learner worked out the day fee.',
      present: ['Price list with day fee, observer fee and two trophy fees', 'Day fee worked out from the daily costs, with profit added'], missing: ['The income and expenditure statement for the month'], recommendation: 'redo', why: 'The income and expenditure statement for the month is not in the file.', doubts: [], letter_accept: 'Well done. Your day fee is worked out step by step from your real costs.',
      letter_redo: 'Well done. Your price list is clear, and you worked out your day fee from your real costs.\nTo finish, please do this:\n1. Add your income and expenditure statement for the month.\n2. Upload the file again.',
      comments_accept: ['Your day fee is worked out step by step from your real costs. Well done.'], comments_redo: ['Your price list is clear. Please add your income and expenditure statement for the month, then upload the file again.'],
      oral: ['Which of your daily costs could change the most, and what will you do then?', 'What happens to your profit if the client brings an observer?'], check: '' } } },
  { type: 'test', key: 'p-test', who: DEMO, us: 'Practice', title: 'Module 1 test', days: 1,
    qs: [{ n: 1, q: 'Name two features of an entrepreneur.', a: 'They take risks and they see chances.', max: 2, s: 2, why: 'Two correct features.' },
      { n: 2, q: 'Give one advantage and one disadvantage of owning your own business.', a: 'You are your own boss.', max: 2, s: 1, why: 'The advantage is correct. There is no disadvantage.' },
      { n: 3, q: 'Explain why a new business needs a goal.', a: 'So that you know where you are going and can see if you are getting there.', max: 3, s: 3, why: 'Gives direction and a way to measure progress.' }] }
];
