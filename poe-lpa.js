/* CATHSSETA Workplace Based Learning Programme Agreement (Annexure A, SETA Workplace Based Learning
   Programme Agreement Regulations, 2018) as a Word file (.docx), pre-filled for one learner.
   Wording follows CATHSSETA's 2021 template (WBLPA- A&M 001/2020, Rev 01/2020) word for word, with its
   checklist page. It is printed and signed in black ink with witnesses (never signed on the portal).
   Built in the browser with no library: a stored (uncompressed) ZIP holding WordprocessingML. */

// ---------- LWEC's fixed employer and provider details (from the CIMS agreements, 30 Nov 2026) ----------
export const LPA_FIXED = {
  seta: 'CATHSSETA - Culture, Arts, Tourism, Hospitality and Sports Education and Training Authority',
  qual: 'Further Education and Training Certificate: Tourist Guiding', saqa: '71549', aqp: 'CATHSSETA',
  legal: "Africa Expectation Safari's", trading: 'Limpopo Wildlife Eco College',
  wpa: '25/WPA/N000412018/23', wpaSeta: 'CATHSSETA', wpaDate: '04/08/2023', wpaReview: '',
  sdl: 'N000412018', sic: 'Professional Organizations In Education',
  addr: ['Ranch Zyvergat 474LS, R36', 'Bandelierkop', 'Makhado Local Municipality, Limpopo'],
  post: ['PO Box 43', 'Bandelierkop', '0800'],
  gps: '', contact: 'Elfrieda Zeriah Wessels (CEO)', tel: '072 929 7167', fax: 'N/A', cell: '072 929 7167', email: 'limpopowt@gmail.com',
  accCouncil: 'CATHSSETA', accNo: '613/P/00392/2022', accReview: '29/03/2027',
};
export const LPA_TYPES = ['Apprenticeship','Learnership','Internship for the “N” Diploma','Candidacy','Student “Internship category A”','Student “Internship category B”','Student “Internship category C”','Student Internship','Graduate Internship'];

// South African ID number: date of birth, sex and citizenship (digits 1-6, 7-10, 11) and the checksum.
export function saId(id){
  const d = String(id || '').replace(/\D/g, ''); if(d.length !== 13) return null;
  let sum = 0; for(let i = 0; i < 13; i++){ let n = +d[i]; if(i % 2){ n *= 2; if(n > 9) n -= 9; } sum += n; }
  if(sum % 10) return null;
  const yy = +d.slice(0, 2), mm = +d.slice(2, 4), dd = +d.slice(4, 6), now = new Date().getFullYear() % 100;
  const yyyy = (yy > now ? 1900 : 2000) + yy;
  return { dob: String(dd).padStart(2, '0') + '/' + String(mm).padStart(2, '0') + '/' + yyyy, sex: +d[6] >= 5 ? 'Male' : 'Female', citizen: d[10] === '0' ? 'Yes' : 'No', iso: yyyy + '-' + String(mm).padStart(2, '0') + '-' + String(dd).padStart(2, '0') };
}

