// node functions/test/lpa-contract.test.mjs : the agreement's fill-in from the fixed-term contract and the cohort.
import assert from 'node:assert/strict';
import { lpaFromContract, lpaCohort } from '../../poe-lpa.js';
// Text as pdf.js gives it for LWEC's typed contract (made-up learner; 8001015009087 is a valid test ID).
const t = 'Limpopo Wildlife Eco College Fixed term employment contract FIXED-TERM CONTRACT OF EMPLOYMENT between ________________Limpopo Wildlife Eco College_________ (Company registration number: 2021 / 618161 / 07) (hereinafter referred to as “the Employer”) and _______________________Thandi Grace Test__________________ (Identity number: 8001015009087) (hereinafter referred to as “the Employee”) 1. COMMENCEMENT AND DURATION 1.1 The date of commencement of the Employee’s employment by the Employer (“the Commencement Date”) shall be_08/05/2026 __________, regardless of the date of signature of this agreement. 1.2 This contract shall terminate on ___11/05/2027____________ (date), or on completion 2. POSITION AND DUTIES 2.1. The Employee is employed in the position of Apprentice Tourist Guide 2.2. The Employee shall';
const v = lpaFromContract(t);
assert.equal(v.name, 'Thandi Grace Test');
assert.equal(v.idno, '8001015009087');
assert.equal(v.start, '08/05/2026');
assert.equal(v.end, '11/05/2027');
assert.equal(v.contract, 'Yes');
assert.equal(v.contractTxt, 'Fixed-term contract of employment (Apprentice Tourist Guide), 08/05/2026 to 11/05/2027');
assert.equal(lpaFromContract('Certificate of competence'), null);
assert.equal(lpaFromContract(t.replace('8001015009087', '8001015009088')).idno, undefined); // bad checksum: left out
assert.deepEqual(lpaCohort([{ fund: 'Industry funded', se: '18.2', name: 'A' }, { fund: 'Industry funded', amount: 'N/A' }, { fund: 'SETA funded' }]),
  { fund: 'Industry funded', se: '18.2', amount: 'N/A' });
console.log('lpa contract + cohort: ok');
