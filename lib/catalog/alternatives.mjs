// 🆕 23/12/2026 منطق البدائل لدليل الأدوية (SPEC-drug-guide.md فى ريبو Quaniny، المرحلة 1).
// البديل = نفس المادة + نفس التركيز الفعلي + نفس الشكل ونفس طريقة الإطلاق. أي حاجة ناقصة أو متناقضة = مفيش بديل (null)،
// مش تخمين. قبلها البدائل كانت بتقارن نص التركيز بس: كريم جلدي كان بيقترح كريم مهبلي، و«30ML» (حجم العبوة) كان بيتحسب تركيز.

const low = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();

// ---------- المادة الفعالة ----------
// أسماء متسجلة بالعربي فى الكتالوج ومقابلها الإنجليزي (أدوية بس؛ الأعشاب والفيتامينات سايبينها زي ما هي = مطابقة حرفية)
const ALIAS = {
  'باراسيتامول': 'paracetamol', 'acetaminophen': 'paracetamol', 'كافيين': 'caffeine', 'هيدروكلوروثيازيد': 'hydrochlorothiazide',
  'ميروجابالين': 'mirogabalin', 'ميتفورمين': 'metformin', 'إمباجليفلوزين': 'empagliflozin', 'داباجليفلوزين': 'dapagliflozin',
  'لي ناجليبتين': 'linagliptin', 'ليناجليبتين': 'linagliptin', 'سيتاجليبتين': 'sitagliptin', 'فيلداجليبتين': 'vildagliptin', 'بيوجليتازون': 'pioglitazone',
  'إيزيتيميب': 'ezetimibe', 'روزوفاستاتين': 'rosuvastatin', 'رسيوفاستاتين': 'rosuvastatin', 'أتورفاستاتين': 'atorvastatin', 'سيمفاستاتين': 'simvastatin',
  'أوميبرازول': 'omeprazole', 'إيزوميبرازول': 'esomeprazole', 'بانتوبرازول': 'pantoprazole', 'رابيبرازول': 'rabeprazole', 'ديكسلانسوبرازول': 'dexlansoprazole',
  'فونوبرازان': 'vonoprazan', 'فاموتيدين': 'famotidine', 'سودوإيفيدرين': 'pseudoephedrine', 'كلورفينيرامين': 'chlorpheniramine', 'فينيليفرين': 'phenylephrine',
  'أموكسيسيلين': 'amoxicillin', 'أموكسيسيللين': 'amoxicillin', 'amoxycillin': 'amoxicillin', 'فلوكلوكساسيللين': 'flucloxacillin', 'كلافولانات': 'clavulanate', 'clavulanic acid': 'clavulanate',
  'بيسوبرولول': 'bisoprolol', 'نيبيفولول': 'nebivolol', 'أملوديبين': 'amlodipine', 'فالسارتان': 'valsartan', 'لوسارتان': 'losartan', 'أولميسارتان': 'olmesartan', 'إربيسارتان': 'irbesartan',
  'إيفابرادين': 'ivabradine', 'ريفاروكسابان': 'rivaroxaban', 'أسيتيل سيستئين': 'acetylcysteine', 'أسيتيل سيستايين': 'acetylcysteine', 'أمبروكسول': 'ambroxol',
  'كاربوسيستين': 'carbocisteine', 'كربوسيستين': 'carbocisteine', 'carbocysteine': 'carbocisteine', 'سيتيكولين': 'citicoline', 'بيراسيتام': 'piracetam',
  'ديكلوفيناك': 'diclofenac', 'بيروكسيكام': 'piroxicam', 'ميلوكسيكام': 'meloxicam', 'إيبوبروفين': 'ibuprofen', 'إيتوريكوكسيب': 'etoricoxib',
  'موكسيفلوكساسين': 'moxifloxacin', 'ليفوفلوكساسين': 'levofloxacin', 'كلاريثروميسين': 'clarithromycin', 'لينزوليد': 'linezolid', 'نيتازوكسانيد': 'nitazoxanide', 'نيتروفورانتوين': 'nitrofurantoin',
  'سيفترياكسون': 'ceftriaxone', 'سيفوبيرازون': 'cefoperazone', 'سولباكتام': 'sulbactam', 'دولوكسيتين': 'duloxetine', 'إسيتالوبرام': 'escitalopram', 'أولانزابين': 'olanzapine', 'بوبروبيون': 'bupropion',
  'تروبيكاميد': 'tropicamide', 'فلوروميثولون': 'fluorometholone', 'أولوباتادين': 'olopatadine', 'بريدنيزولون': 'prednisolone', 'ديكساميثازون': 'dexamethasone', 'بيتاميثازون': 'betamethasone',
  'فاردينافيل': 'vardenafil', 'تادالافيل': 'tadalafil', 'سيلدينافيل': 'sildenafil', 'دابوكستين': 'dapoxetine', 'مينوكسيديل': 'minoxidil', 'كولشيسين': 'colchicine', 'فيبوكسوستات': 'febuxostat',
  'لوراتادين': 'loratadine', 'ديسلوراتادين': 'desloratadine', 'مونتيلوكاست': 'montelukast', 'ميرابيجرون': 'mirabegron', 'تامسولوسين': 'tamsulosin', 'سيكلوبنزابرين': 'cyclobenzaprine', 'باكلوفين': 'baclofen',
  'ميوبيروسين': 'mupirocin', 'موبيروسين': 'mupirocin', 'ليفوثيروكسين': 'levothyroxine', 'أوندانسيترون': 'ondansetron', 'زولميتريبتان': 'zolmitriptan',
  'كوليكالسيفيرول': 'cholecalciferol', 'كولي كالسيفيرول': 'cholecalciferol', 'فيتامين د3': 'cholecalciferol', 'vitamin d3': 'cholecalciferol', 'cholecalciferol (vitamin d3)': 'cholecalciferol',
  // 30/12/2026 الملح مكتوب مرة ومش مكتوب مرة لنفس الدوا (Lungotropium ماكانش بيظهر مع Atrovent). اللي ملحه بيفرق (diclofenac، methylprednisolone…) مش هنا
  'ipratropium bromide': 'ipratropium', 'fexofenadine hydrochloride': 'fexofenadine', 'xylometazoline hydrochloride': 'xylometazoline', 'bambuterol hydrochloride': 'bambuterol', 'meclizine hydrochloride': 'meclizine', 'rabeprazole sodium': 'rabeprazole', 'nebivolol hydrochloride': 'nebivolol',
  'ليفوكارنيتين': 'levocarnitine', 'l-carnitine': 'levocarnitine',
};
// 🆕 30/12/2026 نفس الدوا مكتوب بالملح مرة ومن غيره مرة، أو بهجاء تاني، فى كتالوجنا وملف السوق. كل سطر هنا اتراجع بالعين.
// اللي ملحه أو إستره بيغيّر الجرعة أو الاستعمال مش هنا وبيفضل لوحده: diclofenac صوديوم/بوتاسيوم، metoprolol، betamethasone، methylprednisolone،
// hydrocortisone، estradiol، heparin، fluticasone furoate، والزنك والماغنسيوم والحديد بأملاحهم.
const SAME = {
  metformin: 'metformin hydrochloride|metformin hcl', bisoprolol: 'bisoprolol fumarate', moxifloxacin: 'moxifloxacin (as hydrochloride)|moxifloxacin hydrochloride', sildenafil: 'sildenafil citrate',
  candesartan: 'candesartan cilexetil', olmesartan: 'olmesartan medoxomil', losartan: 'losartan potassium', solifenacin: 'solifenacin succinate', dapoxetine: 'dapoxetine hydrochloride',
  cetirizine: 'cetirizine hcl|cetirizine dihydrochloride', levocetirizine: 'levocetirizine dihydrochloride', mometasone: 'mometasone furoate|mometason', enoxaparin: 'enoxaparin sodium',
  cyclopentolate: 'cyclopentolate hydrochloride', prednisolone: 'prednisolone (as sodium phosphate)', 'povidone iodine': 'povidone-iodine|povidone- iodine', clobetasol: 'clobetasol propionate',
  valproate: 'sodium valproate', divalproex: 'divalproex sodium', 'carboxymethylcellulose sodium': 'carboxymethylcellulose|sodium carboxymethylcellulose|carboxy methyl cellulose', brimonidine: 'brimonidine tartrate',
  isoconazole: 'isoconazole nitrate', fluvoxamine: 'fluvoxamine maleate', formoterol: 'formoterol fumarate', hydroxychloroquine: 'hydroxychloroquine sulphate|hydroxychloroquine sulfate',
  bepotastine: 'bepotastine besilate', milnacipran: 'milnacipran hydrochloride', bromhexine: 'bromhexine hcl', naftidrofuryl: 'naftidrofuryl oxalate', lurasidone: 'lurasidone hydrochloride',
  tiotropium: 'tiotropium bromide', caffeine: 'caffeine anhydrous|caffein', tianeptine: 'tianeptine sodium salt|tianeptine sodium', trospium: 'trospium chloride', doxylamine: 'doxylamine succinate',
  bupropion: 'bupropion hydrochloride', chlorpheniramine: 'chlorpheniramine maleate', pseudoephedrine: 'pseudoephedrine hcl', phenylephrine: 'phenylephrine hydrochloride|phenylephrine hcl',
  'polymyxin b': 'polymyxin b sulphate', neomycin: 'neomycin sulphate', cefadroxil: 'cefadroxil monohydrate', docusate: 'docusate sodium', desmopressin: 'desmopressin acetate',
  cetylpyridinium: 'cetylpyridinium chloride', ketorolac: 'ketorolac tromethamine', alverine: 'alverine citrate', clidinium: 'clidinium bromide', tetryzoline: 'tetryzoline hydrochloride|tetryzoline hcl',
  methylergometrine: 'methylergometrine hydrogen maleate', diflucortolone: 'diflucortolone valerate', beclometasone: 'beclomethasone|beclomethasone dipropionate', flumethasone: 'flumetasone|flumethasone pivalate',
  pyridostigmine: 'pyridostigmin bromide|pyridostigmine bromide', tolterodine: 'tolterodine l tartarate', tiemonium: 'tiemonium methylsulphate', lithium: 'lithium carbonate', citicoline: 'citicoline sodium|citicolin',
  pyridoxine: 'pyridoxine hcl|pyridoxine hydrochloride|pyridoxin hcl|vitamin b6', thiamine: 'thiamine hydrochloride|thiamin|thiamine (b1)|vitamin b1', 'fluticasone propionate': 'fluticasone', 'l-ornithine l-aspartate': 'ornithine aspartate|l-ornithine-l-aspartate',
  // هجاء أو اسم تاني لنفس المادة
  torasemide: 'torsemide', ethinylestradiol: 'ethinyl estradiol', indometacin: 'indomethacin', cefradine: 'cephradine', sulfasalazine: 'sulphasalazine', sulfamethoxazole: 'sulphamethoxazole', clomifene: 'clomiphene',
  digoxin: 'digoxine', etamsylate: 'ethamsylate', mizolastine: 'mizolastin', biperiden: 'biperidene', pramipexole: 'pramipexol', orphenadrine: 'orphenadrin', ergotamine: 'ergotamin',
  'silver sulfadiazine': 'silver sulphadiazine', 'sodium picosulfate': 'sodium picosulphate|picosulfate sodium', 'sodium cromoglicate': 'sodium cromoglycate|cromoglicate', 'pentosan polysulfate': 'pentosan polysulphate',
  'calcium polycarbophil': 'polycarbophil calcium|polycarbophil', phthalylsulfathiazole: 'phthalyl sulphathiazole|phthalylsulfathiazol|phthalyl sulfathiazole', 'magnesium sulfate': 'magnesium sulphate', 'zinc sulfate': 'zinc sulphate',
  'iron polymaltose': 'ferric hydroxide polymaltose|iron hydroxide polymaltose complex', 'iron sucrose': 'iron saccharate', 'isosorbide mononitrate': 'isosorbide-5-mononitrate', nitroglycerin: 'glyceryl trinitrate|glyceryl tri-nitrate',
  'acetylsalicylic acid': 'aspirin|acetyl salicylic acid', metamizole: 'dipyrone|dipyrone(metamizole)|analgin|analgine', 'hyoscine butylbromide': 'hyoscine|hyoscine n-butylbromide|hyoscin-n-butylbromid',
  phytomenadione: 'phytomenadione (vitamin k1)|vitamin k1', dexpanthenol: 'd-panthenol|d panthenol|d- panthenol|dexapanthenol', 'benzathine benzylpenicillin': 'benzathine penicillin|benzathine penicillin g', urea: 'carbamide',
  cholecalciferol: 'colecalciferol|vitamin d 3|cholicalciferol|vitamin d3 cholecalciferol', nicotinamide: 'niacinamide|nicotinamid', 'ascorbic acid': 'vitamin c|l-ascorbic acid|l ascorbic acid', 'vitamin e': 'tocopherol', 'vitamin b2': 'riboflavin|riboflavine',
  methylcobalamin: 'mecobalamin|methylcobalamine|methyl cobalamin|methyl cobalamine|methylcobalamin (vitamin b12)|methylcobalamin (b12)', cyanocobalamin: 'cyanocobalamine', methylfolate: 'methyl folate|l-methylfolate|levomefolate|levomefolic acid|levomefolate calcium',
  alendronate: 'alendronic acid', acetylcysteine: 'acetyl cysteine|n-acetyl cysteine|n-acetylcysteine|n-acetyl-cysteine|n-acetyl-l-cysteine|n-acetyl l-cysteine|n acetyl cysteine', palmitoylethanolamide: 'palmitoylethanolamide (pea)',
  'coenzyme q10': 'co-enzyme q10|co enzyme q10|coenzyme q-10|ubidecarenone', levocarnitine: 'l carnitine|l- carnitine|l.carnitine|l_carnitine', 'acetyl-l-carnitine': 'acetyl l-carnitine', 'alpha amylase': 'alpha-amylase|alfa amylase', lactase: 'lactase enzyme',
  'alpha lipoic acid': 'thioctic acid|alpha-lipoic acid|alphalipoic acid|thioctic acid(alpha lipoic acid)', arginine: 'l-arginine|l arginine', 'omega-3': 'omega 3|omega3', 'ginkgo biloba': 'ginko biloba|ginkgo biloba extract|ginko biloba extract|ginkgo biloba leaf extract', 'folic acid': 'follic acid|folicacid', glycerin: 'glycerine|glycerol',
  msm: 'methylsulfonylmethane|methyl sulphonyl methane|methyl sulfonyl methane|methylsulphonyl methane', 'chondroitin sulfate': 'chondroitin|chondroitin sulphate', 'saw palmetto': 'saw palmeto', 'fusidic acid': 'fucidic acid',
  'human chorionic gonadotropin': 'human chorionic gonadotropin (hcg)|human chorionic gonadotrophin', 'insulin neutral human': 'insulin human|human insulin (regular)|insulin regular', 'fosfomycin trometamol': 'fosfomycin',
  'bismuth subcitrate': 'bismuth subcitrate potassium|bismuth oxide|bismuth oxide 120 mg (as bismuth subcitrate 300 mg)', simethicone: 'activated dimeticone',
  'ciclopirox olamine': 'cyclopiroxolamine', vortioxetine: 'vortioxetine hydrobromide', pancuronium: 'pancuronium bromide', 'sodium hyaluronate': 'sodium hyalornate|sodiumhyaluronate', 'dimethyl fumarate': 'dimethyl furmarate',
  melatonin: 'melatonine', tolmetin: 'tolmetin sodium', dimetindene: 'dimethindene|dimetindene maleate', 'blood-coagulation factor viii': 'blood coagulation factor viii', 'travoprost': 'travoprost ophthalmic',
};
for (const [k, v] of Object.entries(SAME)) for (const x of v.split('|')) ALIAS[x] = k;
// مجموعة أو وصف مش مادة محددة — مينفعش يتبني عليه بديل
const VAGUE = /multi|vitamins|minerals|complex|enzymes|extract|herbal|probiotic|formula|supplement|unknown|n\/a|blend|معادن|فيتامينات|متعدد|المركب|غير |خلاصة|مستخلص|أعشاب|بروبيوتيك|حليب/i;