// LWEC's fixed-term contract of employment (a typed PDF in the learner's folder, "B Admin" or LEARNERS 2026):
// the learner's name and ID number as on the contract, the start and end dates and the position. Reads the
// text that pdf.js gives (items joined with spaces). Returns null when the text is not such a contract.
export function lpaFromContract(text){
  const t = String(text || '').replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' ');
  if(!/contract of employment|employment contract/i.test(t)) return null;
  // pdf.js can split words and numbers into pieces ("Commence ment", "0 2 0 4 2 2 …"): allow spaces inside them
  const w = x => x.split('').map(c => c === ' ' ? '\\s+' : c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*').join('');
  const D = '(\\d\\s*\\d?)\\s*[\\/.\\-]\\s*(\\d\\s*\\d?)\\s*[\\/.\\-]\\s*(\\d\\s*\\d\\s*\\d\\s*\\d)';
  const o = {}, dmy = m => m ? String(+m[1].replace(/\s/g, '')).padStart(2, '0') + '/' + String(+m[2].replace(/\s/g, '')).padStart(2, '0') + '/' + m[3].replace(/\s/g, '') : '';
  const id = t.match(/identity\s*(?:number|no\.?)\s*:?\s*_*\s*(\d(?:\s*\d){12})(?!\s*\d)/i);
  if(id){ const d = id[1].replace(/\D/g, ''); if(saId(d)) o.idno = d; else o.idnoBad = d; }   // idnoBad: a typing error on the contract
  const nm = t.match(/\band\s+([_A-Za-z\u00C0-\u024F' .\-]+?)\s*\(\s*identity/i);
  if(nm){ const n = nm[1].replace(/_+/g, ' ').replace(/\s+/g, ' ').trim(); if(/[a-z]/i.test(n) && n.split(' ').length >= 2) o.name = n; }
  o.start = dmy(t.match(new RegExp(w('commencement date') + '[^0-9]{0,60}?' + D, 'i')));
  o.end = dmy(t.match(new RegExp(w('terminate on') + '[^0-9]{0,60}?' + D, 'i')));
  const pos = t.match(/employed in the position of\s*_*\s*([A-Za-z][A-Za-z' \-]{2,60}?)\s*_*\s*(?:\d+\.\d|$)/i);
  if(pos) o.position = pos[1].trim();
  if(o.start && o.end){ o.contract = 'Yes'; o.contractTxt = 'Fixed-term contract of employment' + (o.position ? ' (' + o.position + ')' : '') + ', ' + o.start + ' to ' + o.end; }
  Object.keys(o).forEach(k => { if(!o[k]) delete o[k]; });
  return Object.keys(o).length ? o : null;
}

// The details that are the same for every learner in a cohort (one DOI, one contract period): the value
// most of the other learners' saved agreements hold. vals = their saved lpaA values.
export const LPA_COHORT = ['ptype', 'fund', 'se', 'start', 'end', 'amount', 'desig', 'contract', 'contractCopy'];
export function lpaCohort(vals){
  const o = {};
  LPA_COHORT.forEach(k => {
    const n = {}; (vals || []).forEach(v => { const x = String((v || {})[k] || '').trim(); if(x) n[x] = (n[x] || 0) + 1; });
    const best = Object.entries(n).sort((a, b) => b[1] - a[1])[0]; if(best) o[k] = best[0];
  });
  return o;
}

// ---------- WordprocessingML helpers ----------
const X = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const BOX = '☐', TICK = '☒';
function run(t, o = {}){
  const pr = (o.b ? '<w:b/>' : '') + (o.i ? '<w:i/>' : '') + (o.u ? '<w:u w:val="single"/>' : '') + (o.sz ? '<w:sz w:val="' + o.sz + '"/><w:szCs w:val="' + o.sz + '"/>' : '') + (o.color ? '<w:color w:val="' + o.color + '"/>' : '');
  return String(t).split('\n').map((line, i) => (i ? '<w:r><w:br/></w:r>' : '') + '<w:r>' + (pr ? '<w:rPr>' + pr + '</w:rPr>' : '') + '<w:t xml:space="preserve">' + X(line) + '</w:t></w:r>').join('');
}
// p(text | [runs], opts): opts.b bold, .sz half-points, .al jc, .br page break before, .ind left indent (twips), .sp after
function p(c, o = {}){
  const ppr = (o.br ? '<w:pageBreakBefore/>' : '') + (o.keep ? '<w:keepNext/>' : '') + '<w:spacing w:before="' + (o.before || 0) + '" w:after="' + (o.sp == null ? 100 : o.sp) + '"/>' + (o.ind ? '<w:ind w:left="' + o.ind + '"/>' : '') + (o.al ? '<w:jc w:val="' + o.al + '"/>' : '');
  const body = Array.isArray(c) ? c.join('') : run(c, o);
  return '<w:p><w:pPr>' + ppr + '</w:pPr>' + body + '</w:p>';
}
// 5.8 "specify": the category without its code and note ("Physical"), then the details.
export const disName = t => String(t || '').replace(/^\d+\s*/, '').replace(/\s*\(.*$/, '');
const disSpec = d => [disName(d.disType), d.disTxt].filter(x => String(x || '').trim()).join(': ');
const fill = v => (v == null || v === '') ? '' : v;   // a blank stays blank for completion in black ink
function cell(c, o = {}){
  const w = o.w ? '<w:tcW w:w="' + o.w + '" w:type="dxa"/>' : '';
  const sh = o.shade ? '<w:shd w:val="clear" w:color="auto" w:fill="' + o.shade + '"/>' : '';
  const span = o.span ? '<w:gridSpan w:val="' + o.span + '"/>' : '';
  const inner = Array.isArray(c) ? c.join('') : p(c, { b: o.b, sz: o.sz || 19, sp: o.sp == null ? 40 : o.sp, al: o.al });
  return '<w:tc><w:tcPr>' + w + span + sh + '</w:tcPr>' + inner + '</w:tc>';
}
function table(rows, widths){
  const grid = '<w:tblGrid>' + widths.map(w => '<w:gridCol w:w="' + w + '"/>').join('') + '</w:tblGrid>';
  const b = '<w:tblBorders>' + ['top','left','bottom','right','insideH','insideV'].map(k => '<w:' + k + ' w:val="single" w:sz="4" w:space="0" w:color="808080"/>').join('') + '</w:tblBorders>';
  return '<w:tbl><w:tblPr><w:tblW w:w="' + widths.reduce((a, x) => a + x, 0) + '" w:type="dxa"/>' + b + '<w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr>' + grid
    + rows.map(r => { let col = 0; return '<w:tr><w:trPr><w:cantSplit/></w:trPr>' + r.map(c => { const o = typeof c === 'string' ? { t: c } : c, n = o.span || 1, w = widths.slice(col, col + n).reduce((a, x) => a + x, 0); col += n; return cell(o.t, Object.assign({}, o, { w })); }).join('') + '</w:tr>'; }).join('') + '</w:tbl>' + p('', { sp: 60 });
}
const yn = (v, a = 'Yes', b = 'No') => (v === a ? TICK : BOX) + ' ' + a + '      ' + (v === b ? TICK : BOX) + ' ' + b;
const lines = (arr, n = 3) => { const a = (Array.isArray(arr) ? arr : String(arr || '').split(/\n|,\s*(?=\S)/)).filter(Boolean); while(a.length < n) a.push(''); return a.join('\n'); };

// ---------- the document ----------
export function lpaDocXml(d){
  const F = Object.assign({}, LPA_FIXED, d.fixed || {});
  const W2 = [3800, 5838], H = (t, o = {}) => p(t, Object.assign({ b: true, sz: 22, before: 160, sp: 80, keep: true }, o));
  const txt = (t, o = {}) => p(t, Object.assign({ sz: 20 }, o));
  const r2 = (n, l, v, o) => [{ t: n, w: 700 }, l, Object.assign({ t: v }, o || {})];
  const W3 = [700, 3600, 5338];
  let b = '';
  // PAGE 1: checklist
  b += p('Provider/Employer/CATHSSETA Workplace Based Learning Programme Agreement Checklist', { b: true, sz: 24, al: 'center', sp: 40 });
  b += p('(Completed document to be attached to agreement)', { i: true, sz: 18, al: 'center', sp: 160 });
  b += p([run('Learner Details:   ', { b: true, sz: 20 }), run('SETA FUNDED ' + (d.fund === 'SETA funded' ? TICK : BOX), { sz: 20 })]);
  b += p([run('Socio Economic Status:   ', { b: true, sz: 20 }), run('18.1 ' + (d.se === '18.1' ? TICK : BOX) + '     18.2 ' + (d.se === '18.2' ? TICK : BOX) + '     INDUSTRY FUNDED ' + (d.fund === 'Industry funded' ? TICK : BOX), { sz: 20 })]);
  b += p('A learner who is currently employed by the employer is termed an 18.1', { sz: 17, i: true, sp: 0 });
  b += p('A learner who is currently unemployed, is termed an 18.2 Learner', { sz: 17, i: true, sp: 120 });
  b += table([[{ t: 'Surname', b: true }, d.surname || '', { t: 'Names', b: true }, d.names || ''], [{ t: 'ID#', b: true }, { t: String(d.idno || '').split('').join('  '), span: 3 }]], [1300, 3519, 1300, 3519]);
  const ck = [['1','Employer submitted the original Agreement to the SETA.'],['2','All parties have initialed each page'],['3','Agreement is fully completed in black ink'],['4','Learner, Employer, and Provider/ Institution details are completed in full'],['5','All parties to the agreement have signed'],['6','There is a witness signature to each signatory (Page corners do not need witness initials)'],['7','The witness signatures are dated on the same day as the representative signature'],['8','Ensure all fields that are not applicable are marked "N/A" (Do not leave empty spaces)'],['9','The agreement is signed by all parties prior to the start date of the programme and where scratched out, all parties initialed']];
  const ck2 = [['10','Clear and legible certified ID Copy attached to each agreement'],['11','Clear and legible certified highest qualification copy submitted with agreement'],['12','Fixed Term Employment Contract submitted with the agreement in case of an 18(2) learner, confirmation of employment if 18.(1)'],['13','Fixed Term Employment Contract dates to correspond with learner agreement dates']];
  const ck3 = [['14','The copy of a learner agreement is signed by Specialist'],['15','A copy of the agreement is returned to the Employer'],['16','SETA copy of agreement is filled and electronic record of filling kept']];
  const CW = [600, 4438, 700, 700, 700, 700, 1800], hd = s => ({ t: s, b: true, shade: 'E9E4D4', sz: 17 });
  const crow = ([n, t]) => [{ t: n, sz: 16 }, { t: t, sz: 16 }, '', '', '', '', ''];
  b += table([[hd('A'), hd('Workplace Based Learning Programme Checklist (Attach to learner agreement)'), { t: 'Employer/ Provider', b: true, shade: 'E9E4D4', sz: 17, span: 2 }, { t: 'CATHSSETA', b: true, shade: 'E9E4D4', sz: 17, span: 2 }, hd('Comments')],
    [hd('ITEM'), hd('Learner Names and Surname: ' + (d.name || '')), hd('YES'), hd('NO'), hd('YES'), hd('NO'), hd('')]].concat(ck.map(crow), [[hd('B.'), { t: 'Attachments to the agreement', b: true, shade: 'E9E4D4', sz: 17, span: 6 }]], ck2.map(crow), [[hd('C.'), { t: 'Hard Copy Registration (For CATHSSETA office use only)', b: true, shade: 'E9E4D4', sz: 17, span: 6 }]], ck3.map(crow)), CW);
  b += table([[{ t: 'Checklist completed by company/provider representative (Full name):', b: true }, 'Print Full Name', 'Signature'], [{ t: 'Checklist completed by CATHSSETA ADMINISTRATOR (Full Name):', b: true }, 'Print Full Name', 'Signature'], [{ t: 'SMS Registration completed by CATHSSETA SPECIALIST (Full Name):', b: true }, 'Print Full Name', 'Signature']], [4038, 2800, 2800]);
  // PAGE 2+: Parts A to C
  b += H('PART A: INTERPRETATIONS', { br: true });
  b += txt('In this agreement, unless the context indicates otherwise, any word or expression to which a meaning has been assigned in the Skills Development Act, 1998 (act 97 of 1998) (‘the act’) or the SETA Workplace Based Learning Programme Agreement Regulations, 2018 (‘these regulations’) shall have the meaning so assigned.');
  b += H('PART B: DEFINITIONS');
  b += txt('For purposes of Workplace Based Learning Programme Agreements only:');
  [['“Apprenticeship”', ' means a period of workplace based learning culminating in an occupational qualification for a listed trade.'],
   ['“Candidacy”', ' means a period of workplace based learning undertaken by a graduate as part of the requirement for registration as a professional in the required professional designation as stipulated by a professional body.'],
   ['“Internship” for the “N Diploma”', ' means a period of workplace based learning undertaken as part of the requirement for the “N Diploma”.'],
   ['“Learnership”', ' means a period of workplace based learning culminating in an occupational qualification or part qualification.'],
   ['“Student Internship” Category A:', ' means a period of workplace based learning undertaking as part of the requirement for a Diploma, National Diploma, Higher Certificate, or Advanced Certificate as a vocational qualification stipulated in the Higher Education Qualifications Sub-Framework (HEQSF).'],
   ['“Student Internship” Category B:', ' means a period of workplace based learning undertaking as part of the requirement for a qualification.'],
   ['“Student Internship” Category C:', ' means a period of workplace based learning undertaking as part of the requirement for the occupational qualifications of the Quality Council for Trades and Occupations (QCTO).'],
   ['“Graduate Internship”:', ' means a period of a workplace based learning for the purposes allowing a person who has completed a post school qualification to gain workplace experience or exposure to enhance competency and/ or employability. This may include academic staff with existing qualifications that need industrial exposure or experience.'],
   ['Student Internship:', ' means a period of workplace based learning for a person who is enrolled at an education and training institution for a SAQA registered qualification and may include vocation work.']]
    .forEach(([a, c]) => { b += p([run(a, { b: true, sz: 20 }), run(c, { sz: 20 })]); });
  b += H('PART C: TERMS AND CONDITIONS OF AGREEMENT');
  b += H('1. Declaration of parties', { sz: 20 });
  b += txt('We understand that this Agreement is legally binding. We understand that it is an offence in terms of the Skills Development Act 97 of 1998 (‘the Act’) to provide false or misleading information in this Agreement. We agree to the following rights and duties.');
  b += H('2. Rights and duties of learners, employers and providers', { sz: 20 });
  const cl = (h, intro, items) => { b += H(h, { sz: 20 }); if(intro) b += txt(intro); items.forEach(([n, t]) => { b += p([run(n + ' ', { b: true, sz: 20 }), run(t, { sz: 20 })], { ind: n.split('.').length > 3 ? 900 : 400 }); }); };
  cl('2.1 Rights of the Learner', 'The learner has the right to:', [['2.1.1','Receive an induction of the workplace based learning programme,'],['2.1.2','Be educated and trained under the workplace based learning programme,'],['2.1.3','Have access to the required resources to receive training in terms of the learning programme,'],['2.1.4','Be assessed internally as specified and have access to the assessent results of the workplace based learning programme,'],['2.1.5','Have access to the final external summative assessments as specified in assessment specification,'],['2.1.6','If successful, be awarded as certificate of competence, by the relevant body,'],['2.1.7','In the case of an unemployed learner, receive an agreed workplace based learning programme allowance for the duration of the learning programme; and'],['2.1.8','Raise grievances in writing with the SETA concerning any shortcomings in the quality of the education and training under the workplace based learning programme.']]);
  cl('2.2 Duties of the Learner', 'The learner must;', [['2.2.1','Carry out all related work experience activities specified in the workplace based learning programme;'],['2.2.2','Comply with the employers workplace policies and procedures,'],['2.2.3','Be available for, participating in, all knowledge, practical skills and work experience activities required by the workplace based learning programme,'],['2.2.4','Complete timesheets and projects, and participate in all internal assessment activities that are required for the final internal summative assessments at the end of the workplace based learning programme, and'],['2.2.5','Be available for the final external summative assessments of occupational competence on the dates and place scheduled,']]);
  cl('2.3 Rights of the employer', 'The employer has the right to require the learner to:', [['2.3.1','Perform lawful duties in terms of this agreement; and'],['2.3.2','Comply with the rules and regulations concerning the employers working place policies and procedures,']]);
  cl('2.4 Duties of the Employer', 'The employer must;', [['2.4.1','Comply with all the duties in terms of the Act and applicable legislation including those listed hereunder unless other legislation exists that is applicable to the employer specifically:'],['2.4.1.1','Basic Conditions of Employment Act, 1997 (No. 75 of 1997);'],['2.4.1.2','Labour Relations Act (No. 66 of 1995);'],['2.4.1.3','Employment Equity Act (No. 55 of 1998);'],['2.4.1.4','Occupational Health and Safety Act (No. 85 of 1993) or Mine Health and Safety Act (No. 27 of 1996);'],['2.4.1.5','Compensation for Occupational Injuries and Diseases Act (No.130 of 1993);'],['2.4.1.6','Unemployment Insurance Act, 1996 (Act 30 of 1996)'],['2.4.2','Provide the facilities and resources required for the work experience components of the workplace-based learning programme;'],['2.4.3','Provide the learner with supervision and monitoring at work;'],['2.4.4','Release the learner during normal working hours to attend off-the-job components of the workplace-based leaning programme;'],['2.4.5','Complete the learner’s work records;'],['2.4.6','Keep up to date records of workplace learning and periodically discuss progress with the learner and provider'],['2.4.7','If the learner was not in the employment of the employer at the time of concluding this agreement, the employer must;'],['2.4.7.1','Enter into a contract of employment with the learner for the duration of the learning programme;'],['2.4.7.2','Advise the learner of the terms and conditions of his or her employment, including the learner allowance'],['2.4.7.3','Advise the learner of the terms of the employer’s workplace policies and procedures;'],['2.4.7.4','Pay the learner on time the agreed learner allowance for the duration of the learning programme; and'],['2.4.7.5','Apply the same disciplinary, grievance and dispute resolution procedures to the learner as to any other employee.'],['2.4.7.6','Submit the signed learning programme agreement to the SETA for registration.']]);
  cl('2.5 Rights of the Training Provider', 'The provider has the right to access the learner’s work experience records.', []);
  cl('2.6 Duties of the provider', 'The provider must;', [['2.6.1','Provide the knowledge and practical skills component specified in the workplace-based learning programme;'],['2.6.2','Provide the learner support as required by the workplace-based learning programme;'],['2.6.3','Record, monitor and retain details of the education and training provided to the learner in terms of the workplace-based learning programme and periodically discuss and record progress with the learner and the employer;'],['2.6.4','Conduct internal assessments for the knowledge and practical skills component specified in the workplace-based learning programme; and'],['2.6.5','Issue statement of results.']]);
  b += H('3. COMPLETION OR TERMINATION OF THIS AGREEMENT', { sz: 20 });
  [['3.1','This workplace-based learning programme agreement is completed;'],['3.1.1','On the date as stipulated in this agreement as completion date; or'],['3.1.2','On an earlier date if the learner has successfully completed the final external summative assessment and fulfilled all requirements associated with the specified workplace experience activities of the workplace-based learning programme'],['3.2','This workplace-based learning programme agreement is terminated if;'],['3.2.1','The learner is fairly dismissed by the employer for a reason related to the learner’s conduct or capacity as an employee; or'],['3.2.2','The SETA approves the termination of the agreement in terms of the SETA Workplace-Based Learning Programme Regulations.']]
    .forEach(([n, t]) => { b += p([run(n + ' ', { b: true, sz: 20 }), run(t, { sz: 20 })], { ind: n.length > 3 ? 900 : 400 }); });
  // PART D
  b += H('PART D: DETAILS OF THE LEARNING PROGRAMME AND THE PARTIES TO THIS AGREEMENT', { br: true });
  b += table([[{ t: [[p('Please take note of the following:', { b: true, sz: 19, sp: 60 }),
    p('If the learner is not already in the employ of the employer, the learner and employer must conclude a contract of employment.', { sz: 18, sp: 60 }),
    p('If the learner is an unmarried person under 18 years the the learner’s parent or guardian must party to this agreement and must complete section 2, the parent or guardian ceases to be party of the agreement once the learner turns 18.', { sz: 18, sp: 60 }),
    p('If a group of employers are party to this Agreement, one of the employers must perform the function of a lead employer. The lead employer must complete section 9 and details of the other employers must be attached on a separate sheet.', { sz: 18, sp: 60 }),
    p('If a group of providers are party to this Agreement, one of the providers must perform the function of lead provider. The lead training provider must complete section 4 and details of the providers must be attached on a separate sheet.', { sz: 18, sp: 60 })].join('')] }]], [9638]);
  b += H('4. Workplace Based Learning Programme Selection', { sz: 20 });
  b += table([[hd('No'), hd('Workplace Based Learning Programme Type'), hd('Place an X next to one Type')]].concat(LPA_TYPES.map((t, i) => [String(i + 1), t, { t: d.ptype === t ? 'X' : '', al: 'center', b: true }])), [900, 5938, 2800]);
  b += table([
    ['SETA responsible for agreement', F.seta],
    ['Qualification or part qualification title associated with agreement if applicable', F.qual],
    ['Qualification or part qualification SAQA ID number associated with agreement', F.saqa],
    ['Curriculum Registration Number associated with the agreement (to be completed by SETA)', ''],
    ['QCTO appointed Assessment Quality Partner (AQP) associated with the workplace-based agreement', F.aqp],
    ['Agreement start date (date SETA registers the agreement)', fill(d.start)],
    ['Agreement End date (subject to number of credits of qualification or part qualification or duration of curriculum)', fill(d.end)],
    ['Designation registered with SAQA if applicable', fill(d.desig)],
    ['Amount Allocated per Learner', fill(d.amount)]].map(([l, v]) => [{ t: l, b: true, sz: 18 }, v]), W2);
  b += H('5. Learner Details', { sz: 20 });
  const sa = d.citizen === 'Yes';
  b += table([
    r2('5.1', 'Names and Surname', fill(d.name) + '\n(As they appear on your ID)'),
    r2('5.2', 'Identity Number', fill(d.idno)),
    r2('5.3', 'Passport Number (Industry Funded)', d.passport || (sa ? 'N/A' : '')),
    r2('5.4', 'Date of birth', fill(d.dob)),
    r2('5.5', 'Sex', (d.sex === 'Male' ? TICK : BOX) + ' Male     ' + (d.sex === 'Female' ? TICK : BOX) + ' Female     ' + (d.sex === 'Other' ? TICK : BOX) + ' Other'),
    r2('5.6', 'Race', ['African','Indian','Coloured','White','Other'].map(r => (d.race === r ? TICK : BOX) + ' ' + r).join('   ')),
    r2('5.7', 'Other (specify)', d.race === 'Other' ? fill(d.raceOther) : (d.race ? 'N/A' : '')),
    r2('5.8', 'Do you have a disability as contemplated by the Employment Equity Act 55 of 1998?\nIf yes, specify and attach proof', yn(d.dis, 'YES', 'NO') + (d.dis === 'YES' ? '\n' + fill(disSpec(d)) : d.dis === 'NO' ? '\nN/A' : '\n')),
    r2('5.9', 'Last School attended / Year', fill(d.school) + (d.schoolYr ? '     Year: ' + d.schoolYr : '     Year:')),
    r2('5.10', 'Area of last School attended', fill(d.schoolArea)),
    r2('5.11', 'Residential, Home or Birth place Address', lines(d.home)),
    r2('5.12', 'Postal address (if different from above)', d.post ? lines(d.post) : (d.home ? 'N/A (same as above)' : lines(''))),
    r2('5.13', 'Local/District Municipality', fill(d.muni)),
    r2('5.14', 'Do you live in a Rural or Urban Area?', yn(d.urban, 'URBAN', 'RURAL')),
    r2('5.15', 'Email Address', fill(d.email)),
    r2('5.16', 'Learner contact number (As many contact numbers as possible)', fill(d.phone)),
    r2('5.17', 'Home Language', fill(d.lang)),
    r2('5.18', 'Are you a South African Citizen?', yn(d.citizen) + (d.citizen === 'No' ? '  (specify and attach documents indicating your status, for example: permanent residence, study permit, etc.): ' + fill(d.citTxt) : ''))], W3);
  const minor = d.minor === 'Yes', na = minor ? '' : 'N/A';
  b += H('6. Parent or Guardian details', { sz: 20, sp: 20 });
  b += p('(To be completed if learner is a minor – i.e. an unmarried person under 18 years)', { i: true, sz: 18 });
  b += table([r2('6.1', 'Full Names', minor ? fill(d.gName) : na), r2('6.2', 'Identity Number', minor ? fill(d.gId) : na), r2('6.3', 'Residential Address', minor ? lines(d.gAddr) : na), r2('6.4', 'Postal Address (if different from above)', minor ? lines(d.gPost) : na), r2('6.5', 'Telephone Numbers (home and work)', minor ? fill(d.gTel) : na), r2('6.6', 'Email address', minor ? fill(d.gEmail) : na)], W3);
  b += H('7. Employer details', { br: true, sz: 20 });
  b += table([r2('7.1', 'Legal name of Employer', F.legal), r2('7.2', 'Trading name (if different from above)', F.trading), r2('7.3', 'Workplace approval Number', F.wpa), r2('7.4', 'Approving SETA', F.wpaSeta), r2('7.5', 'Approval Date', F.wpaDate), r2('7.6', 'Approval Review Date', F.wpaReview),
    r2('7.7', 'Are you Liable for Skills Development Levies', yn('Yes')), r2('7.8', 'If yes, what is your Skills Development Levy (SDL) Number', F.sdl), r2('7.9', 'Name of SETA with which you are registered', F.seta), r2('7.10', 'What is the standard Industrial Classification (SIC) Code that applies to your core business', F.sic),
    r2('7.11', 'Are you acting as Lead Employer?', yn('Yes')), r2('7.12', 'Business Address', lines(F.addr)), r2('7.13', 'Employer GPS Coordinates', F.gps), r2('7.14', 'Postal Address if different from 7.12)', lines(F.post)), r2('7.15', 'Name of Contact Person', F.contact), r2('7.16', 'Telephone Number', F.tel), r2('7.17', 'Fax Number', F.fax), r2('7.18', 'Cell Number', F.cell), r2('7.19', 'Email Address', F.email)], W3);
  b += H('8. Provider / TVET/ University/ University of Technology Details', { sz: 20, sp: 20 });
  b += p('(For TVET/HEI Learners, only the Name of the Institution is compulsory in this section)', { i: true, sz: 18 });
  b += table([r2('8.1', 'Legal name of the Provider', F.legal), r2('8.2', 'Trading name (if different from above)', F.trading), r2('8.3', 'Are you acting as Lead Provider?', yn('Yes')), r2('8.4', 'Are you liable for skills development levies?', yn('Yes')), r2('8.5', 'If yes, what is your SDL Number?', F.sdl), r2('8.6', 'What is the Standard Industrial Classification (SIC) code that applies to your core business', F.sic),
    r2('8.7', 'Accreditation Council', F.accCouncil), r2('8.8', 'Accreditation Number', F.accNo), r2('8.9', 'Accreditation Review date', F.accReview), r2('8.10', 'Business Address', lines(F.addr)), r2('8.11', 'Training Provider GPS Coordinates', F.gps), r2('8.12', 'Postal Address if different from 8.10)', lines(F.post)), r2('8.13', 'Name of Contact Person', F.contact), r2('8.14', 'Telephone Number', F.tel), r2('8.15', 'Fax Number', F.fax), r2('8.16', 'Email Address', F.email)], W3);
  b += H('9. Contract of Employment', { br: true, sz: 20 });
  b += txt('a. Is the learner’s contract of employment specific to the period of the agreement?');
  b += txt('     Yes (specify) ' + (d.contract === 'Yes' ? (d.contractTxt || '_____________________') + '  ' + TICK : '_____________________  ' + BOX) + '        No ' + (d.contract === 'No' ? TICK : BOX), { ind: 300 });
  b += txt('b. If yes, attach a copy of the contract of employment');
  b += txt('c. Does the learner have a copy of the contract of employment?');
  b += txt('d. No (Explain) ' + (d.contractCopy === 'No' ? (d.contractCopyTxt || '______________________________') + '  ' + TICK : '______________________________  ' + BOX) + '        Yes ' + (d.contractCopy === 'Yes' ? TICK : BOX));
  b += H('10. Protection of personal information:', { sz: 20 });
  b += txt('a. By signing this agreement:');
  ['i. I hereby acknowledge that in compliance with the applicable legislation and specifically the Protection of Personal Information Act 2013, Act 4 of 2013 (POPI), CATHSSETA might be required to review, process, divulge and or share personal information with third parties or affiliates for purposes of this agreement.',
   'ii. I hereby give consent for the processing of personal information to CATHSSETA and CATHSSETA affiliates, to process such personal information for the purposes related to this agreement in line with POPI.',
   'iii. I understand my right to privacy and the right to have my personal information processed in accordance with the conditions for the lawful processing of personal information in terms of POPI and hereby give my unconditional consent to CATHSSETA to collect, process and divulge relevant personal information in line with POPI.',
   'I hereby indemnify CATHSSETA and CATHSSETA affiliates against any claims whatsoever relating to the processing of personal information in terms of this agreement.'].forEach(t => { b += txt(BOX + '  ' + t, { ind: 300 }); });
  b += txt('Learner has read and understands the POPI Act  ' + BOX, { b: true });
  b += H('11. Signatories', { br: true, sz: 20 });
  b += p('Learner and Guardian (for unmarried learners under the age of 18 years)', { b: true, sz: 19 });
  const S4 = [2200, 2619, 2200, 2619], big = { t: '\n\n' };
  b += table([[{ t: 'Learner’s Signature', b: true }, big, { t: 'Parent or Guardian’s Signature (only if the learner is a minor)', b: true }, minor ? big : { t: 'N/A' }], [{ t: 'Date', b: true }, '', { t: 'Date', b: true }, minor ? '' : 'N/A'], [{ t: 'Witness Signature', b: true }, big, { t: 'Witness Signature', b: true }, minor ? big : { t: 'N/A' }], [{ t: 'Date', b: true }, '', { t: 'Date', b: true }, minor ? '' : 'N/A']], S4);
  b += p('Employer and Training Provider', { b: true, sz: 19 });
  b += p('The training Provider section is Not Compulsory for Work Integrated Learning and Internship Learners', { i: true, sz: 17 });
  b += table([[{ t: 'Employer or Lead Employer’s Signature', b: true }, big, { t: 'Skills Development Provider or Lead Skills Development Provider’s Signature', b: true }, big], [{ t: 'Date', b: true }, '', { t: 'Date', b: true }, ''], [{ t: 'Witness Signature', b: true }, big, { t: 'Witness Signature', b: true }, big], [{ t: 'Date', b: true }, '', { t: 'Date', b: true }, '']], S4);
  b += H('FOR OFFICE USE ONLY', { br: true });
  b += table([['Captured By:', ''], ['Date of Approval/ Registration:', ''], ['Approved by (Specilaist):', ''], ['Signature (Specialist ):', '\n']].map(([l, v]) => [{ t: l, b: true }, v]), W2);
  // sections: first page (checklist) uses the LPM-FM-001 footer; the rest the WBLPA header and initials footer
  const sect = '<w:sectPr><w:headerReference w:type="default" r:id="rIdH1"/><w:headerReference w:type="first" r:id="rIdH0"/><w:footerReference w:type="default" r:id="rIdF1"/><w:footerReference w:type="first" r:id="rIdF0"/>'
    + '<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1300" w:right="1134" w:bottom="1600" w:left="1134" w:header="567" w:footer="400" w:gutter="0"/><w:titlePg/></w:sectPr>';
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:body>' + b + sect + '</w:body></w:document>';
}

const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
const fld = c => '<w:r><w:rPr><w:sz w:val="14"/></w:rPr><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:rPr><w:sz w:val="14"/></w:rPr><w:instrText xml:space="preserve"> ' + c + ' </w:instrText></w:r><w:r><w:rPr><w:sz w:val="14"/></w:rPr><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:rPr><w:sz w:val="14"/></w:rPr><w:t>1</w:t></w:r><w:r><w:rPr><w:sz w:val="14"/></w:rPr><w:fldChar w:fldCharType="end"/></w:r>';
function ftTable(rows){
  const sm = (t, b) => p(t, { sz: 14, b, sp: 0 });
  const tc = (inner, w) => '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/></w:tcPr>' + inner + '</w:tc>';
  const bd = '<w:tblBorders>' + ['top','left','bottom','right','insideH','insideV'].map(k => '<w:' + k + ' w:val="single" w:sz="2" w:space="0" w:color="999999"/>').join('') + '</w:tblBorders>';
  return '<w:tbl><w:tblPr><w:tblW w:w="9638" w:type="dxa"/>' + bd + '<w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid><w:gridCol w:w="1700"/><w:gridCol w:w="3119"/><w:gridCol w:w="1700"/><w:gridCol w:w="3119"/></w:tblGrid>'
    + rows.map(r => '<w:tr>' + r.map((c, i) => tc(c === 'PAGE' ? '<w:p><w:pPr><w:spacing w:after="0"/></w:pPr><w:r><w:rPr><w:sz w:val="14"/></w:rPr><w:t xml:space="preserve">Page </w:t></w:r>' + fld('PAGE') + '<w:r><w:rPr><w:sz w:val="14"/></w:rPr><w:t xml:space="preserve"> of </w:t></w:r>' + fld('NUMPAGES') + '</w:p>' : sm(c, i % 2 === 0), i % 2 ? 3119 : 1700)).join('') + '</w:tr>').join('') + '</w:tbl>';
}
function hdrXml(first){
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr ' + NS + '>' + (first ? p('', { sp: 0 })
    : p('WORKPLACE-BASED LEARNING PROGRAMME AGREEMENT (Excluding Bursaries & Skills Programmes)', { b: true, sz: 18, al: 'center', sp: 0 })) + '</w:hdr>';
}
function ftrXml(first, who){
  const rows = first
    ? [['Document Title', 'CATHSSETA Learning Programmes Agreement', 'Document Number', 'LPM-FM-001'], ['Date Compiled', '01 April 2019', 'Page Number', 'PAGE'], ['*Last Revision Date', '17 July 2018', 'Revision Number', 'Rev 01'], ['Access', 'Controlled', 'Review:', 'LPM'], ['Approval:', 'EM:SD', '', '']]
    : [['Document Title', 'CATHSSETA Workplace Based -Learning Programmes Agreement', 'Document Number', 'WBLPA- A&M 001/2020'], ['Date Compiled', '01 March 2018', 'Page Number', 'PAGE'], ['*Last Revision Date', '21 October 2020', 'Revision Number', 'Rev 01/2020'], ['Access', 'Controlled', 'Review:', 'WBLPA'], ['Approval:', 'Administration & Management', '', '']];
  const init = first ? '' : p('Learner Initials  [        ]          Provider Initials  [        ]          Employer Initials  [        ]', { sz: 17, b: true, al: 'center', sp: 60 });
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ' + NS + '>' + init + ftTable(rows) + p(who || '', { sz: 13, i: true, al: 'right', sp: 0 }) + '</w:ftr>';
}

// ---------- stored ZIP ----------
const CRC = (() => { const t = new Uint32Array(256); for(let n = 0; n < 256; n++){ let c = n; for(let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(u8){ let c = 0xFFFFFFFF; for(let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
export function zipStore(files){
  const enc = new TextEncoder(), parts = [], central = []; let off = 0;
  const le = (n, b) => { const a = new Uint8Array(b); for(let i = 0; i < b; i++) a[i] = (n >>> (8 * i)) & 255; return a; };
  for(const [name, text] of files){
    const nm = enc.encode(name), data = enc.encode(text), crc = crc32(data);
    const head = [le(0x04034b50, 4), le(20, 2), le(0x0800, 2), le(0, 2), le(0, 2), le(0x21, 2), le(crc, 4), le(data.length, 4), le(data.length, 4), le(nm.length, 2), le(0, 2), nm];
    const len = head.reduce((a, x) => a + x.length, 0) + data.length;
    parts.push(...head, data);
    central.push(le(0x02014b50, 4), le(20, 2), le(20, 2), le(0x0800, 2), le(0, 2), le(0, 2), le(0x21, 2), le(crc, 4), le(data.length, 4), le(data.length, 4), le(nm.length, 2), le(0, 2), le(0, 2), le(0, 2), le(0, 2), le(0, 4), le(off, 4), nm);
    off += len;
  }
  const cl = central.reduce((a, x) => a + x.length, 0);
  const end = [le(0x06054b50, 4), le(0, 2), le(0, 2), le(files.length, 2), le(files.length, 2), le(cl, 4), le(off, 4), le(0, 2)];
  const all = [...parts, ...central, ...end], out = new Uint8Array(all.reduce((a, x) => a + x.length, 0)); let p2 = 0;
  for(const a of all){ out.set(a, p2); p2 += a.length; }
  return out;
}

// The .docx bytes for one learner.
export function lpaDocx(d){
  const ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>'
    + ['header0','header1'].map(h => '<Override PartName="/word/' + h + '.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>').join('')
    + ['footer0','footer1'].map(h => '<Override PartName="/word/' + h + '.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>').join('')
    + '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>';
  const rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>';
  const drels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdS" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rIdT" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>'
    + '<Relationship Id="rIdH0" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header0.xml"/><Relationship Id="rIdH1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>'
    + '<Relationship Id="rIdF0" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer0.xml"/><Relationship Id="rIdF1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/></Relationships>';
  const styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Arial" w:cs="Arial"/><w:sz w:val="20"/><w:szCs w:val="20"/><w:lang w:val="en-ZA"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="100" w:line="252" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>';
  const settings = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:updateFields w:val="true"/><w:defaultTabStop w:val="720"/></w:settings>';
  const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  const core = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>CATHSSETA Workplace Based Learning Programme Agreement - ' + X(d.name || '') + '</dc:title><dc:creator>LWEC Learning Portal</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">' + now + '</dcterms:created></cp:coreProperties>';
  const who = (d.name || '') + (d.idno ? ' (' + d.idno + ')' : '') + ' · SAQA ' + LPA_FIXED.saqa;
  return zipStore([['[Content_Types].xml', ct], ['_rels/.rels', rels], ['word/document.xml', lpaDocXml(d)], ['word/_rels/document.xml.rels', drels], ['word/styles.xml', styles], ['word/settings.xml', settings],
    ['word/header0.xml', hdrXml(true)], ['word/header1.xml', hdrXml(false)], ['word/footer0.xml', ftrXml(true, who)], ['word/footer1.xml', ftrXml(false, who)], ['docProps/core.xml', core]]);
}

/* Checking the agreement PDF that CIMS generates against the portal details (text read with pdf.js). */
const MONTHS=['january','february','march','april','may','june','july','august','september','october','november','december'];
// Ways a dd/mm/yyyy date may be written in the PDF (after spaces and punctuation are removed).
export function dateForms(s){
  const m=String(s||'').match(/(\d{1,2})\D(\d{1,2})\D(\d{4})/); if(!m) return [];
  const d=m[1].padStart(2,'0'), mo=m[2].padStart(2,'0'), y=m[3], mn=MONTHS[+mo-1]||'';
  return [d+mo+y, y+mo+d, +m[1]+mn+y, d+mn+y, +m[1]+mn.slice(0,3)+y, d+mn.slice(0,3)+y];
}
// Compare the agreement text with the portal details. Returns rows {l, s:'ok'|'miss', v}.
export function lpaCompare(text, v){
  const t=String(text||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''), flat=t.replace(/[^a-z0-9@]/g,''), dig=t.replace(/\D/g,'');
  const rows=[], add=(l, val, ok)=>{ if(String(val||'').trim()) rows.push({l, v:String(val), s: ok? 'ok' : 'miss'}); };
  const nameW=String(v.name||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').split(/[^a-z]+/).filter(w=>w.length>1);
  add('Names and surname', v.name, nameW.length && nameW.every(w=>flat.includes(w)));
  add('ID number', v.idno, String(v.idno||'').replace(/\D/g,'').length>=6 && dig.includes(String(v.idno).replace(/\D/g,'')));
  add('Date of birth', v.dob, dateForms(v.dob).some(f=>flat.includes(f)));
  add('Email', v.email, flat.includes(String(v.email||'').toLowerCase().replace(/[^a-z0-9@]/g,'')));
  const ph=String(v.phone||'').split(/[\/,;]|\bor\b/).map(p=>p.replace(/\D/g,'')).filter(p=>p.length>=9);
  add('Contact number', v.phone, ph.length && ph.every(p=>dig.includes(p.slice(-9))));
  add('Agreement start date', v.start, dateForms(v.start).some(f=>flat.includes(f)));
  add('Agreement end date', v.end, dateForms(v.end).some(f=>flat.includes(f)));
  add('SAQA ID', '71549', flat.includes('71549'));
  add('LWEC SDL number', LPA_FIXED.sdl, flat.includes(LPA_FIXED.sdl.toLowerCase()));
  add('LWEC accreditation number', LPA_FIXED.accNo, flat.includes(LPA_FIXED.accNo.toLowerCase().replace(/[^a-z0-9]/g,'')));
  return rows;
}
