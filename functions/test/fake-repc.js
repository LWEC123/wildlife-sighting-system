// Stand-in for Claude in local emulator tests of the assessor report suggestions (REPC_FAKE=1).
const fs = require('fs');
module.exports = d => {
  fs.writeFileSync(process.env.REPC_FAKE_LOG || '/tmp/repc-fake.json', JSON.stringify(d, null, 2));
  const rows = {};
  (d.rows || []).forEach(r => { rows[r.id] = ['Assistant: ' + r.status + ' (' + (r.j || 'no judgement') + ').', 'Assistant: second option for ' + r.id + '.']; });
  return { rows, good: ['Assistant: the learner did well.'], nyc: ['Assistant: all criteria met.'], act: ['Assistant: no action plan needed.'], model: 'fake-model' };
};