export function ingredientParts(s) {
  const t = low(s).replace(/\bvit\b\.?\s*/g, 'vitamin ').replace(/\bvitamin ([bdk])[\s-]+(\d)/g, 'vitamin $1$2'); // «VIT. B 12» = «vitamin b12»
  if (!t) return null;
  const raw = t.split(/\s*(?:\+|،)\s*/).map((p) => p.trim()).filter(Boolean);
  if (raw.some((p) => !Object.hasOwn(ALIAS, p) && VAGUE.test(p))) return null; // «ginkgo biloba extract» اسمها متراجع فوق، فمش وصف عام
  const parts = raw.map((p) => { const a = ALIAS[p] || p; return ALIAS[a] || a; });
  return parts.length ? [...new Set(parts)].sort() : null;
}

// ---------- الشكل ----------
const has = (t, re) => re.test(t);
const GENERIC = [
  ['shampoo', /shampoo|شامبو/], ['cream', /\bcream\b|كريم/], ['oint', /\boint(ment)?\b|مرهم/], ['gel', /\b(emul)?gel\b|جل موضعي/], ['lotion', /\blotion\b|لوشن/],
  ['patch', /\b(patch|plaster)/], ['soap', /\bsoap\b/], ['foam', /\bfoam\b/], ['spray', /\bspray\b|بخاخ/],
  ['sachet', /\bsach(et)?s?\b|\bgranules\b|أكياس/], ['drop', /\bdrops?\b|نقط|قطرة/],
  ['oral-liquid', /\b(syrup|susp(ension)?|elixir|oral liquid|oral solution)\b|شراب|معلق/],
  ['cap', /\bcaps?(ules?)?\b|\bsoft ?gels?\b|كبسول/], ['tab', /\btab(let)?s?\b|\bcaplets?\b|\blozenge|أقراص|قرص/],
];
const RELEASE = /\b(sr|xr|mr|cr|er|xl|la|retard|depocaps?|extended|sustained|prolonged|modified|controlled|chrono)(?=\b|\d)|ممتدة/;

