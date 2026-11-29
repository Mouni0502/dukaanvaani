// Turns a spoken sentence (Telugu, Hindi, English or mixed) into a command.
// Rule-based, so it needs no API key.
(function (root) {
  const norm = (s) => s.normalize('NFC').toLowerCase();
  const words = (s) => norm(s).split(' ');

  const PRODUCTS = {
    rice: 'rice chawal chaval चावल బియ్యం biyyam राइस రైస్',
    sugar: 'sugar cheeni chini चीनी शक्कर చక్కెర పంచదార chakkera panchadara शुगर షుగర్',
    oil: 'oil tel तेल నూనె nune noone ऑयल ఆయిల్',
    soap: 'soap sabun साबुन సబ్బు సబ్బులు sabbu sabbulu सोप సోప్',
    atta: 'atta aata flour wheat आटा గోధుమ పిండి आटे आटा',
    dal: 'dal daal dhal pulses दाल పప్పు पल्सेस',
    salt: 'salt namak नमक ఉప్పు uppu साल्ट సాల్ట్',
    tea: 'tea chai चाय టీ చాయ్ తేయాకు',
    milk: 'milk doodh dudh दूध పాలు పాల paalu मिल्क మిల్క్',
    biscuit: 'biscuit बिस्कुट बिस्किट బిస్కెట్ బిస్కట్',
    egg: 'egg anda ande अंडा अंडे గుడ్లు గుడ్డు ఎగ్',
    chilli: 'chilli chili mirchi मिर्च మిర్చి కారం karam',
    turmeric: 'turmeric haldi हल्दी పసుపు pasupu',
    shampoo: 'shampoo शैम्पू शैंपू షాంపూ',
    toothpaste: 'toothpaste paste टूथपेस्ट పేస్ట్ టూత్‌పేస్ట్',
    detergent: 'detergent surf डिटर्जेंट सर्फ డిటర్జెంట్ సర్ఫ్',
  };

  const NUMBERS = {};
  const addNumbers = (list) => list.split(' ').forEach((pair) => {
    const [word, value] = pair.split(':');
    NUMBERS[norm(word)] = Number(value);
  });
  addNumbers('one:1 two:2 three:3 four:4 five:5 six:6 seven:7 eight:8 nine:9 ten:10 eleven:11 twelve:12 fifteen:15 twenty:20 thirty:30 forty:40 fifty:50 sixty:60 seventy:70 eighty:80 ninety:90 hundred:100 thousand:1000');
  addNumbers('ek:1 do:2 teen:3 char:4 chaar:4 paanch:5 panch:5 saat:7 aath:8 nau:9 das:10 bees:20 pachas:50 pachaas:50 dhai:2.5 sau:100 hazaar:1000');
  addNumbers('एक:1 दो:2 तीन:3 चार:4 पांच:5 पाँच:5 छह:6 सात:7 आठ:8 नौ:9 दस:10 पंद्रह:15 बीस:20 पच्चीस:25 तीस:30 चालीस:40 पचास:50 ढाई:2.5 सौ:100 हज़ार:1000 हजार:1000');
  addNumbers('ఒక:1 ఒకటి:1 రెండు:2 మూడు:3 నాలుగు:4 ఐదు:5 అయిదు:5 ఆరు:6 ఏడు:7 ఎనిమిది:8 తొమ్మిది:9 పది:10 పదిహేను:15 ఇరవై:20 ముప్పై:30 నలభై:40 యాభై:50 వంద:100 వందల:100 వందలు:100 నూరు:100 వెయ్యి:1000');

  // English words as the phone writes them when it is listening in Hindi or Telugu.
  addNumbers('वन:1 टू:2 थ्री:3 फोर:4 फाइव:5 सिक्स:6 सेवन:7 एट:8 नाइन:9 टेन:10 ట్వంటీ:20 వన్:1 టూ:2 త్రీ:3 ఫోర్:4 ఫైవ్:5 సిక్స్:6 సెవెన్:7 ఎయిట్:8 నైన్:9 టెన్:10 ट्वेंटी:20 फिफ्टी:50 ఫిఫ్టీ:50 हंड्रेड:100 హండ్రెడ్:100');
  addNumbers('thirteen:13 fourteen:14 sixteen:16 seventeen:17 eighteen:18 nineteen:19 chhe:6 ग्यारह:11 बारह:12 पचहत्तर:75 साठ:60 सत्तर:70 अस्सी:80 नब्बे:90 పదకొండు:11 పన్నెండు:12 ముప్ఫై:30 అరవై:60 డెబ్బై:70 ఎనభై:80 తొంభై:90');

  const CURRENCY = words('rupees rupee rs ₹ rupaye rupay rupaiya रुपये रुपए रुपया रूपये రూపాయ रुपीस रुपीज़ రూపీస్');
  const EACH = ['each', 'per piece', 'per packet', 'apiece', 'हर एक', 'प्रति', 'ఒక్కొక్కటి', 'ఒక్కోటి'].map(norm);
  const YES = words('yes yeah ok okay save confirm haan han हाँ हां जी సరే అవును avunu sare यस ఎస్ ओके ఓకే');
  const NO = words('no cancel nahi nahin नहीं ना मत కాదు వద్దు vaddu kaadu नो నో');
  const UNDO = words('undo वापस रद्द రద్దు వెనక్కి अनडू అన్డూ');
  const ADD = words('add जोड़ जोड़ो जोड़ें jodo చేర్చు చేర్చండి యాడ్ ऐड ఆడ్ एड');
  const TOTAL = words('total sales revenue earnings कुल बिक्री कमाई bikri kamai మొత్తం అమ్మకాలు ఆదాయం टोटल सेल्स టోటల్ సేల్స్');
  const ASK = words('how what left remaining कितना कितने कितनी बचा बचे kitna kitne bacha ఎంత ఎన్ని మిగిలి लेफ्ट లెఫ్ట్');
  const SOLD = words('sold sell sale becha beche bech बेचा बेचे बेची बेच అమ్మాను అమ్మాం అమ్మిన ammanu सोल्ड సోల్డ్ అమ్మేశాను');
  const FILLER = words('i we a an the of for to in at rupees rupee rs ₹ sold sell sale add stock packet packets bottle bottles bar bars piece pieces box boxes kilo kg sachet tube each per today');

  // Latin words must match exactly (or as a plural). Indian-language words may carry suffixes.
  function has(token, list) {
    return list.some((w) => {
      if (/^[a-z]+$/.test(w)) return token === w || token === w + 's';
      return token === w || (w.length > 2 && token.startsWith(w));
    });
  }

  function tokenize(text) {
    return norm(text)
      .replace(/[०-९]/g, (d) => d.charCodeAt(0) - 0x0966)
      .replace(/[౦-౯]/g, (d) => d.charCodeAt(0) - 0x0c66)
      .replace(/(\d),(?=\d)/g, '$1')
      .replace(/₹/g, ' ₹ ')
      .replace(/(\d)(?=[^\d.\s])/g, '$1 ')
      .replace(/([^\d\s.])(?=\d)/g, '$1 ')
      .replace(/\.(?!\d)|[,?!।;:"-]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);
  }

  // Finds numbers, joining spoken parts such as "two hundred fifty".
  function findNumbers(tokens) {
    const found = [];
    let current = null;
    tokens.forEach((token, i) => {
      const isDigit = /^\d+(\.\d+)?$/.test(token);
      const value = isDigit ? Number(token) : NUMBERS[token];
      if (value === undefined) { current = null; return; }
      if (current && value >= 100 && value > current.last) {
        current.value = value === 100
          ? current.value - (current.value % 100) + (current.value % 100) * 100
          : current.value * value;
      } else if (current && !isDigit && (current.last >= 100 || (current.last >= 20 && value < 10))) {
        current.value += value;
      } else {
        current = { value, start: i };
        found.push(current);
      }
      current.last = value;
      current.end = i;
    });
    return found;
  }

  function findProduct(tokens, extra) {
    const all = Object.assign({}, PRODUCTS);
    (extra || []).forEach((name) => { if (!all[name]) all[name] = name; });
    return Object.keys(all).find((id) => tokens.some((t) => has(t, words(all[id])))) || null;
  }

  function guessName(tokens) {
    const skip = (t) => FILLER.includes(t) || NUMBERS[t] !== undefined || /\d/.test(t);
    const start = tokens.findIndex((t) => NUMBERS[t] !== undefined || /^\d/.test(t));
    if (start < 0) return null;
    const name = tokens.slice(start + 1).find((t) => !skip(t));
    return name && /^[a-z]{3,}$/.test(name) ? name.replace(/s$/, '') : null;
  }

  function parse(text, knownProducts) {
    let clean = norm(text);
    const each = EACH.some((p) => clean.includes(p));
    EACH.forEach((p) => { clean = clean.split(p).join(' '); });
    const tokens = tokenize(clean);
    const any = (list) => tokens.some((t) => has(t, list));
    const numbers = findNumbers(tokens);
    const product = findProduct(tokens, knownProducts);
    const result = { intent: 'unknown', product, name: null, qty: null, amount: null, each, numbers: numbers.map((n) => n.value) };

    // The amount is the number next to a currency word, or after "for".
    let money = numbers.find((n) => has(tokens[n.end + 1] || '', CURRENCY) || has(tokens[n.start - 1] || '', CURRENCY));
    if (!money) money = numbers.find((n) => tokens[n.start - 1] === 'for' || tokens[n.start - 1] === 'at');
    const quantity = numbers.find((n) => n !== money);
    if (money) result.amount = money.value;
    if (quantity) result.qty = quantity.value;
    // Two plain numbers: the first is quantity, the second is amount.
    if (!money && numbers.length > 1) result.amount = numbers[1].value;

    const exact = (list) => tokens.length > 0 && tokens.length <= 3 && any(list) && !numbers.length && !product;
    if (any(UNDO)) result.intent = 'undo';
    else if (exact(NO)) result.intent = 'no';
    else if (exact(YES)) result.intent = 'yes';
    else if (any(ADD)) result.intent = 'add';
    else if (!product && !numbers.length && any(TOTAL)) result.intent = 'total';
    else if (!money && any(ASK) && (product || any(words('stock स्टॉक స్టాక్')))) result.intent = 'stock';
    else if (any(SOLD) || (product && numbers.length)) result.intent = 'sale';

    if (!product && (result.intent === 'sale' || result.intent === 'add')) result.name = guessName(tokens);
    return result;
  }

  const api = { parse, PRODUCTS };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Parser = api;
})(this);
