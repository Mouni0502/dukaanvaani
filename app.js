// Shop data, conversation flow, voice and screens.
const KEY = 'dukaanvaani-v1';
const $ = (id) => document.getElementById(id);
const START_STOCK = { rice: 50, sugar: 30, oil: 20, soap: 4, atta: 25, dal: 25, salt: 40, tea: 20, milk: 30, biscuit: 60, egg: 60, chilli: 20, turmeric: 20, shampoo: 40, toothpaste: 15, detergent: 3 };
// Start in the phone's language when it is Hindi or Telugu.
const phoneLang = () => (navigator.languages || []).map((l) => l.slice(0, 2)).find((l) => TEXT[l]) || 'en';
const fresh = () => ({ lang: phoneLang(), chosen: false, stock: { ...START_STOCK }, sales: [] });

let data = load();
let pending = null; // question waiting for an answer
let misses = 0; // sentences in a row that were not understood

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && saved.stock && Array.isArray(saved.sales) && TEXT[saved.lang]) {
      saved.stock = { ...START_STOCK, ...saved.stock }; // add newly introduced products
      return saved;
    }
  } catch (e) { /* storage blocked or damaged: start fresh */ }
  return fresh();
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* keep in memory */ }
  render();
}

const t = () => TEXT[data.lang];
const itemName = (id) => t().items[id] || id;
const fill = (key, values = {}) => t()[key].replace(/\{(\w+)\}/g, (_, k) => values[k]);
const todaySales = () => data.sales.filter((s) => new Date(s.time).toDateString() === new Date().toDateString());
const todayTotal = () => todaySales().reduce((sum, s) => sum + s.amount, 0);

function say(message, status) {
  $('reply').textContent = message;
  $('status').textContent = status || t().ready;
  $('confirm').hidden = !(pending && (pending.type === 'confirm' || pending.type === 'newItem'));
  if (!window.speechSynthesis) return;
  speechSynthesis.cancel();
  const speech = new SpeechSynthesisUtterance(message);
  speech.lang = t().code;
  speechSynthesis.speak(speech);
}

function ask(next, message) {
  pending = next;
  say(message);
}

// Checks that all details are present before asking the user to confirm.
function prepare(cmd) {
  if (!cmd.product) {
    if (cmd.name) return ask({ type: 'newItem', cmd }, fill('newItem', { item: cmd.name }));
    return ask({ type: 'slot', slot: 'product', cmd }, fill('needProduct'));
  }
  if (cmd.qty === null) return ask({ type: 'slot', slot: 'qty', cmd }, fill('needQty'));
  if (!Number.isInteger(cmd.qty) || cmd.qty <= 0) {
    return ask({ type: 'slot', slot: 'qty', cmd }, fill('whole'));
  }
  if (cmd.intent === 'sale') {
    if (cmd.amount === null || cmd.amount <= 0) {
      return ask({ type: 'slot', slot: 'amount', cmd }, fill('needAmount'));
    }
    const left = data.stock[cmd.product];
    if (cmd.qty > left) {
      pending = null;
      return say(fill('short', { left, item: itemName(cmd.product) }));
    }
    if (cmd.each) { cmd.amount *= cmd.qty; cmd.each = false; }
  }
  const values = { qty: cmd.qty, item: itemName(cmd.product), amount: cmd.amount };
  ask({ type: 'confirm', cmd }, fill(cmd.intent === 'sale' ? 'askSale' : 'askAdd', values));
}

