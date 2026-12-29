// 🆕 29/12/2026 بيبني data/medawix-interactions.json من خانة «Drug Interactions» فى نشرات FDA (openFDA، CC0).
// node tools/medawix-interactions.mjs <فولدر الخام> [--print]
// القاعدة: بنقتبس جملة النشرة زي ما هي. مفيش درجة خطورة ولا نصيحة من عندنا، و«مفيش جملة» معناها «مالقيناش» مش «آمن».
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
export const NAMES = { paracetamol: ['acetaminophen'], salbutamol: ['albuterol'], aspirin: ['acetylsalicylic acid'], cephalexin: ['cefalexin'], acyclovir: ['aciclovir'], cyclosporine: ['cyclosporin', 'ciclosporin'], rifampicin: ['rifampin'], glibenclamide: ['glyburide'], 'ethinyl estradiol': ['ethinylestradiol'],
  chlorpheniramine: ['chlorphenamine'], valproate: ['sodium valproate', 'valproic acid', 'divalproex'], 'ursodeoxycholic acid': ['ursodiol'], sulfamethoxazole: ['sulphamethoxazole'], torsemide: ['torasemide'], alendronate: ['alendronic acid'] };
const ALL = 'paracetamol hydrochlorothiazide metformin amoxicillin amlodipine diclofenac valsartan ibuprofen rosuvastatin ezetimibe atorvastatin esomeprazole pregabalin azithromycin levofloxacin ceftriaxone empagliflozin omeprazole gabapentin glimepiride ciprofloxacin simvastatin etoricoxib levetiracetam sildenafil olmesartan ketoprofen metronidazole salbutamol pantoprazole tadalafil montelukast bisoprolol perindopril pioglitazone olanzapine quetiapine linagliptin vildagliptin rivaroxaban warfarin digoxin amiodarone clopidogrel aspirin spironolactone clarithromycin fluconazole carbamazepine methotrexate'.split(' ')
  .concat('pseudoephedrine chlorpheniramine aripiprazole risperidone ramipril dapagliflozin moxifloxacin escitalopram vonoprazan ondansetron famotidine fexofenadine vardenafil irbesartan desloratadine cephalexin losartan dextromethorphan cefadroxil linezolid loratadine meloxicam atomoxetine cefdinir furosemide ethinyl_estradiol prednisolone candesartan trimethoprim sulfamethoxazole dexamethasone atenolol diphenhydramine carvedilol apixaban theophylline fluoxetine febuxostat clindamycin indapamide venlafaxine alogliptin acyclovir duloxetine alendronate cetirizine nitazoxanide rifaximin solifenacin metoclopramide alprazolam donepezil nebivolol levocetirizine cefixime valproate piroxicam cefuroxime telmisartan glibenclamide sitagliptin repaglinide captopril lornoxicam cilostazol tramadol topiramate ivabradine tinidazole lamotrigine tamsulosin ursodeoxycholic_acid lansoprazole sertraline levodopa rifampicin doxazosin levothyroxine enalapril citalopram rabeprazole gliclazide verapamil erythromycin itraconazole colchicine paroxetine celecoxib phenytoin torsemide isotretinoin doxycycline lisinopril diltiazem metoprolol propranolol allopurinol azathioprine lithium cyclosporine'.split(' ').map((x) => x.replace('_', ' '))); // 29/12: من 50 لـ 150
