// Stand-in for Claude in local tests of worksug.js: records what would be sent, returns plausible suggestions.
const fs = require('fs');
module.exports = async (system, schema, content) => {
  const text = content.map(b => b.type === 'text' ? b.text : '[' + b.type + ' ' + b.source.media_type + ']').join('\n');
  fs.appendFileSync(process.env.WORKSUG_FAKE_LOG || '/tmp/worksug-fake.jsonl', JSON.stringify({ gap: 'verdict' in schema.properties, text }) + '\n');
  const fact = (text.match(/THE ASSESSOR ADDS: (.*)/) || [])[1];
  if (fact && /BREAK/.test(fact)) throw Object.assign(new Error('no'), { status: 400 });
  if ('verdict' in schema.properties) {
    const n = (text.match(/^New answer: /gm) || []).length;
    return { model: 'fake', result: { verdict: 'closed', reason: 'Both missed questions are now right and the example is the learner\'s own.', doubts: [],
      answers: Array.from({ length: n }, (_, i) => ({ ok: i ? 'yes' : 'partly', why: i ? 'Correct, with a clear example.' : 'The right idea, but the reason is short.' })),
      note_closed: 'You now explain how a weakness can hurt the business and how you will make up for it.', note_again: 'Read the question again and say why a weakness matters for the business.',
      oral: ['Which weakness will cost you the most in your first season, and why?'], check: '' } };
  }
  return { model: 'fake', result: { kind: 'work', right_file: /WRONGFILE/.test(text) ? 'no' : 'yes', summary: 'A one-page price list for a five-day plains game hunt, with a short explanation of the day fee.', present: ['Day fee for one hunter (page 1)', 'Trophy fee per animal (page 1)'],
    missing: ['The income and expenditure statement', 'The trial balance'], recommendation: 'redo', why: 'The income and expenditure statement and the trial balance are not in the file.', doubts: ['The October special (R20 000) costs more than the normal package (R9 800). Ask the learner what is extra in it.'], letter_accept: 'Well done, [learner]. Your day fee is worked out step by step.',
    letter_redo: 'Well done, [learner]. Your day fee is clear.\nTo finish, please do this:\n1. Add your income and expenditure statement.' + (fact ? '' : '\n2. Add the date of your interview.') + '\n' + (fact ? 2 : 3) + '. Upload it again under the same stage.', comments_accept: ['Your day fee is worked out clearly. Well done.'], comments_redo: ['Add your income and expenditure statement and your trial balance, then upload the file again.'],
    oral: ['How did you get to your day fee?', 'What happens to your profit if the client brings an observer?'], check: 'The total on page 1 does not match the items above it.' } };
};
