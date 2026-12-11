import { difficultyNames, nextText } from './texts.js';
import { highlightPassage } from './typing.js';

const byId = id => document.getElementById(id);
const setup = byId('solo-setup');
const play = byId('solo-play');
const result = byId('solo-result');
const typed = byId('solo-typed');
const passage = byId('solo-passage');
const message = byId('solo-message');
const duration = byId('solo-seconds');
const timed = byId('solo-timed');
const difficulty = byId('solo-difficulty');
const next = byId('solo-next');
const defaults = { easy: 30, medium: 60, hard: 90 };
let solo;
let timer;
let deadlineTimer;
let durationEdited = false;

function selectMode(individual) {
  byId('group-mode').setAttribute('aria-pressed', String(!individual));
  byId('solo-mode').setAttribute('aria-pressed', String(individual));
  byId('group-entry').hidden = individual;
  setup.hidden = !individual;
}
byId('group-mode').addEventListener('click', () => selectMode(false));
byId('solo-mode').addEventListener('click', () => selectMode(true));
difficulty.addEventListener('change', () => {
  if (!durationEdited) duration.value = defaults[difficulty.value];
});
duration.addEventListener('input', () => { durationEdited = true; });
timed.addEventListener('change', () => { duration.disabled = !timed.checked; });

function format(ms) {
  return (ms / 1000).toFixed(3) + ' ث';
}

function clearClock() {
  clearInterval(timer);
  clearTimeout(deadlineTimer);
}

function stop() {
  clearClock();
  solo = null;
  byId('solo-room').hidden = true;
  byId('landing').hidden = false;
  selectMode(true);
  byId('solo-mode').focus();
}

function beginRound() {
  const { language, level, used, results, rounds } = solo;
  const text = nextText(language, level, used);
  if (!text) { stop(); return; }
  used.push(text);
  solo.text = text;
  clearClock();
  solo.start = Date.now() + 3000;
  solo.deadline = solo.limit === null ? null : solo.start + solo.limit;
  solo.active = false;
  solo.finished = false;
  typed.value = '';
  typed.disabled = true;
  typed.removeAttribute('aria-invalid');
  typed.dir = passage.dir = language === 'ar' ? 'rtl' : 'ltr';
  passage.lang = language;
  message.textContent = '';
  byId('solo-round-label').textContent = 'الجولة ' + (results.length + 1) + ' من ' + rounds + ' · ' + difficultyNames[level];
  result.hidden = true;
  play.hidden = false;
  updateClock();
  timer = setInterval(updateClock, 100);
  if (solo.deadline !== null) {
    deadlineTimer = setTimeout(updateClock, Math.max(0, solo.deadline - Date.now()));
  }
}

function updateClock() {
  if (!solo || solo.finished) return;
  const now = Date.now();
  if (solo.deadline !== null && now >= solo.deadline) { finish(null); return; }
  const elapsed = now - solo.start;
  const timerLabel = byId('solo-timer');
  if (elapsed < 0) {
    passage.textContent = 'استعد للكتابة…';
    timerLabel.textContent = Math.ceil(-elapsed / 1000);
    return;
  }
  if (!solo.active) {
    solo.active = true;
    passage.textContent = solo.text;
    typed.disabled = false;
    if (matchMedia('(pointer:fine)').matches) typed.focus();
  }
  timerLabel.textContent = solo.deadline === null ? (elapsed / 1000).toFixed(1) + ' ث' :
    'متبقّي ' + Math.ceil((solo.deadline - now) / 1000) + ' ث';
}

function finish(ms) {
  if (!solo || solo.finished) return;
  solo.finished = true;
  solo.active = false;
  clearClock();
  typed.disabled = true;
  if (ms === null) byId('solo-timer').textContent = 'انتهى الوقت';
  byId('solo-outcome').hidden = ms !== null;
  solo.results.push(ms);
  const { results, rounds } = solo;
  const complete = results.length === rounds;
  byId('solo-result-title').textContent = complete ? 'نتيجة اللعب الفردي' : 'نتيجة الجولة ' + results.length;
  if (complete) {
    const finished = results.filter(value => value !== null);
    byId('solo-summary').textContent = 'أكملت ' + finished.length + ' من ' + rounds + ' جولات' +
      (finished.length ? ' · متوسط وقت الإكمال ' + format(finished.reduce((sum, x) => sum + x, 0) / finished.length) : '');
  } else {
    byId('solo-summary').textContent = ms === null ? '' : 'زمن إكمال النص ' + format(ms);
  }
  byId('solo-times').hidden = !complete;
  byId('solo-times').replaceChildren(...(complete ? results.map((time, index) => {
    const item = document.createElement('li');
    const name = document.createElement('span');
    name.className = 'solo-result-round';
    name.textContent = 'الجولة ' + (index + 1);
    const score = document.createElement('strong');
    score.textContent = time === null ? 'خسارة · انتهى الوقت' : format(time);
    item.append(name, score);
    return item;
  }) : []));
  next.textContent = complete ? 'العب من جديد' : 'الجولة التالية';
  play.hidden = true;
  result.hidden = false;
  byId('solo-result-title').focus();
}

setup.addEventListener('submit', event => {
  event.preventDefault();
  const data = new FormData(setup);
  const seconds = duration.valueAsNumber;
  if (timed.checked && (!Number.isInteger(seconds) || seconds < 5 || seconds > 1800)) {
    duration.reportValidity();
    return;
  }
  solo = {
    rounds: Number(data.get('rounds')),
    level: data.get('difficulty'),
    language: data.get('language'),
    limit: timed.checked ? seconds * 1000 : null,
    used: [],
    results: []
  };
  byId('landing').hidden = true;
  byId('solo-room').hidden = false;
  beginRound();
});

typed.addEventListener('input', event => {
  if (event.isComposing || !solo?.active) return;
  const now = Date.now();
  if (solo.deadline !== null && now >= solo.deadline) { finish(null); return; }
  const elapsed = now - solo.start;
  const { error, complete } = highlightPassage(passage, solo.text, typed.value);
  typed.setAttribute('aria-invalid', String(!!error));
  if (message.textContent !== error) message.textContent = error;
  if (complete) finish(elapsed);
});
for (const event of ['paste', 'drop']) typed.addEventListener(event, action => action.preventDefault());
next.addEventListener('click', () => {
  if (solo.results.length < solo.rounds) beginRound();
  else stop();
});
byId('solo-exit').addEventListener('click', stop);

document.addEventListener('visibilitychange', updateClock);
window.addEventListener('pageshow', updateClock);