export function formKey(it) {
  const f = low(it.form), n = low(it.name_en).replace(/(\d)([a-z])/g, '$1 $2').replace(/([a-z])\/(?=[a-z])/g, '$1 '), t = `${f} | ${n}`;
  const er = has(t, RELEASE) ? '-er' : '';
  if (has(t, /vagi|\bvag\b|\bgyno|douche|مهبل|pessar|ovule/)) { // مهبلي: لازم الشكل نفسه كمان
    const g = GENERIC.find(([, re]) => re.test(t)); return has(t, /supp|لبوس|ovule|pessar/) ? 'vaginal-supp' : `vaginal-${g ? g[0] : 'other'}`;
  }
  const ing = low(it.active_ingredient);
  if (has(t, /\bsupp|لبوس/) && /^(sertac|tercon|tiocon|isocon|clotrim|micon|fentic|econ)azole( nitrate)?$/.test(ing)) return 'vaginal-supp'; // 30/12/2026 مضاد فطريات لبوس = مهبلي حتى لو الاسم مش كاتب
  // 30/12/2026 «RECTAL OINT.» كان بيتقري لبوس (Delestra مرهم كان ممكن يطلع بديل للبوس Faktu)
  if (has(t, /rectal/) && !has(t, /\bsupp|enema/)) { const g = t.match(/\boint|\bcream\b|\bgel\b|\bfoam\b/); if (g) return `rectal-${g[0]}`; }
  if (has(t, /\bsupp|rectal|enema|شرج|لبوس/)) return has(t, /enema/) ? 'enema' : 'supp';
  if (has(t, /\bnebul|\bneb\b|نيبولايزر|استنشاق|\brespules?|\bresp(irator|iratory)?\b/)) return 'nebulizer';
  if (has(n, /\binh\b|unit dose vial|s\.?d\.?\s?unit/) && has(n, /\bamps?\b|\bvials?\b|s\.?d\.?\s?unit/)) return 'nebulizer'; // «20 SUSP. AMP. FOR INH.» و«20/S.D.UNIT» كانوا بيتقروا حقن
  // «metered nasal spray» بخاخ أنف مش بخاخ صدر: Flixonase كان بيطلع بديل لـ Flixotide (30/12)
  if (has(t, /inhal|aerosphere|turbuhaler|diskus|metered/) && !has(t, /nasal|للأنف/)) return has(t, /cap/) ? 'inhal-cap' : has(t, /powder|turbuhaler|diskus/) ? 'inhal-dry' : 'inhal-mdi';
  // كبسولة البودرة اللي بتتستنشق مكتوبة ساعات «CAPS.» بس (Spiriva) أو «INH. CAPS.»
  if (has(t, /\bcaps?\b/) && (has(t, /\binh\b/) || /^(tiotropium|indacaterol|glycopyrronium|formoterol)/.test(ing))) return 'inhal-cap';
  if (has(t, /\beye\b|ophth|للعين/)) return has(t, /oint/) ? 'eye-oint' : has(t, /\bgel\b/) ? 'eye-gel' : 'eye-drops';
  if (has(t, /nasal|للأنف/)) return has(t, /drop/) ? 'nasal-drops' : 'nasal-spray';
  if (has(t, /\bear\b|\botic\b/)) return 'ear-drops';
  if (has(t, /drinkable|oral (vial|amp)/)) return 'oral-amp';
  if (has(t, /cartridge|penfill/)) return 'inj-cartridge';
  if (has(t, /\bpen\b/)) return 'inj-pen';
  if (has(t, /syringe/)) return 'inj-syringe';
  if (has(t, /\b(amps?|ampoules?|vials?|inj(ection)?|infusion)\b|وريدي/)) {
    return has(t, /infusion|وريدي/) ? 'inj-infusion' : has(t, /depot|susp/) ? 'inj-depot' : has(t, /\bvial/) ? 'inj-vial' : 'inj-amp';
  }
  if (has(t, /mouth ?wash|gargle/)) return 'mouthwash';
  if (has(t, /mouth|oral gel|oral spray/)) return `mouth-${(GENERIC.find(([, re]) => re.test(t)) || ['other'])[0]}`;
  if (has(t, /efferv|\beff\b|فوار/)) return 'eff';
  if (has(t, /sublingual/)) return 'sublingual';
  if (has(t, /oro-?disp|orally disint|\bodt?\b|\bodf\b|\bfilms?\b(?!-| coated)/)) return has(t, /\bfilms?\b(?!-| coated)/) ? 'od-film' : 'od-tab';
  if (has(t, /antiseptic|\btop(ical)?\.? (sol|soln|solution)\b/) && has(t, /\bsoln?\b|solution|محلول/) && !has(t, /spray/)) return 'topical-sol'; // 30/12/2026 مطهر أو محلول جلدي
  const gf = GENERIC.find(([, re]) => re.test(f)), gn = GENERIC.find(([, re]) => re.test(n));
  if (gf && gn && gf[0] !== gn[0]) return null; // الاسم بيقول لوشن والشكل متسجل كريم ← بيانات متناقضة
  const g = (gn || gf || [null])[0];
  if (g === 'drop') return has(t, /oral|بالفم/) || has(low(it.strength), /i\.?u\.?\s*\/\s*(drop|ml)/) ? 'oral-drops'
    : has(low(it.usage), /العين|عيون|القرنية|الملتحمة/) && !has(low(it.usage), /أذن|الأنف|أنفي/) ? 'eye-drops' : null; // نقط من غير مكان ← مانعرفش عين ولا فم
  return g ? g + (g === 'tab' || g === 'cap' ? er : '') : null;
}

