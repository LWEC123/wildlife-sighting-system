# Generates nvc-units.js: tailored PoE + observed practical for QCTO 900026 New Venture Creation (SP900026)
import json, re, sys
tag_path, out = sys.argv[1], sys.argv[2]
def norm(t): return re.sub(r'\s+','-',t.strip().upper())
outcomes=[]
for l in open(tag_path, encoding='utf-8'):
    if '=' not in l: continue
    k,v=l.split('=',1); v=v.strip(); v=re.sub(r'^[^:]*:\s*','',v,1)
    outcomes.append([norm(k), v])
codes={c for c,_ in outcomes}
def C(*xs):
    r=[norm(x) for x in xs]
    for x in r: assert x in codes, x
    return r
rows=[
 ("PM-01 Self-assessment: own strengths and weaknesses", C('PM01-IAC0101','PM01-IAC0102','KM01-IAC0201'),
  ["The self-assessment form is completed in full and signed",
   "Own strengths and weaknesses are named from the form",
   "Explains how each strength and weakness affects starting a hunting outfitting business"],
  "Complete the PM-01 self-assessment form honestly. Practise saying your two biggest strengths and two biggest weaknesses, and how each one will help or hurt your outfitting business (for example: strong tracking skills, but weak with computers or money)."),
 ("PM-01 Role-play: making up for a weakness", C('PM01-IAC0103','KM05-IAC0201','KM05-IAC0206'),
  ["!Takes part in the role-play with the assessor or a fellow learner (for example a hunter phoning for a quote, or a landowner negotiation)",
   "Uses a plan or tool to make up for a personal weakness (for example the pricing calculator, a checklist or asking a partner)",
   "Stays calm, polite and honest, and handles a disagreement in a fair way"],
  "Choose the weakness you will work on. Practise the role-play with your mentor: answer a hunter's questions about price and what is included, and agree the landowner's share without losing your temper."),
 ("PM-01 Presenting the chosen business idea", C('PM01-IAC0201','KM01-IAC0103','KM01-IAC0301','KM01-IAC0303'),
  ["Presents one business idea (for example plains game outfitting on a named farm or area)",
   "Gives the reasons for the choice with at least two pros and two cons",
   "Links the idea to own strengths and weaknesses, the market and the barriers to starting"],
  "Prepare a short presentation (3 to 5 minutes, paper or slides): your idea, why you chose it, its pros and cons, and how it fits your own strengths. Practise it aloud twice."),
 ("PM-02 Costing and pricing a hunting package", C('PM02-IAC0101','KM04-IAC0302','KM04-IAC0303','KM04-IAC0304','KM04-IAC0305','KM04-IAC0306'),
  ["Lists the fixed costs and the daily (variable) costs of the hunt",
   "Works out the full cost per hunter day (by hand or with the LWEC Outfitter Pricing Calculator)",
   "Sets a daily rate and package price that is higher than the cost, and works out the profit and margin",
   "Shows VAT correctly: daily rates standard-rated; trophy fees and dip-and-pack zero-rated only when exported"],
  "Work through the Mopane Ridge example in the pricing calculator picture guide, then do the same for your own idea. Bring your filled-in calculator or workings, and be ready to explain every number."),
 ("PM-02 Income, expenditure and profit-and-loss statement", C('PM02-IAC0201','PM02-IAC0202','KM04-IAC0202','KM04-IAC0206'),
  ["Every income and expense item is shown in the right place and for the right month",
   "The profit or loss is worked out correctly",
   "The result is explained with notes (why it was a profit or loss, and what to change)"],
  "Use the PM-02 monthly statement exercise. Check your totals twice and write one or two notes that explain the result."),
 ("PM-02 Bookkeeping: categories, ledgers and trial balance", C('PM02-IAC0301','PM02-IAC0302','PM02-IAC0303','KM04-IAC0109','KM04-IAC0101'),
  ["Each entry is given the correct category",
   "Each entry is posted to the correct ledger account",
   "The trial balance balances (total debits equal total credits)",
   "Business and personal money are kept apart"],
  "Practise posting the PM-02 transactions to the ledger accounts and drawing up the trial balance. If it does not balance, look for missed, doubled or swapped entries."),
 ("PM-03 Business plan for a hunting outfitting business", C('PM03-IAC0101','KM03-IAC0101','KM03-IAC0102','KM03-IAC0203','KM02-IAC0202'),
  ["All sections of the business plan format are completed (business, market and competitors, marketing, operations, legal and permits, finances, risks)",
   "The financial section includes costs, prices and a correct break-even in hunter days",
   "The plan is presented clearly and questions are answered with confidence"],
  "Complete every section of the PM-03 business plan template for your own outfitting idea. Use your PM-02 prices for the finances. Practise presenting it in about 10 minutes."),
 ("Knowledge, ethics and professional conduct", C('KM05-IAC0101','KM05-IAC0104','KM05-IAC0105','KM03-IAC0101-(KT03)*','KM02-IAC0301*'),
  ["!Is punctual and prepared, with all documents on the day",
   "Explains ethical and honest dealing with hunters, landowners and staff",
   "Explains how to give good customer service and keep hunters coming back",
   "Gives a SMART goal for the business"],
  "Revise KM-03 (customer service) and KM-05 (ethics and negotiation) from your learner guides. Be ready to give an outfitting example for each point."),
]
obs=[[t, ', '.join(c), '; '.join(x.lstrip('!') for x in ticks)] for t,c,ticks,_ in rows]
unit={"cid":"us900026","code":"SP900026","type":"business","noClient":True,"noChoice":True,
 "title":"New Venture Creation (QCTO curriculum 900026-000-01-00), Hunting Outfitter examples","credits":32,"nqf":2,
 "choice":"Outfitting business idea","outcomes":outcomes,"obs":obs,
 "logRule":"PM-01, PM-02 and PM-03 project tasks completed and uploaded on the portal, each signed by the mentor or facilitator.",
 "retitle":{
  "U-PLAN":{"title":"PM project evidence: self-assessment, costing and pricing, books and business plan",
   "brief":["PM-01: your completed self-assessment form and your business idea presentation.",
            "PM-02: your costing and pricing (calculator printout or workings), your income and expenditure statement, ledger accounts and trial balance.",
            "PM-03: your completed business plan.",
            "Black out any real client's personal details."]},
  "U-WB":{"title":"PM-01 to PM-03 project guides: completed tasks with evidence",
   "brief":["Every task in the PM-01, PM-02 and PM-03 project guides, completed and signed by your mentor or facilitator.","Upload the completed guides (Word or PDF) and the evidence they ask for."]},
  "A-OBS":{"title":"Practical assessment: assessor checklist for PM-01 to PM-03 (role-play, presentations, workings)"},
  "L-REFL":{"title":"Reflective report on the practical projects (what went well, what to improve)"},
  "A-LOG":{"title":"Workplace logbook: project tasks signed by the mentor or facilitator"}}}