// Runs only after the user says yes.
function commit(cmd) {
  const id = cmd.product;
  let message;
  if (cmd.intent === 'undo') {
    const index = data.sales.findIndex((s) => s.id === cmd.saleId);
    if (index < 0) return say(fill('noSale'));
    const [sale] = data.sales.splice(index, 1);
    data.stock[sale.product] += sale.qty;
    message = fill('undone', { left: data.stock[sale.product], item: itemName(sale.product) });
  } else if (cmd.intent === 'add') {
    data.stock[id] += cmd.qty;
    message = fill('added', { left: data.stock[id], item: itemName(id) });
  } else {
    if (cmd.qty > data.stock[id]) return say(fill('short', { left: data.stock[id], item: itemName(id) }));
    data.stock[id] -= cmd.qty;
    data.sales.push({ id: Date.now(), time: Date.now(), product: id, qty: cmd.qty, amount: cmd.amount });
    message = fill('sold', { left: data.stock[id], item: itemName(id) });
  }
  save();
  say(message, t().saved);
}

function answerPending(result) {
  const { type, cmd, slot, name } = pending;
  if (result.intent === 'no') { pending = null; say(fill('cancelled')); return true; }
  if (type === 'confirm') {
    if (result.intent === 'yes') { pending = null; commit(cmd); return true; }
    if (result.intent === 'unknown') { say(fill('sayYes')); return true; }
  } else if (type === 'newItem') {
    if (result.intent === 'yes') { ask({ type: 'newStock', cmd, name: cmd.name }, fill('needStock', { item: cmd.name })); return true; }
    if (result.intent === 'unknown') { say(fill('sayYes')); return true; }
  } else if (type === 'newStock' && result.intent === 'unknown') {
    const count = result.numbers[0];
    if (!Number.isInteger(count)) { say(fill('whole')); return true; }
    data.stock[name] = count;
    save();
    cmd.product = name;
    if (cmd.intent === 'add') { pending = null; say(fill('created', { item: name }), t().saved); } else prepare(cmd);
    return true;
  } else if (type === 'slot' && (result.intent === 'unknown' || result.intent === 'sale')) {
    if (slot === 'product' && result.product) cmd.product = result.product;
    else if (slot !== 'product' && result.numbers.length) cmd[slot] = result.numbers[0];
    else return false;
    if (slot === 'amount') cmd.each = cmd.each || result.each;
    prepare(cmd);
    return true;
  }
  return false; // a new command replaces the old question
}

// Replies in the language whose script was heard or typed.
function detectLanguage(text, result) {
  const lang = /[\u0C00-\u0C7F]/.test(text) ? 'te' : /[\u0900-\u097F]/.test(text) ? 'hi' : /[a-z]{2}/i.test(text) ? 'en' : null;
  if (lang && lang !== data.lang && (result.intent !== 'unknown' || result.product)) {
    data.lang = lang;
    save();
  }
}

// Large buttons, each in its own script, so no reading of English is needed.
function showPicker(show) {
  $('picker').hidden = !show;
}

function chooseLanguage(lang) {
  data.lang = lang;
  data.chosen = true;
  misses = 0;
  showPicker(false);
  save();
  $('heard').textContent = '';
  say(pending ? t().sayAgain : t().ready);
}

// The phone offers several guesses. Take the first one that makes sense.
function bestGuess(guesses) {
  const useful = (text) => {
    const r = Parser.parse(text, Object.keys(data.stock));
    if (pending) return r.intent === 'yes' || r.intent === 'no' || r.numbers.length > 0 || r.product;
    return r.intent !== 'unknown' && (!['sale', 'add'].includes(r.intent) || r.product);
  };
  return guesses.find(useful) || guesses[0];
}

function handle(text, fromButton) {
  $('heard').textContent = '“' + text + '”';
  $('status').textContent = t().processing;
  const result = Parser.parse(text, Object.keys(data.stock));
  if (!fromButton) detectLanguage(text, result);
  if (pending && answerPending(result)) { misses = 0; return; }
  const waiting = pending;
  pending = null;
  if (result.intent !== 'unknown') misses = 0;
  if (result.intent === 'sale' || result.intent === 'add') return prepare(result);
  if (result.intent === 'total') return say(fill('total', { amount: todayTotal() }));
  if (result.intent === 'stock') {
    const ids = result.product ? [result.product] : Object.keys(data.stock);
    return say(ids.map((id) => fill('left', { left: data.stock[id], item: itemName(id) })).join(' '));
  }
  if (result.intent === 'undo') {
    const sale = data.sales[data.sales.length - 1];
    if (!sale) return say(fill('noSale'));
    const values = { qty: sale.qty, item: itemName(sale.product), amount: sale.amount };
    return ask({ type: 'confirm', cmd: { intent: 'undo', saleId: sale.id } }, fill('askUndo', values));
  }
  pending = waiting;
  say(fill('unknown'));
  misses += 1;
  if (misses >= 2) showPicker(true);
}