// ---------- التركيز ----------
const MASS = { mcg: 1, ug: 1, mg: 1e3, g: 1e6, gm: 1e6, gr: 1e6, gram: 1e6 };
const r6 = (x) => +x.toPrecision(6);
const LIQUID = /^(oral-liquid|oral-drops|eye-drops|nasal-|ear-drops)/;
const TOPICAL = /^(topical-sol|cream|oint|gel|lotion|foam|shampoo|eye-oint|eye-gel|vaginal-(cream|gel)|rectal-|mouth-gel|spray|patch)/;
const UNIT_G = /^(sachet|enema|supp|vaginal-supp)$/;
const SWAPPABLE = /^amlodipine\+(atorvastatin|bisoprolol|benazepril|lisinopril|nebivolol|perindopril|ramipril|rosuvastatin)/;
// 30/12/2026 أمبول بيتاخد مرة واحدة ومكتوب من غير حجم («DANOFRAN 4 mg amp») = نفس الأمبول المكتوب بحجمه. الأحجام الثابتة بس؛ أي دوا ليه حجمين مش هنا
const AMP_ML = { ondansetron: { 4: 2, 8: 4 }, famotidine: { 20: 2 }, ketoprofen: { 100: 2 }, piracetam: { 1000: 5 }, dexamethasone: { 4: 1, 8: 2 }, gentamicin: { 20: 2, 40: 1, 80: 2 }, phytomenadione: { 10: 1 }, furosemide: { 20: 2, 40: 4 },
  ketorolac: { 15: 1 }, clindamycin: { 600: 4 }, tramadol: { 100: 2 }, dopamine: { 200: 5 }, midazolam: { 15: 3 }, pentoxifylline: { 100: 5, 300: 15 }, 'hyoscine butylbromide': { 20: 1 }, 'atracurium besylate': { 25: 2.5 }, mesna: { 200: 2 } };