// اسم المجموعة زي ما النشرات بتكتبه ← أعضاؤها من القايمة
const CLASSES = [
  [/\bNSAIDs?\b|non-?\s?steroidal anti-?\s?inflammatory|COX-2 inhibitors?/i, 'NSAIDs', 'diclofenac ibuprofen ketoprofen etoricoxib meloxicam piroxicam celecoxib lornoxicam'],
  [/\bACE[- ]inhibitors?\b|angiotensin[- ]converting[- ]enzyme/i, 'ACE inhibitors', 'perindopril ramipril captopril enalapril lisinopril'],
  [/angiotensin (II )?(receptor|type)[^.;]{0,20}(blockers?|antagonists?)|\bARBs?\b/i, 'ARBs', 'valsartan olmesartan irbesartan losartan candesartan telmisartan'],
  [/thiazide/i, 'thiazides', 'hydrochlorothiazide'], [/(?<!non-?\s?)potassium[- ]sparing/i, 'potassium-sparing diuretics', 'spironolactone'], [/loop diuretic/i, 'loop diuretics', 'furosemide torsemide'], [/(?<!sparing )(?<!loop )(?<!thiazide )(?<!thiazide-type )\bdiuretics\b/i, 'diuretics', 'hydrochlorothiazide indapamide furosemide torsemide'],
  [/beta[- ]?(adrenergic )?(receptor )?block/i, 'beta-blockers', 'bisoprolol atenolol carvedilol nebivolol metoprolol propranolol'], [/calcium channel block/i, 'calcium channel blockers', 'amlodipine verapamil diltiazem'],
  [/dihydropyridine/i, 'dihydropyridines', 'amlodipine'], [/macrolide/i, 'macrolides', 'azithromycin clarithromycin erythromycin'], [/quinolone/i, 'quinolones', 'levofloxacin ciprofloxacin moxifloxacin'], [/proton[- ]pump inhibitors?|\bPPIs?\b/i, 'PPIs', 'omeprazole esomeprazole pantoprazole lansoprazole rabeprazole'],
  [/HMG[- ]CoA|\bstatins?\b/i, 'statins', 'atorvastatin rosuvastatin simvastatin'], [/phosphodiesterase|PDE-?5/i, 'PDE5 inhibitors', 'sildenafil tadalafil vardenafil'],
  [/anticoagula/i, 'anticoagulants', 'warfarin rivaroxaban apixaban'], [/antiplatelet (agents?|drugs?|therap)|platelet aggregation inhibitor/i, 'antiplatelets', 'clopidogrel aspirin cilostazol'], [/\bsalicylates?/i, 'salicylates', 'aspirin'],
  [/sulfonylurea|insulin secretagogue/i, 'sulfonylureas', 'glimepiride glibenclamide gliclazide'], [/insulin secretagogue/i, 'insulin secretagogues', 'repaglinide'], [/antidiabetic|hypoglycemic agents?/i, 'antidiabetics', 'glimepiride metformin pioglitazone linagliptin vildagliptin empagliflozin glibenclamide gliclazide repaglinide sitagliptin alogliptin dapagliflozin'],
  [/azole antifungal/i, 'azole antifungals', 'fluconazole itraconazole'], [/CNS depressants?|central nervous system depressants?/i, 'CNS depressants', 'pregabalin gabapentin olanzapine quetiapine alprazolam tramadol diphenhydramine chlorpheniramine cetirizine levocetirizine risperidone aripiprazole'],
  [/antihypertensive (agents?|drugs?|medic|therap)|antihypertensives\b/i, 'antihypertensives', 'amlodipine valsartan olmesartan perindopril bisoprolol hydrochlorothiazide spironolactone ramipril captopril enalapril lisinopril irbesartan losartan candesartan telmisartan atenolol carvedilol nebivolol metoprolol propranolol indapamide doxazosin verapamil diltiazem'], [/antiarrhythmic/i, 'antiarrhythmics', 'amiodarone'],
  // 29/12 مع الـ 100 الجداد
  [/\bSSRIs?\b|selective serotonin[- ]reuptake/i, 'SSRIs', 'escitalopram citalopram fluoxetine sertraline paroxetine'], [/\bSNRIs?\b|serotonin[- ](and |\/)?\s?norepinephrine[- ]reuptake/i, 'SNRIs', 'venlafaxine duloxetine'],
  [/serotonergic (drug|agent|medic)/i, 'serotonergic drugs', 'escitalopram citalopram fluoxetine sertraline paroxetine venlafaxine duloxetine tramadol linezolid'],
  [/\bopioids?\b/i, 'opioids', 'tramadol'], [/benzodiazepine/i, 'benzodiazepines', 'alprazolam'], [/corticosteroid|glucocorticoid/i, 'corticosteroids', 'prednisolone dexamethasone'],
  [/(oral|hormonal|estrogen[- ]containing) contracepti|\bestrogens?\b/i, 'oral contraceptives', 'ethinyl estradiol'], [/antipsychotic|neuroleptic(?! malig)/i, 'antipsychotics', 'olanzapine quetiapine risperidone aripiprazole'],
  [/sympathomimetic|adrenergic and serotonergic/i, 'sympathomimetics', 'pseudoephedrine'], [/tetracyclines?\b/i, 'tetracyclines', 'doxycycline'], [/penicillins?\b/i, 'penicillins', 'amoxicillin'], [/cephalosporins?\b/i, 'cephalosporins', 'ceftriaxone cephalexin cefadroxil cefdinir cefixime cefuroxime'],
  [/anticholinergic|antimuscarinic/i, 'anticholinergics', 'solifenacin diphenhydramine'], [/cholinesterase inhibitor/i, 'cholinesterase inhibitors', 'donepezil'], [/alpha[- ]?(1|adrenergic)?[- ]?(adrenergic )?(receptor )?block/i, 'alpha-blockers', 'doxazosin tamsulosin'],
  [/xanthine oxidase inhibitor/i, 'xanthine oxidase inhibitors', 'allopurinol febuxostat'], [/H2[- ]?(receptor )?(antagonist|block)|histamine[- ]2/i, 'H2 blockers', 'famotidine'],
  [/strong (inhibitors? of (CYP ?|cytochrome P450 )3A4?|(CYP ?|cytochrome P450 (\(CYP\) )?)3A4?( (and|or) [\w-]+)?( isoenzyme)? inhibitor)/i, 'strong CYP3A4 inhibitors', 'clarithromycin itraconazole'], [/moderate CYP ?3A4? inhibitor|moderate inhibitors? of CYP ?3A4?/i, 'moderate CYP3A4 inhibitors', 'erythromycin fluconazole diltiazem verapamil'],
  [/(strong |potent )?CYP ?3A4? inducer|inducers? of CYP ?3A4?/i, 'CYP3A4 inducers', 'rifampicin carbamazepine phenytoin'], [/(strong|potent) (inhibitors? of )?CYP ?2D6( inhibitor)?/i, 'strong CYP2D6 inhibitors', 'fluoxetine paroxetine'], [/CYP ?1A2 inhibitor|inhibitors? of CYP ?1A2/i, 'CYP1A2 inhibitors', 'ciprofloxacin'], [/CYP ?2C19 inhibitor/i, 'CYP2C19 inhibitors', 'omeprazole esomeprazole fluconazole vonoprazan'],
  // الأعضاء = اللي نشرته هو نفسه بتقول إنه بيطوّل QT (خانة Warnings)
  [/(drugs|medications|agents)[^.;]{0,45}prolong[^.;]{0,12}QT|QT[- ]prolonging (drug|agent)/i, 'QT-prolonging drugs', 'amiodarone ciprofloxacin levofloxacin moxifloxacin azithromycin clarithromycin erythromycin citalopram fluoxetine ondansetron fluconazole']
].map(([re, name, m]) => ({ re, name, has: new Set(m.split(' ')) }));
const NEG = /\bno (clinically |significant|statistically |pharmacokinetic |evidence|dos(e|age) adjust|effect|interaction|change|meaningful|apparent|relevant)|did not|does not|do not (affect|alter|appear)|not (been )?(significantly|substantially|affect|alter|observed|expected|clinically|associated|necessary|recommended for)|without (affecting|any)|not to (affect|alter)|unaffected|neither|conducted to assess|had no|not studied|unlikely|small (decrease|augmentation|\(mean)|is limited\b|unknown whether|not (been )?evaluated|not anticipated|insignificant|was not conducted|not necessitate|adjustment for \w+ is not|adjustment not needed|not to interact|do not suggest|false-positive/i;
// جمل بتذكر الاسم من غير ما تقول حاجة، أو جدول اتفرد من غير أعمدته ← ندوّر على جملة أحسن
const JUNK = /^(Table \d+ provides|Examples?\b)|trial enrolled|package insert for|irinotecan|^Table \d+:? Examples of|additional benefit|studies have been conducted|variable effect has been seen|A decrease in metoprolol and propranolol|(Decrease exposure.*){3}|: \d+(\.\d+)?: \d/i;
const SAYS = /increas|decreas|risk|avoid|monitor|\bmay\b|\bcan\b|should|reduc|contraind|caution|recommend|toxic|enhanc|hypo|bleed|effect|inhibit|interact|impair/i;
// اتقروا بالعين 29/12 وجملتهم مش بتقول تداخل بين الاتنين (تجربة من غير أثر، أو الكلام عن حاجة تالتة). «نشرة>التاني»
export const SKIP = new Set(['omeprazole>amoxicillin', 'omeprazole>clarithromycin', 'fluconazole>azithromycin', 'levofloxacin>digoxin', 'clopidogrel>pantoprazole', 'ibuprofen>methotrexate', 'simvastatin>ezetimibe', 'carbamazepine>bisoprolol', 'fluconazole>rosuvastatin', 'ketoprofen>hydrochlorothiazide', 'spironolactone>hydrochlorothiazide', 'digoxin>amlodipine', 'amlodipine>warfarin', 'amiodarone>rosuvastatin',
  // 29/12 الـ 100 الجداد (747 جملة اتقروا)
  'clarithromycin>erythromycin', 'clopidogrel>lansoprazole', 'cyclosporine>amlodipine', 'cyclosporine>dexamethasone', 'erythromycin>rosuvastatin', 'duloxetine>levofloxacin', 'duloxetine>moxifloxacin', 'escitalopram>citalopram', 'fluconazole>ethinyl estradiol', 'fluoxetine>quetiapine',
  'digoxin>doxycycline', 'levocetirizine>theophylline', 'levocetirizine>cetirizine', 'risperidone>valproate', 'sertraline>alprazolam', 'fluoxetine>aripiprazole', 'fluoxetine>risperidone', 'glibenclamide>metformin', 'indapamide>hydrochlorothiazide', 'lansoprazole>amoxicillin', 'lansoprazole>clarithromycin', 'rabeprazole>amoxicillin', 'rabeprazole>clarithromycin', 'vonoprazan>amoxicillin', 'vonoprazan>clarithromycin', 'levofloxacin>cyclosporine', 'olanzapine>ciprofloxacin', 'rivaroxaban>fluconazole',
  'propranolol>amlodipine', 'propranolol>tamsulosin', 'propranolol>olanzapine', 'propranolol>quetiapine', 'propranolol>aripiprazole', 'propranolol>risperidone', 'trimethoprim>sulfamethoxazole', 'sulfamethoxazole>trimethoprim', 'theophylline>trimethoprim', 'theophylline>sulfamethoxazole', 'tinidazole>metronidazole', 'tinidazole>doxycycline', 'colchicine>fluconazole']);
const clean = (t) => t.replace(/<\/?[a-z][a-z0-9]*(\s[^<>]*)?\/?>/gi, ' ').replace(/&#?\w+;/g, ' ').replace(/[\u00ad\ufffd]/g, '').replace(/\[\s*s\s?ee[^\]]*\]/gi, '').replace(/\(\s*(see[^)]*|\d+(\.\d+)?(\s*,\s*\d+(\.\d+)?)*)\s*\)/gi, '').replace(/\s\?(?=\s)/g, '').replace(/\s+/g, ' ').replace(/ ([.,;:])/g, '$1').trim(); // «lamotrigine ? carbamazepine»: سهم ضاع
function pieces(raw) { // صفوف الجداول الأول (سببها ونتيجتها مع بعض)، وبعدين الجمل
  const out = [];
  for (const t of raw.drug_interactions_table || []) {
    // العنوان من caption أو صف «Table N» أو صف لوحده فوق صفوف أعمدة (الديجوكسين). صف لوحده بعده «Clinical Impact» = اسم الدوا، مش عنوان
    let g = null, alone = false, head = null, sub = '', title = clean((t.match(/<caption[\s\S]*?<\/caption>/i) || [''])[0]);
    const push = () => { if (g && g.length) out.push({ t: g.join(' — ').replace(/(:\s*(NA|\d+(\s*(-|to)\s*\d+)?\s*%))+$/, ''), table: true, title: sub || title }); g = null; alone = false; };
    for (const tr of t.match(/<tr[\s\S]*?<\/tr>/gi) || []) {
      const all = (tr.match(/<t[dh][\s\S]*?<\/t[dh]>/gi) || []).map(clean), c = all.filter(Boolean); if (!c.length) continue;
      if (/^(clinical (impact|effect)|intervention|prevention|examples?|mechanism)/i.test(c[0])) { sub = ''; alone = false; (g = g || []).push(c.join(' ')); continue; }
      if (c.length === 1) { if (/^Table \d+/i.test(c[0])) { title = c[0]; continue; } push(); g = [c[0]]; alone = true; continue; }
      if (alone) { sub = g[0].length < 90 ? g[0] : ''; g = null; }
      push();
      if (!head) { head = all.length === c.length && c.length > 2 && c.every((x) => x.length < 40) ? c : []; if (head.length || c.every((x) => x.length < 40) && /drug|enzyme|class|increase/i.test(c[0])) continue; }
      g = [!sub && head.length && head.length === all.length && c.length === all.length ? c.map((x, i) => head[i] + ': ' + x).join('. ') : c.join(': ')];
    }
    push();
  }
  for (const p of [...out]) { const m = p.t.match(/^(.*?)(Inhibitors: .*?)\s*(Inducers: .*)$/); if (m) { p.t = m[1] + m[2]; out.push({ ...p, t: m[1] + m[3] }); } } // المثبّط والمحفّز فى صف واحد: الاختصار كان بيحط البيوجليتازون تحت «Inhibitors»
  const text = clean((raw.drug_interactions || []).join(' ')).replace(/^7?\s*DRUG INTERACTIONS\s*/, '').replace(/\b(\d{1,2}\.\d{1,2}) (?=[A-Z])/g, '\n').replace(/\b(e\.g|i\.e|vs|etc|Dr|St|approx)\./g, '$1');
  for (const s of text.replace(/\bE xamples/g, 'Examples').split(/\n|\s+•\s+|(?<=[.!?])\s+(?=[A-Z])/)) if (s.length > 25 && (s.match(/\bNA\b|\d+%/g) || []).length < 5) {
    if (/^(Examples?\b|These (drugs )?include)/.test(s) && out.length && !out[out.length - 1].table) { const l = out.pop(), l2 = /^(Intervention|Prevention|When such|Conversely)/.test(l.t) && out.length && !out[out.length - 1].table ? out[out.length - 1].t + ' ' : ''; out.push(l, { t: l2 + l.t + ' ' + s.trim() }); } // «Examples: …» مالهاش معنى من غير اللي قبلها
    else if (/^Concomitant use of drugs that inhibit the activity of this enzyme/.test(s) && out.length) out[out.length - 1].t += ' ' + s.trim();
    else out.push({ t: s.trim() });
  } // جدول مفرود فى سطر = أرقام من غير أعمدتها
  return out;
}
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const nameRe = (k) => new RegExp('\\b(' + [k, ...(NAMES[k] || [])].map(esc).join('|') + ')\\b', 'i');
// متى اسم المجموعة مايكفيش (مراجعة 29/12 بالعين): لو مش أكيد مايظهرش
function classOk(c, t, a, b) {
  if (c.has.has(a) && a !== 'linezolid' && c.name !== 'QT-prolonging drugs' && !/dual blockade|other (SSRIs|SNRIs)|\b(use|used|administration)\b[^.]{0,60} with other (NSAIDs|nonsteroidal)/i.test(t)) return false;
  if (a === 'theophylline' || a === 'itraconazole' && !['PPIs', 'H2 blockers', 'dihydropyridines'].includes(c.name)) return false; // جداولهم بالاسم: «Diuretics: Eplerenone»، و«CCB: Felodipine ممنوع» مش كلام عن الأملوديبين
  if (a === 'levothyroxine' && c.name === 'NSAIDs' || /pemetrexed/i.test(t) && CLASSES[0].has.has(a) && CLASSES[0].has.has(b)) return false;
  if (/like other diuretics/i.test(t) && c.name === 'diuretics' || /CNS depressants include/i.test(t) && /beta|anticholin/.test(c.name) || /specific antipsychotics/i.test(t) && c.name === 'antipsychotics') return false;
  if (/^(SSRIs|SNRIs)$/.test(c.name) && /co-?administered with warfarin/i.test(t)) return false;
  if (b === 'rosuvastatin' && /CYP ?3A4/i.test(t)) return false; // مابيتكسرش بيه // النشرة بتتكلم عن مجموعتها هي، مش عن صنفين منها
  const qt = /\bQT\b/.test(t), list = /\b(such as|includ|as from|examples|e\.?g)\b/i.test(t);
  if (/\b(select|certain|some)\b/i.test(t) && !qt && !/in some patients|certain drugs,? (tend|including)/i.test(t)) return false; // «بعض» المجموعة ← لازم بالاسم
  if (/strong CYP ?(450 )?3A4?|strong inhibitors? of CYP ?3A/i.test(t) && !/moderate/i.test(t) && /^(macrolides|azole antifungals)$/.test(c.name) && !/^(clarithromycin|itraconazole)$/.test(b)) return false; // إيفابرادين: «ممنوع» مع القوي بس، والفلوكونازول والإريثرومايسين متوسطين
  if (c.name === 'QT-prolonging drugs' && /substrate/i.test(t) || c.name === 'CYP2C19 inhibitors' && /strong|moderate/i.test(t) && b !== 'fluconazole') return false; // «Paroxetine contraindicated» مع ركايز CYP2D6 بس (ثيوريدازين)
  if (b === 'azithromycin' && !qt && !/penicillin/i.test(t)) return false; // مابيأثرش على CYP3A زي باقي الماكروليد
  if (/^(rivaroxaban|apixaban)$/.test(b) && (/\bINR\b|prothrombin|coumar|coagulation (ind|test)/i.test(t) || !/bleed|hemosta/i.test(t))) return false; // الكلام عن الوارفارين
  if (c.name === 'antidiabetics' && /sulfonylurea/i.test(t)) return false;
  const N = CLASSES[0]; if (c !== N && N.re.test(t) && !N.has.has(a) && !N.has.has(b) && !list) return false; // الجملة موضوعها المسكنات
  const named = [...c.has].filter((k) => k !== b && k !== a && nameRe(k).test(t)); if (named.length && !list) return false; // حدد أسماء من المجموعة ومش منهم
  return true;
}
// عنوان الجدول هو اللي بيقول الخطر إيه («Drugs that Can Increase the Risk of Bleeding»). العام مالوش لازمة
const titleOf = (p) => { const t = (p.title || '').replace(/^Table \d+\s*[:.]?\s*/i, '').replace(/:$/, ''); return /clinically (significant|relevant)|^drug interactions?$|^\?/i.test(t) ? '' : t; };
export function evidence(raw, a, b) { // جملة من نشرة a بتذكر b
  const re = nameRe(b), P = pieces(raw), ok = P.filter((p) => { const all = (p.title || '') + ' ' + p.t; return !NEG.test(all) && !JUNK.test(p.t) && all.length > (p.table ? 30 : 45) && !/:$/.test(p.t) && (!p.table || SAYS.test(all)) && !(/pemetrexed/i.test(p.t) && CLASSES[0].has.has(a) && CLASSES[0].has.has(b)); });
  const rank = (p) => (p.table ? 0 : 1) + (/risk|avoid|monitor|contraindicat|not recommended|bleed|toxic|hypotension/i.test((p.title || '') + ' ' + p.t) ? 0 : /increase|decrease|reduce|exposure|enhance|potentiat/i.test((p.title || '') + ' ' + p.t) ? 1 : 2) + (p.t.length > 420 ? (p.table ? 1 : 3) : 0);
  let hit = ok.filter((p) => re.test(p.t)).sort((x, y) => rank(x) - rank(y))[0]; if (hit) return { q: hit.t, by: '', title: titleOf(hit) };
  if (P.some((p) => re.test(p.t) && NEG.test(p.t) && !JUNK.test(p.t))) return { neg: true }; // النشرة ذكرته بالاسم وقالت مفيش تأثير ← مانقولش عن مجموعته
  for (const c of CLASSES) if (c.has.has(b)) { hit = ok.filter((p) => c.re.test(p.t) && classOk(c, p.t, a, b)).sort((x, y) => rank(x) - rank(y))[0]; if (hit) return { q: hit.t, by: c.name, title: titleOf(hit) }; }
  return null;
}
export const cut = (q, re) => { // أول الجملة لازم يفضل: قايمة أسامي من غير أولها مابتقولش الدوا بيزيد ولا بيقل
  if (q.length <= 330) return q; const i = Math.max(0, q.search(re)); if (i < 270) return q.slice(0, 325).replace(/\s\S*$/, '') + '…';
  return q.slice(0, 150).replace(/\s\S*$/, '') + ' … ' + q.slice(i - 60, i + 110).replace(/^\S*\s/, '').replace(i + 110 < q.length ? /\s\S*$/ : /$^/, '') + (i + 110 < q.length ? '…' : ''); };
if (process.argv[1]?.endsWith('medawix-interactions.mjs')) {
  const dir = process.argv[2], raw = {}, labels = {}, pairs = {};
  for (const k of ALL) if (existsSync(`${dir}/${k}.json`)) { raw[k] = JSON.parse(readFileSync(`${dir}/${k}.json`, 'utf8')); labels[k] = [raw[k].effective_time, raw[k].set_id]; }
  let neg = 0;
  for (let i = 0; i < ALL.length; i++) for (let j = i + 1; j < ALL.length; j++) {
    const a = ALL[i], b = ALL[j], out = [];
    for (const [x, y] of [[a, b], [b, a]]) if (raw[x] && !SKIP.has(x + '>' + y)) { const e = evidence(raw[x], x, y); if (e?.neg) neg++; else if (e) out.push([x, e.by, cut(e.q, e.by ? CLASSES.find((c) => c.name === e.by).re : nameRe(y)), e.title]); }
    if (out.length) pairs[a + '|' + b] = out;
  }
  const texts = [], at = new Map(), put = (t) => { if (!at.has(t)) at.set(t, texts.push(t) - 1); return at.get(t); }; // نفس الجملة بتتكرر لكل أعضاء المجموعة ← مرة واحدة فى الملف
  const slim = Object.fromEntries(Object.entries(pairs).map(([k, l]) => [k, l.map(([from, by, q, title]) => [from, by, put(q), title ? put(title) : -1])]));
  const o = { source: 'openFDA drug labels', license: 'CC0 1.0', built: new Date().toISOString().slice(0, 10), keys: ALL, names: NAMES, labels, texts, pairs: slim };
  writeFileSync(new URL('../data/medawix-interactions.json', import.meta.url), JSON.stringify(o));
  console.log('مواد', ALL.length, 'نشرات', Object.keys(labels).length, 'أزواج', Object.keys(pairs).length, 'من', ALL.length * (ALL.length - 1) / 2, 'نفي', neg, 'حجم', JSON.stringify(o).length);
  if (process.argv.includes('--print')) for (const k in pairs) console.log(k, '\n   ' + pairs[k].map((x) => x[0] + (x[1] ? ' [' + x[1] + ']' : '') + ': ' + (x[3] ? '{' + x[3] + '} ' : '') + x[2].slice(0, 230)).join('\n   '));
}