function listen() {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) return say(t().noVoice);
  if (window.speechSynthesis) speechSynthesis.cancel();
  const recognition = new Recognition();
  recognition.lang = t().code;
  recognition.maxAlternatives = 5;
  const done = () => { $('mic').classList.remove('listening'); $('mic').disabled = false; };
  let heard = false;
  recognition.onresult = (event) => { heard = true; handle(bestGuess(Array.from(event.results[0], (r) => r.transcript))); };
  recognition.onerror = () => { heard = true; done(); say(t().noVoice); };
  recognition.onend = () => { done(); if (!heard) $('status').textContent = t().ready; };
  $('mic').classList.add('listening');
  $('mic').disabled = true;
  $('status').textContent = t().listening;
  recognition.start();
}

function list(element, rows) {
  element.replaceChildren(...(rows.length ? rows : [[t().empty, '']]).map(([left, right, warn]) => {
    const li = document.createElement('li');
    if (warn) li.className = 'warn';
    [left, right].forEach((value) => {
      const span = document.createElement('span');
      span.textContent = value;
      li.appendChild(span);
    });
    return li;
  }));
}

function render() {
  document.documentElement.lang = data.lang;
  document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t()[el.dataset.t]; });
  $('lang').value = data.lang;
  $('text').placeholder = t().type;
  $('example').textContent = t().example;
  $('revenue').textContent = '₹' + todayTotal();
  const stock = Object.entries(data.stock).map(([id, n]) => [itemName(id), (n < 5 ? '⚠️ ' : '') + n, n < 5]);
  list($('stockList'), stock);
  list($('lowList'), stock.filter((row) => row[2]));
  const sales = todaySales().reverse().map((s) => {
    const time = new Date(s.time).toLocaleTimeString(t().code, { hour: '2-digit', minute: '2-digit' });
    return [`${time} · ${s.qty} ${itemName(s.product)}`, '₹' + s.amount];
  });
  list($('historyList'), sales);
  list($('recent'), sales.slice(0, 3));
}

$('mic').onclick = listen;
$('yes').onclick = () => handle('yes', true);
$('no').onclick = () => handle('no', true);
document.querySelectorAll('#picker button').forEach((button) => {
  button.onclick = () => chooseLanguage(button.dataset.lang);
});
$('typed').onsubmit = (event) => {
  event.preventDefault();
  const text = $('text').value.trim();
  $('text').value = '';
  if (text) handle(text);
};
$('lang').onchange = (event) => {
  data.lang = event.target.value;
  data.chosen = true;
  pending = null;
  save();
  $('heard').textContent = '';
  $('reply').textContent = t().ready;
  $('status').textContent = '';
  $('confirm').hidden = true;
};
$('reset').onclick = () => {
  if (!window.confirm(t().reset + '?')) return;
  data = Object.assign(fresh(), { lang: data.lang, chosen: true });
  pending = null;
  $('heard').textContent = '';
  $('reply').textContent = t().ready;
  $('confirm').hidden = true;
  save();
};
document.querySelectorAll('nav button').forEach((button) => {
  button.onclick = () => {
    document.querySelectorAll('.screen').forEach((s) => { s.hidden = s.id !== button.dataset.screen; });
    document.querySelectorAll('nav button').forEach((b) => b.classList.toggle('active', b === button));
  };
});

render();
$('reply').textContent = t().ready;
showPicker(!data.chosen);