const NEB_ML = { budesonide: 2, ipratropium: 1 }; // حجم الأمبول لما التركيز مكتوب «لكل 1 مل»
// 🆕 30/12/2026 (طلب الصيدلي «عدد البدايل قليل») تركيبات نازلة بتركيز واحد بس، فالشركات مابتكتبوش على الاسم: Cosopt وXolamol وTwinzol، Tobradex، Kenacomb، Daktacort…
// بيتطبق لما الاسم مفيهوش تركيز خالص، أو فيه رقم % من نفس الأرقام دي. تركيبة ليها أكتر من تركيز في السوق (أدوية البرد، الكالسيوم، الإنزيمات) مش هنا وبتفضل من غير بديل.
const FIXED = {
  'dorzolamide+timolol|eye-drops': '2/0.5%', 'brimonidine+timolol|eye-drops': '0.2/0.5%', 'latanoprost+timolol|eye-drops': '0.005/0.5%', 'timolol+travoprost|eye-drops': '0.004/0.5%', 'bimatoprost+timolol|eye-drops': '0.03/0.5%', 'brinzolamide+timolol|eye-drops': '1/0.5%',
  'dexamethasone+tobramycin|eye-drops': '0.1/0.3%', 'ciprofloxacin+dexamethasone|ear-drops': '0.3/0.1%',
  'betamethasone+calcipotriol|oint': '0.05/0.005%', 'betamethasone+calcipotriol|gel': '0.05/0.005%', 'lidocaine+prilocaine|cream': '2.5/2.5%', 'betamethasone+salicylic acid|oint': '0.05/3%', 'betamethasone+salicylic acid|lotion': '0.05/2%',
  'fusidic acid+hydrocortisone|cream': '2/1%', 'betamethasone+fusidic acid|cream': '2/0.1%', 'hydrocortisone+miconazole|cream': '1/2%', 'betamethasone+clotrimazole+gentamicin|cream': '0.05/1/0.1%', 'silver sulfadiazine+sodium hyaluronate|cream': '1/0.2%',
  'aescin+diethylamine salicylate|gel': '1/5%', 'fluocinolone+hydroquinone+tretinoin|cream': '0.01/4/0.05%', 'gramicidin+neomycin+nystatin+triamcinolone|cream': '=std', 'gramicidin+neomycin+nystatin+triamcinolone|oint': '=std',
  'ibuprofen+pseudoephedrine|tab': '200/30 mg', 'acetylsalicylic acid+caffeine+paracetamol|tab': '250/65/250 mg', 'chlordiazepoxide+clidinium|tab': '5/2.5 mg', 'mebeverine+sulpiride|tab': '100/25 mg', 'meclizine+pyridoxine|tab': '25/50 mg',
  'cinchocaine+policresulen|supp': '2.5/100 mg', 'ipratropium+salbutamol|nebulizer': '0.5/2.5 mg/2.5 ml',
  'calcium chloride+potassium chloride+sodium chloride|inj-infusion': '=std', 'calcium chloride+potassium chloride+sodium chloride+sodium lactate|inj-infusion': '=std',
};
function fixedStrength(it, form, parts) {
  if (/markadel/i.test(it.name_en)) return null; // تركيزه مش مؤكد
  const v = parts && FIXED[`${parts.join('+')}|${form}`]; if (!v) return null;
  const said = [...`${low(it.strength)} ${low(it.name_en)}`.matchAll(/(\d+(?:\.\d+)?)\s*(mg|mcg|%|iu)(?![a-z])/g)];
  if (said.some((m) => m[2] !== '%' || !v.endsWith('%') || !v.slice(0, -1).split('/').includes(String(+m[1])))) return null;
  return v[0] === '=' ? v.slice(1) : parseStrength(v, form, parts);
}
const COMBO_TOTAL = /clavulan|sulbactam|tazobactam|^amoxicillin,flucloxacillin$|^sacubitril,valsartan$|^valproate,valproic acid$/; // تركيبات بتتكتب بالمجموع (1 جم = 875/125)