prac={"minutes":"About 60 to 90 minutes: role-play, two short presentations and a check of your workings, plus 15 to 30 minutes of oral questions",
 "clients":"Your assessor (and a fellow learner or the facilitator for the role-play)",
 "day":["Upload your PM-01, PM-02 and PM-03 evidence before the day.",
        "Show your assessor your self-assessment form and do the role-play.",
        "Present your business idea (PM-01).",
        "Explain your costing, daily rate and package price, your statement and your trial balance (PM-02).",
        "Present your business plan and break-even (PM-03).",
        "Oral questions and verbal feedback. You and your assessor sign the checklist on the assessor's phone.",
        "Within 24 hours: write your self-evaluation in the portal."],
 "bring":["Your completed PM-01, PM-02 and PM-03 project guides","Your pricing calculator printout or workings","A calculator","Your business plan (printed or on your phone)","Your LWEC learner ID"],
 "safety":["Never show or upload real personal information of clients (POPIA, Act 4 of 2013); black it out.","Be honest about your own work: everything you present must be your own (declaration of authenticity)."],
 "rows":[{"codes":c,"ticks":ticks,"prep":p,**({"crit":True} if 'conduct' in t.lower() else {})} for t,c,ticks,p in rows]}
js=("/* Generated 8 Dec 2026 by gen_nvc.py from NVC_Tag_Key.txt and the PM-01..PM-03 project guides:\n"
    "   the tailored PoE and practical assessment for the QCTO New Venture Creation curriculum 900026\n"
    "   (portal course us900026, code SP900026), with Hunting Outfitter examples. Public: NO memos here\n"
    "   (the oral-question memo is loaded by staff into testkeys/oral_us900026).\n"
    "   UNITS_NVC feeds POE_UNITS (poe-defs.js); PRAC_NVC feeds PRAC (prac-defs.js). Row i of PRAC_NVC.SP900026.rows\n"
    "   belongs to UNITS_NVC.SP900026.obs[i]. */\n"
    "export const UNITS_NVC = "+json.dumps({"SP900026":unit},indent=1,ensure_ascii=False)+";\n"
    "export const PRAC_NVC = "+json.dumps({"SP900026":prac},indent=1,ensure_ascii=False)+";\n")
open(out,'w',encoding='utf-8').write(js)
print(len(outcomes),'outcomes',len(rows),'rows')
