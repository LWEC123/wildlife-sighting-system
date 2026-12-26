/* LWEC Learning Portal: words for new assessors (Zeriah, 26 Dec 2026). Public file: no memos, no real learners.
     WHATDO    the "❓ What do I do here?" steps of every assessor page (pictures in help/assessor/)
     TOUR      the guided tour of "Work to check" (first sign-in; replay from the page)
     PRACTICE  the practice learner. Everything here is made up. It lives only in this file and on the
               assessor's screen: nothing is read from or written to the database, so it can never reach a
               record, report, count, email or PoE. */

export const WHATDO = {
  check: { title: 'Work to check', steps: [
    ['Look at the top row first.', 'Every test, gap answer and upload that waits for an assessor is on this list. The oldest is on top.', 'check-1.png'],
    ['Click Check now.', 'The learner\'s work opens. You do not have to search for it.', 'check-2.png'],
    ['Decide, then click Next item.', 'When you have decided, the item leaves the list by itself.', 'check-3.png'],
    ['New here? Practise first.', 'The practice learner is made up. You can click everything and nothing is saved.', 'check-4.png']] },
  item: { title: 'Checking one piece of work', steps: [
    ['Read the work on the left.', 'It is already open. Scroll down to see all of it. Click Download if you want it on your own computer.', 'item-1.png'],
    ['Look at the suggestions on the right.', 'They show what is there, what is missing and what you could ask the learner. They can be wrong. You decide.', 'item-2.png'],
    ['Write your comment.', 'Click a suggested comment to put it in the box, then change it to your own words. The learner sees this comment.', 'item-3.png'],
    ['Click Accept or Send back.', 'Then click Next item.', 'item-4.png']] },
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
  { sel: '#ckList .ckrow', act: 'practice', t: 'One line for each piece of work', x: 'The oldest is on top. These three are from a practice learner. The learner is made up, so you can click anything.' },
  { sel: '#ckList .ckrow .btn', act: 'practice', t: 'Check now', x: 'This button opens the work.' },
  { sel: '#wkLeft', act: 'open', t: 'The learner\'s work', x: 'Read this first. It is already open for you.' },
  { sel: '#wkSug', act: 'open', t: 'The suggestions', x: 'They help you to see what is right and what is missing. They can be wrong. You decide.' },
  { sel: '#wkNoteBox', act: 'open', t: 'Your comment', x: 'Click a suggested comment to put it here, then change the words. The learner sees it.' },
  { sel: '#wkBtns', act: 'open', t: 'Accept or Send back', x: 'Accept the work, or send it back with a comment that says what to fix.' },
  { sel: '#wkNext', act: 'open', t: 'Next item', x: 'This opens the next piece of work, until the list is empty.' },
  { sel: '#wkHelp', act: 'open', t: 'Stuck?', x: 'Every assessor page has this button. It shows the steps with pictures.' }
];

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
      present: ['Price list with day fee, observer fee and two trophy fees', 'Day fee worked out from the daily costs, with profit added'], missing: ['The income and expenditure statement for the month'], recommendation: 'redo',
      comments_accept: ['Your day fee is worked out step by step from your real costs. Well done.'], comments_redo: ['Your price list is clear. Please add your income and expenditure statement for the month, then upload the file again.'],
      oral: ['Which of your daily costs could change the most, and what will you do then?', 'What happens to your profit if the client brings an observer?'], check: '' } } },
  { type: 'test', key: 'p-test', who: DEMO, us: 'Practice', title: 'Module 1 test', days: 1,
    qs: [{ n: 1, q: 'Name two features of an entrepreneur.', a: 'They take risks and they see chances.', max: 2, s: 2, why: 'Two correct features.' },
      { n: 2, q: 'Give one advantage and one disadvantage of owning your own business.', a: 'You are your own boss.', max: 2, s: 1, why: 'The advantage is correct. There is no disadvantage.' },
      { n: 3, q: 'Explain why a new business needs a goal.', a: 'So that you know where you are going and can see if you are getting there.', max: 3, s: 3, why: 'Gives direction and a way to measure progress.' }] }
];