// خانة التركيز ساعات ناقصة («30MG» لصنف 30/4) أو حجم عبوة، والاسم فيه الصح ← لو الخانة مانفعتش بنقرا من الاسم.
// ولو الاتنين موجودين ومختلفين ← بيانات متناقضة = مفيش بديل.
// 30/12/2026 «5MG/2.5MG» و«70MG/2800 I.U.» و«0.004%/0.5%» (وحدة بعد كل رقم)، و«3 MIU»، و«10MG/GM»، ولزقة «25MCG/HR»
const NAME_STRENGTH = /((?:\d+(?:\.\d+)?\s*(?:mg|mcg|gm|g|%|miu|i\.?u)?\s*\/\s*)*\d+(?:\.\d+)?)\s*(%|(?:mg|mcg|gm|gr|g|miu|i\.?u)(?![a-z]))(\s*\/\s*\d*(?:\.\d+)?\s*(?:ml|gm?|drop|hr?|hour)\b)?/;
export function strengthKey(it, form, parts) { return strengthOf(it, form, parts) || fixedStrength(it, form, parts); }
function strengthOf(it, form, parts) {
  const field = parseStrength(it.strength, form, parts);
  // 🩹 26/12/2026 «100 000 I.U./ML» كانت بتتقري «000» = صفر، فأي تركيزين مكتوبين كده كانوا بيبقوا بدايل لبعض
  const m = low(it.name_en).replace(/(?<![a-z\d.])\d{1,3}(?: 000)+(?=\s*i\.?\s?u)/g, (x) => x.replace(/ /g, '')).replace(/(\d),(?=\d{3}\b)/g, '$1').replace(/(\d)(?:m\.?\s?|\s*m\.?)i\.?\s?u\b\.?/g, '$1 miu').match(NAME_STRENGTH);
  const name = m ? parseStrength(m[0], form, parts) : null;
  if (!field || !name || field === name) return field || name;
  // «8MG» فى الخانة و«8 mg/2 mL» فى الاسم = نفس الجرعة، والأدق فيهم هو اللي بنمشي عليه
  const bare = (k) => k.split('+').map((x) => x.split('/')[0]).join('+');
  // «10 mg/mL» و«1 g/100 mL» نفس التركيز ← الأدق اللي فيه الكمية كلها
  const per = (k) => { const x = k.match(/^([\d.]+)(mcg|iu)\/([\d.]+)ml$/); return x && [x[1] / x[3], x[2], +x[3]]; }, a = per(field), b = per(name);
  if (/^inj-/.test(form) && a && b && a[1] === b[1] && Math.abs(a[0] / b[0] - 1) < 1e-6) return a[2] > b[2] ? field : name;
  if (bare(field) === bare(name) && field.includes('/') !== name.includes('/')) return field.includes('/') ? field : name;
  return null;
}
function parseStrength(raw, form, parts) {
  if (!form || !parts) return null;
  let s = low(raw).replace(/(\d)\.(\d{3})(?=\s*i\.?u)/g, '$1$2').replace(/(\d),(?=\d{3}\b)/g, '$1').replace(/(\d)\.000(?=\s*mcg)/g, '$1000').replace(/i\.?u\.?|units?/g, 'iu').replace(/\((?:[^)]*)\)/g, ' ').replace(/\bper\b/g, '/');
  if (!s || /[ء-ي]/.test(s) || /equiv|nominal/.test(s)) return null;
  let den = null;
  s = s.replace(/\/\s*(\d+(?:\.\d+)?)?\s*(ml|drop|dose|actuation|gm?|hr?|hour|sachet|vial|capsule|tablet|orodispersible tablet)\s*$/, (m, n, u) => { if (/^gm?$/.test(u) && !TOPICAL.test(form) && !(UNIT_G.test(form) && n && parts.length === 1)) return m; den = [n ? +n : 1, u === 'gm' ? 'g' : /^h/.test(u) ? 'h' : u]; return ''; });
  const tok = [...s.matchAll(/(\d+(?:\.\d+)?)\s*(million iu|miu|mcg|ug|mg|gram|gm|gr|g|iu|meq|ml|%)?/g)].map((m) => [+m[1], m[2] || '']);
  if (!tok.length || tok.some(([n]) => !(n > 0))) return null;
  let u = tok[tok.length - 1][1];
  if (!u) return null;
  for (let i = tok.length - 1; i >= 0; i--) { if (tok[i][1]) u = tok[i][1]; else tok[i][1] = u; }
  if (tok.some(([, x]) => x === 'ml')) return null;                                    // حجم عبوة مش تركيز
  if (!den && tok.some(([, x]) => /^g/.test(x)) && (LIQUID.test(form) || TOPICAL.test(form))) return null; // «50G» لكريم = وزن الأنبوبة
  if (parts.length > 1 && tok.length !== parts.length && !(tok.length === 1 && COMBO_TOTAL.test(parts.join()))) return null;
  if (parts.length === 1 && tok.length !== 1) return null;
  const val = tok.map(([n, x]) => (MASS[x] ? [n * MASS[x], 'mcg'] : /million|miu/.test(x) ? [n * 1e6, 'iu'] : [n, x]));
  if (val.length > 1 && COMBO_TOTAL.test(parts.join()) && new Set(val.map((v) => v[1])).size === 1) val.splice(0, val.length, [val.reduce((a, v) => a + v[0], 0), val[0][1]]); // 875/125 = 1 جم
  // أملوديبين 5 + بيسوبرولول 10 غير 10 + 5: لما الرقمين ينفعوا للمادتين، ترتيب الكتابة بس اللي بيفرق وهو مش مضمون ← مفيش بديل
  if (SWAPPABLE.test(parts.join('+')) && new Set(val.map((v) => v[0])).size > 1 && val.every(([n]) => n === 5000 || n === 10000)) return null;
  // 30/12/2026 جلسة الاستنشاق بتتقارن بالكمية فى الأمبول: Pulmicort مكتوب «لكل مل» وأمبوله 2 مل (0.5 مجم/مل = 1 مجم)، والباقي مكتوب «لكل 2 مل».
  // المصدر: نشرة الشركة (HPRA PA1019/017/002: 500 mcg/ml, each 2 ml Respule contains 1 mg). إبراتروبيوم «لكل مل» أمبوله 1 مل.
  if (form === 'nebulizer' && den?.[1] === 'ml' && val.length === 1 && val[0][1] === 'mcg' && NEB_ML[parts.join()]) return `${r6(val[0][0] * (den[0] === 1 ? NEB_ML[parts.join()] : 1))}mcg/amp`;
  const liquid = LIQUID.test(form), topical = TOPICAL.test(form);
  if (form === 'inj-amp' && !den && val.length === 1 && val[0][1] === 'mcg') { const ml = AMP_ML[parts.join()]?.[val[0][0] / 1000]; if (ml) return `${r6(val[0][0])}mcg/${ml}ml`; }
  const out = val.map(([n, x]) => {
    if (form === 'nasal-spray' && x === '%' && n === 0.05 && /^(fluticasone propionate|mometasone)$/.test(parts.join())) return [50, 'mcg/dose']; // 0.05% = 50 ميكروجرام للبخة
    if (x === '%') return liquid ? [n * 1e4, 'mcg/ml'] : /^(inj-|nebulizer)/.test(form) ? [n * 1e4, 'mcg/1ml'] : [n, '%'];
    if (den && /dose|actuation/.test(den[1]) && /^(nasal-spray|inhal-)/.test(form)) return [n / den[0], form === 'nasal-spray' ? `${x}/dose` : x];
    if (form === 'nasal-spray' && !den && x === 'mcg' && n < 1000) return [n, 'mcg/dose']; // «50 mcg» لبخاخ الأنف = للبخة
    if (form === 'topical-sol' && den?.[1] === 'ml' && x === 'mcg') return [n / den[0] / 1e4, '%'];
    if (liquid && parts.join() === 'lactulose' && den?.[1] === 'ml' && Math.abs(n / den[0] / 667000 - 1) < 0.01) return [667000, 'mcg/ml']; // 667 جم/لتر = 3.35 جم/5 مل
    if (parts.join() === 'filgrastim' && x === 'iu' && den?.[1] === 'ml') return [n / 1e5, `mcg/${den[0]}ml`]; // 30 مليون وحدة = 300 ميكروجرام
    if (den && den[1] === 'ml') return liquid ? [n / den[0], `${x}/ml`] : [n, `${x}/${den[0]}ml`]; // الحقن والنيبولايزر: الجرعة وحجمها زي ما هما
    if (form === 'patch' && den?.[1] === 'h') return [n / den[0], `${x}/h`]; // لزقة بتطلع كذا في الساعة
    if (den && den[1] === 'h') return null;
    if (den && den[1] === 'g' && UNIT_G.test(form)) return [n, x]; // «2.4GM/2.5GM GRANULES» و«300 MG/3GM OVULE»: التاني وزن الكيس أو اللبوسة
    if (den && den[1] === 'g') return x === 'mcg' ? [n / den[0] / 1e4, '%'] : [n / den[0], `${x}/g`];
    if (den && /drop|dose|actuation/.test(den[1])) return [n, `${x}/${den[1]}`];
    if (liquid || topical) return null; // شراب «100mg» من غير «لكل كام مل» ← ناقص
    return [n, x];
  });
  if (out.some((x) => !x)) return null;
  return out.map(([n, x]) => `${r6(n)}${x}`).sort().join('+');
}

// ---------- عدد الوحدات فى العبوة (من الاسم المنشور) ----------
const COUNT_UNIT = [
  [/^(tab|od-tab|eff|sublingual)/, 'قرص', /(\d+)\s*\/?\s*(?:(?:film|sugar|enteric)[- ]coated |chew(?:able)? |eff(?:ervescent)? |scored |orodispersible |vag(?:inal)? |sr |xr |f\.?c\.? ?){0,2}(?:tab|caplet)/],
  [/^(cap|inhal-cap)/, 'كبسولة', /(\d+)\s*\/?\s*(?:(?:hard|soft|delayed-release|gelatin|inhalation|inhal|vag(?:inal)?|sr|xr) ){0,2}caps?/],
  [/^od-film/, 'فيلم', /(\d+)\s*(?:(?:oral|orodispersible|soluble) ){0,2}films?/],
  [/^sachet/, 'كيس', /(\d+)\s*\/?\s*(?:eff )?sach/], [/^(supp|vaginal-supp)/, 'لبوسة', /(\d+)\s*\/?\s*(?:(?:vag(?:inal)?|rectal|adults?|infantile|inf|paed|ped|child(?:ren)?)\.?\s*){0,2}(?:supp(?!ort|lem)|ovule|pessar)/],
  // 🆕 29/12/2026 الوحدة باسمها (أمبول/فيال…) بدل «وحدة»، و«20 UNIT DOSE INH. VIAL» و«20/S.D.UNIT amp» و«20 SUSP. AMP.» بقوا بيتقروا (كانوا 1 أو من غير عدد)
  [/^(inj-|oral-amp|nebulizer)/, 'وحدة', /(\d+)\s*\/?\s*(?:(?:im|iv|prefilled|nebulizer|unit dose|inh\.?|susp\.?|s\.?d\.?\s?unit) ){0,3}(amp|vial|pen|cartridge|syringe)/],
];
const PIECE = { amp: 'أمبول', vial: 'فيال', pen: 'قلم', cartridge: 'خرطوشة', syringe: 'سرنجة' };
const pieceOf = (form, w) => (form === 'nebulizer' ? 'أمبول' : PIECE[w]); // جرعات الاستنشاق كلها بتتباع باسم أمبول حتى لو العلبة مكتوب عليها vial
export function packOf(it, form) {
  if (!form) return null;
  const n = low(it.name_en).replace(/(\d),(?=\d{3}\b)/g, '$1');
  const c = COUNT_UNIT.find(([re]) => re.test(form));
  if (c) {
    // 🩹 26/12/2026 «20*10 TABS» و«21 STRIPS X 8 CAPS» = 200 و168، مش 10 و8: سعر القرص كان بيطلع أضعاف ويقفل بدايل المجموعة كلها
    const x = /^(tab|od-tab|cap|eff)/.test(form) && n.match(/(\d+)\s*(?:strips?\s*)?[x*×]\s*(\d+)\s*(?:(?:f\.?\s?c\.?|film[- ]coated|s\.?c\.?|scored|sr|xr)\s*){0,2}(?:tab|cap)/);
    const y = !x && /^(tab|cap)/.test(form) && n.match(/(\d+)\s*(?:tab|cap)\w*\.?\s*\(\s*(\d+)\s*strips?\b/), z = x || y; // «10 TAB. (25 STRIPS PACK)»
    if (z) { const k = z[1] * z[2]; return k >= 1 && k <= 5000 ? { n: k, unit: c[1] } : null; }
    const m = [...n.matchAll(new RegExp(c[2], 'g'))].pop();
    if (m) { const k = +m[1]; return k >= 1 && k <= 400 ? { n: k, unit: c[1] === 'وحدة' ? pieceOf(form, m[2]) : c[1] } : null; }
    const ar = /^(nebulizer|inj-amp|inj-vial)/.test(form) && String(it.name_ar || '').match(/(\d+)\s*(?:جرعة\s*)?(?:أمبول|امبول|فيال)/); // «LUNGOCORT 0.25MG/2ML Amp»: العدد فى الاسم العربي بس
    if (ar && +ar[1] <= 400) return { n: +ar[1], unit: form === 'inj-vial' ? 'فيال' : 'أمبول' };
    return form === 'inj-vial' && /\bvial\b/.test(n) && !/\d\s*\/?\s*vials?\b/.test(n) ? { n: 1, unit: 'فيال' } : null; // «1 g vial» = فيال واحد
  }
  const liquid = LIQUID.test(form) || form === 'topical-sol' || form === 'mouthwash' || form === 'lotion' || form === 'shampoo';
  if (!liquid && !TOPICAL.test(form)) return null;
  const clean = n.replace(/(mg|mcg|g|iu|i\.u|%)\s*\/\s*\d*(\.\d+)?\s*(ml|g)\b/g, '$1');
  // 🩹 26/12/2026 «20 X 0.4 ML SDU» و«20 UNIDOSE ORAL SOLN.* 5 ML» = 8 مل و100 مل
  const units = clean.match(/(\d+)\s*(?:unidose[a-z .]*)?[x*×]\s*(\d+(?:\.\d+)?)\s*ml\b/);
  if (units) return { n: r6(units[1] * units[2]), unit: 'مل' };
  const pick = (re) => [...new Set([...clean.matchAll(re)].map((m) => +m[1]))];
  const ml = pick(/(\d+(?:\.\d+)?)\s*ml\b/g), g = pick(/(\d+(?:\.\d+)?)\s*(?:g|gm)\b/g);
  if (ml.length === 1 && !g.length) return { n: ml[0], unit: 'مل' };
  if (g.length === 1 && !ml.length && !liquid) return { n: g[0], unit: 'جم' };
  return null;
}

// أدوية فرق بسيط فى الامتصاص بيفرق فيها (مدى علاجي ضيق / صرع / مناعة / إنسولين): بنعرض البديل بتحذير ومن غير «هتوفر»
const SENSITIVE = /warfarin|levothyrox|phenyto|carbamaz|valpro|lamotrig|levetirac|topiramat|digoxin|lithium|theophyll|aminophyll|c[iy]closporin|tacrolimus|sirolimus|everolimus|mycophenol|methotrex|insulin|colchicin/;
export const isSensitive = (it, parts = ingredientParts(it.active_ingredient)) => !!parts && SENSITIVE.test(parts.join()) && !/^(cream|oint|gel|lotion)/.test(formKey(it) || '');

// 🆕 26/12/2026 صنف واحد سعره بعيد كان بيقفل بدايل المجموعة كلها (أتورفاستاتين 20، ليفوفلوكساسين 500…).
// دلوقتي البعيد عن النص بس هو اللي مايتعرضش كبديل: أغلى من 15 ضعف أو أقل من الربع. الأصلي الغالي (Priligy وRevlimid حوالي 11 ضعف) بيفضل.
// المجموعة بتتقفل كلها زي الأول لو أقل من 4 أسعار (مانعرفش مين فيهم الغلط)، أو حقن (فيال 30 مجم و300 مجم ليهم نفس التركيز).
/** units = أسعار الوحدة ← { block, odd: (سعر الوحدة) => شاذ؟ } */
export function priceSpread(units, key, ours = []) {
  const s = units.filter(Boolean).sort((a, b) => a - b), none = { block: false, odd: () => false };
  if (s.length < 2 || s[s.length - 1] / s[0] <= 8) return none;
  const own = ours.filter(Boolean).sort((a, b) => a - b), perMl = /\|inj-.*\/1ml$|\|inj-(infusion|pen|cartridge)/.test(key);
  // 30/12/2026 «لكل 1 مل» بس هي اللي ممكن تبقى فيالات بأحجام مختلفة. والمجموعة الصغيرة: أسعارنا من فواتير حديثة فهي المرجع، والبعيد عنها مابيتعرضش
  if (s.length < 4 && own.length && !perMl) { const m = own[own.length >> 1]; return { block: false, odd: (u) => !!u && (u > 8 * m || u < m / 4) }; }
  if (s.length < 4 || perMl) return { block: true, odd: () => false };
  const mid = s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
  return { block: false, odd: (u) => !!u && (u > 15 * mid || u < mid / 4) };
}

// الحقن: ملح الديكلوفيناك والديكساميثازون مابيفرقش فى الأمبول (75 مجم/3 مل هي هي)، بعكس الأقراص والقطرات
const INJ_SALT = { 'diclofenac sodium': 'diclofenac', 'diclofenac potassium': 'diclofenac', 'dexamethasone sodium phosphate': 'dexamethasone', 'dexamethasone phosphate': 'dexamethasone', 'hydrocortisone sodium succinate': 'hydrocortisone' };
const keyParts = (it, form) => { const p = ingredientParts(it.active_ingredient); return p && /^inj-(amp|vial|infusion)/.test(form || '') ? [...new Set(p.map((x) => INJ_SALT[x] || x))].sort() : p; };
// محلول بنفس الكمية ونفس الحجم = نفس الحقنة، سواء العلبة مكتوب عليها أمبول أو فيال (فاموتيفلكس 20 مجم/2 مل). «لكل 1 مل» لأ: ممكن فيال كبير
// 30/12/2026 المحاليل (جلوكوز وملح ورينجر): 25 مل مش بديل لـ 500 مل، فحجم الزجاجة جزء من المجموعة، ومن غير حجم = مفيش بديل
const bottle = (it) => { const v = [...new Set([...low(it.name_en).matchAll(/(\d+(?:\.\d+)?)\s*(ml|l|litre)\b/g)].map((m) => +m[1] * (m[2] === 'ml' ? 1 : 1000)))]; return v.length === 1 ? v[0] : 0; };
const isFluid = (it, form, st) => form === 'inj-infusion' && (st === 'std' || /\/1ml$/.test(st || '')) && !/(?:\b|\d)(amp|vial)/.test(low(it.name_en));
const injForm = (form, st) => (/^inj-(amp|vial|infusion)$/.test(form) && /\/(?!1ml)[\d.]+ml$/.test(st) ? 'inj-sol' : form);

/** هوية الدوا للمقارنة: key = null معناها «مانقدرش نأكد بديل» */
export function identify(it) {
  if (it.type !== 'drug') return { key: null, form: null, pack: null, unitPrice: null, sensitive: false };
  const parts = keyParts(it, formKey(it)), form = formKey(it), st = strengthKey(it, form, parts), fluid = isFluid(it, form, st), pack = fluid && bottle(it) ? { n: 1, unit: 'زجاجة' } : packOf(it, form);
  // 28/12/2026 وصف الذوبان أحيانًا بالعربي بس. مانفترضش إن ده قرص عادي، ولا نساوي الشريحة بالقرص.
  // displayOnlyKey لعرضه في قسم «شكل مختلف» فقط، من غير ربط تلقائي أو مقارنة أسعار.
  const ml = fluid ? bottle(it) : 0, one = ml && st.match(/^([\d.]+)mcg\/1ml$/); // «1% 100 ml» = «1 g/100 ml»
  const fs = one ? `inj-sol|${r6(one[1] * ml)}mcg/${ml}ml` : `${ml ? `inj-infusion-${ml}` : injForm(form, st)}|${st}`;
  const key = parts && form && st && (!fluid || ml) ? `${parts.join('+')}|${fs}` : null;
  const different = form === 'tab' && /ذوب|ذائب|بتدوب|تتفتت/.test(it.name_ar || '');
  return { key: different ? null : key, displayOnlyKey: different ? key : null, form, pack, unitPrice: pack && it.price > 0 ? it.price / pack.n : null, sensitive: isSensitive(it, parts) };
}
