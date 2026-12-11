import { qrDataUrl } from './qr.js';
import { playApplause, prepareApplause } from './applause.js';
import { nextText, difficultyNames } from './texts.js';
import { clean, highlightPassage } from './typing.js';

const $ = id => document.getElementById(id);
const show = (id, visible) => { $(id).hidden = !visible; };
const label = (id, text) => { $(id).textContent = text; };
const storage = 'typing-rally-session';
let session;
try { session = JSON.parse(sessionStorage.getItem(storage)); } catch {}
let state, viewKey, offset = 0, noticeTimer, pollTimer, polling, notifying = false, submitted, submitting;
const initialPin = new URL(location.href).searchParams.get('pin');
const displayKey = new URLSearchParams(location.hash.slice(1)).get('screen');
if (/^\d{6}$/.test(initialPin ?? '') && /^[a-f0-9]{32}$/.test(displayKey ?? '')) {
  session = { pin: initialPin, key: displayKey };
}
const digits = text => text.replace(/[٠-٩۰-۹]/g, char => String(char.charCodeAt(0) & 15)).replace(/\D/g, '');
const seconds = ms => (ms / 1000).toFixed(3) + ' ث';
let generatedText = '';
let celebratedPin = null;
let showLastRound = false;
const pointsFormat = new Intl.NumberFormat('en');
const podiumNames = ['المركز الأول', 'المركز الثاني', 'المركز الثالث'];

async function api(action, body, pin = session?.pin, key = session?.key) {
  const headers = { 'content-type': 'application/json' };
  if (key) headers.authorization = 'Bearer ' + key;
  const response = await fetch('/api/' + (action === 'create' ? action : pin + '/' + action), {
    method: body ? 'POST' : 'GET', headers, body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(9000)
  });
  const data = await response.json();
  if (!response.ok) throw Object.assign(new Error(data.error), { status: response.status });
  return data;
}

function notice(message) {
  label('notice', message);
  show('notice', true);
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => show('notice', false), 6000);
}
function errorMessage(error) {
  return error.status ? error.message : 'تعذّر الاتصال. حاول مرة أخرى.';
}
function storeSession(pin, key) {
  session = { pin, key };
  try { sessionStorage.setItem(storage, JSON.stringify(session)); } catch {}
  openRoom();
}
function forgetSession() {
  session = null;
  state = null;
  viewKey = null;
  celebratedPin = null;
  showLastRound = false;
  label('last-round-toggle', 'نتائج الجولة الأخيرة');
  $('last-round-toggle').setAttribute('aria-expanded', 'false');
  $('final-all').open = false;
  clearTimeout(pollTimer);
  try { sessionStorage.removeItem(storage); } catch {}
  label('connection', '');
  show('room', false);
  show('fullscreen', false);
  show('projector', false);
  document.body.classList.remove('projector-view', 'projector-play');
  show('landing', true);
}
function openRoom() {
  const url = new URL('/', location.href);
  url.searchParams.set('pin', session.pin);
  $('share-url').value = url.href;
  const qr = qrDataUrl(url.href);
  $('qr').src = qr;
  $('projector-qr').src = qr;
  label('room-pin', session.pin);
  label('projector-pin', session.pin);
  label('projector-address', location.host);
  poll();
}
function schedule(delay) {
  clearTimeout(pollTimer);
  if (session) pollTimer = setTimeout(poll, delay);
}
async function poll() {
  if (polling || !session) return;
  polling = true;
  const currentSession = session;
  const sent = Date.now();
  try {
    const response = await api('state');
    if (currentSession !== session) return;
    offset = response.now - (sent + Date.now()) / 2;
    state = response;
    if (state.removed) {
      forgetSession();
      notice('أخرجك المشرف من المسابقة.');
      return;
    }
    label('connection', '');
    render();
  } catch (error) {
    if (currentSession !== session) return;
    if ([403, 404].includes(error.status)) {
      forgetSession();
      notice(error.message);
    } else {
      label('connection', 'جارٍ إعادة الاتصال…');
    }
  } finally {
    polling = false;
    schedule(state?.state === 'countdown' ? 350 : state?.state === 'play' ? 1050 : 1650);
  }
}

const phaseLabels = {
  lobby: 'غرفة الانتظار', countdown: 'تبدأ قريبًا', play: 'الجولة جارية',
  results: 'نتائج الجولة', ended: 'انتهت المسابقة'
};

function render() {
  const { host, display, screenKey, title, round, roundNumber, count, results, myId, received } = state;
  const phase = state.state;
  const running = phase === 'play' || phase === 'countdown';
  const roundLimit = state.roundLimit ?? 40;
  const final = roundNumber > 0 && Array.isArray(state.standings);
  const canSetRound = host && ['lobby', 'results'].includes(phase) && roundNumber < roundLimit;
  const difficulty = difficultyNames[state.difficulty] ?? difficultyNames.medium;
  const canPlay = !!round?.eligible;
  const key = roundNumber + ':' + phase + ':' + host + ':' + canPlay + ':' + !!display;
  const changed = viewKey !== key;
  const previousRound = viewKey?.split(':')[0];
  if (previousRound !== String(roundNumber)) {
    $('typed').value = '';
    submitted = undefined;
  }
  viewKey = key;

  show('room', true);
  show('landing', false);
  document.body.classList.toggle('projector-view', !!display);
  document.body.classList.toggle('projector-play', !!display && running);
  show('host-tools', host && !final);
  show('invite-tools', host && phase === 'lobby');
  show('roster-tools', host && !running);
  show('projector', host && !!screenKey);
  show('fullscreen', !!display && !!document.documentElement.requestFullscreen);
  if (host && screenKey) {
    const url = new URL('/', location.href);
    url.searchParams.set('pin', state.pin);
    url.hash = new URLSearchParams({ screen: screenKey }).toString();
    $('projector').href = url;
  }
  $('room-layout').classList.toggle('solo', !host || final || running);
  $('room-layout').classList.toggle('running', running);
  label('room-title', title);
  label('room-phase', final ? phaseLabels.ended : phaseLabels[phase]);
  label('round-label', roundNumber ? 'الجولة ' + roundNumber + ' من ' + roundLimit : 'عدد الجولات · ' + roundLimit);
  label('room-difficulty', difficulty);
  label('participants', count + (host ? ' / 50 متسابقًا' : ' متسابقًا'));
  show('projector-lobby', !!display && phase === 'lobby');
  show('waiting', (phase === 'lobby' && !display) || (running && !canPlay));
  label('waiting-title', phase === 'lobby' ? 'غرفة الانتظار' : 'بانتظار الجولة التالية');
  label('waiting-text', phase === 'lobby' ?
    (host ? 'شارك رمز الانضمام ثم جهّز الجولة الأولى.' : 'تم تسجيل اسمك. ستبدأ الجولة عندما يطلقها المشرف.') :
    'بدأت الجولة الحالية قبل انضمامك. يمكنك المشاركة في الجولة التالية.');
  show('countdown', phase === 'countdown' && canPlay);
  show('play', phase === 'play' && canPlay);
  show('finale', final);
  show('results', ['results', 'ended'].includes(phase) && (!final || showLastRound));
  if (final) renderFinal(state.standings, myId);
  show('settings', canSetRound);
  if (canSetRound && changed) {
    $('prompt-editor').open = false;
    setSample();
  }
  show('home', final || phase === 'ended');
  label('settings-title', phase === 'results' ? 'إعداد الجولة التالية' : 'إعداد الجولة الأولى');
  label('start', phase === 'results' ? 'ابدأ الجولة التالية' : 'ابدأ الجولة');
  show('close', host && ['countdown', 'play'].includes(phase));
  show('end', host && phase !== 'ended');
  show('lock', host && phase !== 'ended');
  label('lock', state.locked ? 'افتح الانضمام' : 'أغلق الانضمام');
  if (host) renderRoster();
  if (phase === 'play' && canPlay) {
    show('typing', !host && !display);
    $('typed').dir = round.language === 'ar' ? 'rtl' : 'ltr';
    $('passage').dir = $('typed').dir;
    $('passage').lang = round.language;
    label('watching', '');
    if (!host && received !== null) submitted = received;
    if (changed) renderTyping();
    updateSubmission();
    if (changed && !host && !display && submitted === undefined && matchMedia('(pointer:fine)').matches) $('typed').focus();
  }
  if (['results', 'ended'].includes(phase)) {
    const completed = results.filter(result => result.ms !== null);
    const ranked = results.filter(result => (result.cumulativeRank ?? result.rank) !== null);
    const leaders = ranked.slice(0, 7);
    const personal = results.find(result => result.id === myId);
    label('results-title', !roundNumber ? 'انتهت المسابقة' : 'الترتيب العام بعد الجولة ' + roundNumber);
    const finalRound = phase === 'ended' || roundNumber === roundLimit;
    const summary = 'أكمل ' + completed.length + ' من ' + (round?.total ?? 0);
    label('results-note', (finalRound && roundNumber ? 'نهاية المسابقة · ' : '') + summary +
      (ranked.length > 7 ? ' · أعلى 7 بالمجموع' : ''));
    show('leaderboard-wrap', leaders.length > 0);
    show('no-results', roundNumber > 0 && leaders.length === 0);
    show('personal-result', !!personal && !leaders.some(result => result.id === myId));
    if (personal) {
      const ownRank = personal.cumulativeRank ?? personal.rank;
      const roundResult = personal.ms === null ?
        (personal.enteredRound === false ? 'لم تشارك في الجولة' : 'لم تكمل الجولة') :
        seconds(personal.ms) + ' · +' + pointsFormat.format(personal.points) + ' نقطة في الجولة';
      const place = ownRank ? 'المركز العام ' + ownRank + ' · ' : '';
      label('personal-result', 'نتيجتك: ' + place + roundResult + ' · المجموع ' +
        pointsFormat.format(personal.totalPoints ?? personal.points) + ' نقطة');
    }
    renderList('leaderboard', leaders, ({ id, name, ms, rank, cumulativeRank, points, totalPoints }, index) => {
      const place = cumulativeRank ?? rank ?? index + 1;
      const element = document.createElement('li');
      if (place === 1) element.classList.add('winner');
      if (id === myId) element.classList.add('you');
      element.append(
        span('place', String(place)),
        span('name', name, 'auto'),
        span('result-time', ms === null ? '—' : seconds(ms), 'auto'),
        span('result-points', points === undefined ? '—' : '+' + pointsFormat.format(points), 'ltr'),
        span('result-total', pointsFormat.format(totalPoints ?? points ?? 0), 'ltr')
      );
      return element;
    });
  }
  clock();
}

function playCelebration() {
  const button = $('applause');
  const played = playApplause(() => { button.disabled = false; });
  if (played) button.disabled = true;
  return played;
}

function renderFinal(standings, myId) {
  label('final-scoring', state.dropLowest ? 'الترتيب حسب مجموع النقاط بعد استبعاد أقل جولة لكل متسابق' :
    'النتائج النهائية بعد جمع نقاط كل الجولات');
  const winners = standings.filter(result => result.rank !== null).slice(0, 3);
  const personal = standings.find(result => result.id === myId);
  show('podium', winners.length > 0);
  show('final-empty', !winners.length);
  show('applause', winners.length > 0 && !!window.AudioContext);
  show('final-all', standings.length > 0);
  show('final-personal', !!personal && !winners.some(result => result.id === myId));
  if (personal) {
    const place = personal.rank === null ? 'لم تكمل أي جولة' : 'المركز ' + personal.rank;
    label('final-personal', 'نتيجتك النهائية · ' + place + ' · ' + pointsFormat.format(personal.points) + ' نقطة');
  }
  $('podium').dataset.count = String(winners.length);
  renderList('podium', winners, ({ rank, name, points }) => {
    const item = document.createElement('li');
    item.className = 'podium-place medal-' + rank;
    const trophy = span('medal-cup', '🏆');
    trophy.setAttribute('aria-hidden', 'true');
    item.append(trophy, span('medal-position', podiumNames[rank - 1]),
      span('medal-name', name, 'auto'),
      span('medal-points', pointsFormat.format(points) + ' نقطة'));
    return item;
  });
  renderList('final-list', standings, ({ rank, name, points, id }) => {
    const item = document.createElement('li');
    if (id === myId) item.classList.add('you');
    item.append(span('final-place', rank === null ? '—' : String(rank)),
      span('final-name', name, 'auto'), span('final-score', pointsFormat.format(points) + ' نقطة'));
    return item;
  });
  if (celebratedPin !== state.pin) {
    celebratedPin = state.pin;
    if (winners.length) {
      $('confetti').replaceChildren(...Array.from({ length: 30 }, (_, index) => {
        const piece = span('confetti-piece', '');
        piece.style.setProperty('--x', (index * 37 % 99) + '%');
        piece.style.setProperty('--i', String(index % 9));
        piece.style.setProperty('--drift', (index % 2 === 0 ? 55 : -55) + 'px');
        return piece;
      }));
      playCelebration();
    } else {
      $('confetti').replaceChildren();
    }
  }
}

for (const event of ['pointerdown', 'keydown']) {
  window.addEventListener(event, prepareApplause, { once: true });
}
$('applause').addEventListener('click', async () => {
  await prepareApplause();
  if (!playCelebration()) notice('تعذّر تشغيل الصوت في هذا المتصفح.');
});
$('last-round-toggle').addEventListener('click', () => {
  showLastRound = !showLastRound;
  show('results', showLastRound);
  label('last-round-toggle', showLastRound ? 'إخفاء نتائج الجولة الأخيرة' : 'نتائج الجولة الأخيرة');
  $('last-round-toggle').setAttribute('aria-expanded', String(showLastRound));
});

function span(className, text, dir) {
  const element = document.createElement('span');
  element.className = className;
  element.textContent = text;
  if (dir) element.dir = dir;
  return element;
}
function renderList(id, entries, row) {
  const node = $(id);
  const signature = JSON.stringify(entries);
  if (node.dataset.signature === signature) return;
  node.dataset.signature = signature;
  node.replaceChildren(...entries.map(row));
}
function renderRoster() {
  label('roster-count', state.count + ' / 50');
  show('empty-roster', !state.count);
  renderList('roster', state.roster.map(p => ({ ...p, ended: state.state === 'ended' })), ({ id, name, ended }) => {
    const li = document.createElement('li');
    li.append(span('name', name, 'auto'));
    if (ended) return li;
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'quiet';
    remove.textContent = 'إخراج';
    remove.setAttribute('aria-label', 'إخراج ' + name);
    remove.addEventListener('click', () => {
      if (confirm('إخراج ' + name + ' من المسابقة؟')) command('remove', { id }, remove);
    });
    li.append(remove);
    return li;
  });
}

function renderTyping() {
  const passage = state.round.passage;
  if (state.host || state.display) {
    label('passage', passage);
    return;
  }
  const { percent, error } = highlightPassage($('passage'), passage, $('typed').value);
  $('progress-fill').style.width = percent + '%';
  $('progress-fill').parentElement.setAttribute('aria-valuenow', percent);
  $('typed').setAttribute('aria-invalid', String(!!error));
  $('typing-status').classList.toggle('typing-error', !!error);
  if (submitted === undefined && !submitting && $('typing-status').textContent !== error) {
    label('typing-status', error);
  }
}
function updateSubmission() {
  const finished = submitted !== undefined;
  $('typed').readOnly = finished || submitting;
  $('typing').querySelector('button').disabled = finished || !!submitting;
  if (finished) label('typing-status', 'تم تسجيل وقتك · ' + seconds(submitted));
}
function clock() {
  if (!state?.round) return;
  const { start, until } = state.round;
  const now = Date.now() + offset;
  label('count', Math.max(0, Math.ceil((start - now) / 1000)) || 'انطلق');
  const time = Math.max(0, Math.ceil((until - now) / 1000));
  label('timer', until ? String(Math.floor(time / 60)).padStart(2, '0') + ':' + String(time % 60).padStart(2, '0') : 'بدون مؤقت');
}
setInterval(clock, 150);

async function submit() {
  if (submitting || submitted !== undefined || state?.state !== 'play') return;
  const text = $('typed').value;
  if (clean(text) !== state.round.passage) {
    label('typing-status', 'طابق النص وعلامات الترقيم أولًا.');
    $('typing-status').classList.add('typing-error');
    return;
  }
  const round = state.roundNumber;
  submitting = true;
  updateSubmission();
  try {
    const result = await api('submit', { text, round });
    if (state?.roundNumber === round) submitted = result.ms;
    poll();
  } catch (error) {
    label('typing-status', errorMessage(error));
  } finally {
    submitting = false;
    updateSubmission();
  }
}
async function command(action, data = {}, button) {
  if (notifying) return;
  notifying = true;
  if (button) button.disabled = true;
  try {
    await api(action, data);
    poll();
  } catch (error) { notice(errorMessage(error)); }
  finally {
    notifying = false;
    if (button) button.disabled = false;
  }
}
function onForm(id, handler) {
  $(id).addEventListener('submit', async event => {
    event.preventDefault();
    const button = event.currentTarget.querySelector('button[type=submit]');
    if (button.disabled) return;
    button.disabled = true;
    try { await handler(new FormData(event.currentTarget)); }
    catch (error) { notice(errorMessage(error)); }
    finally { button.disabled = false; }
  });
}
function setSample() {
  const language = $('language').value;
  const used = state?.usedPassages ?? [];
  generatedText = nextText(language, state?.difficulty ?? 'medium', used) ?? '';
  $('prompt').value = generatedText;
  $('prompt').dir = language === 'ar' ? 'rtl' : 'ltr';
}
$('sample').addEventListener('click', setSample);
$('language').addEventListener('change', () => {
  $('prompt').dir = $('language').value === 'ar' ? 'rtl' : 'ltr';
  if (!$('prompt').value || $('prompt').value === generatedText) setSample();
});
$('timed').addEventListener('change', () => {
  $('seconds').disabled = !$('timed').checked;
  show('seconds-label', $('timed').checked);
});
$('pin').addEventListener('input', () => { $('pin').value = digits($('pin').value).slice(0, 6); });
$('typed').addEventListener('input', event => {
  if (event.isComposing || state?.state !== 'play') return;
  renderTyping();
  if (clean($('typed').value) === state.round.passage) submit();
});
for (const event of ['paste', 'drop']) $('typed').addEventListener(event, e => e.preventDefault());
$('typing').addEventListener('submit', event => { event.preventDefault(); submit(); });
$('settings').addEventListener('submit', event => {
  event.preventDefault();
  if (clean($('prompt').value).length < 5) {
    $('prompt-editor').open = true;
    $('prompt').focus();
    notice('أدخل نصًا من خمسة أحرف على الأقل.');
    return;
  }
  $('prompt-editor').open = false;
  command('start', {
    passage: $('prompt').value, language: $('language').value,
    seconds: $('timed').checked ? Number($('seconds').value) : null
  }, $('start'));
});
$('lock').addEventListener('click', () => command('lock', {}, $('lock')));
$('close').addEventListener('click', () => {
  if (confirm('إنهاء الجولة الآن وعرض ترتيب المتسابقين؟')) command('close', {}, $('close'));
});
$('end').addEventListener('click', () => {
  if (confirm('إنهاء المسابقة وإغلاق الانضمام؟')) command('end', {}, $('end'));
});
$('copy').addEventListener('click', async () => {
  const input = $('share-url');
  try {
    if (navigator.clipboard) await navigator.clipboard.writeText(input.value);
    else {
      input.select();
      if (!document.execCommand('copy')) throw new Error('Clipboard unavailable');
    }
    label('copy', 'تم نسخ الرابط');
    setTimeout(() => label('copy', 'نسخ رابط الانضمام'), 2000);
  } catch {
    input.select();
    notice('انسخ الرابط المحدد من الحقل.');
  }
});
$('fullscreen').addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch { notice('ملء الشاشة غير متاح في هذا المتصفح.'); }
});
document.addEventListener('fullscreenchange', () => label('fullscreen', document.fullscreenElement ? 'خروج من ملء الشاشة' : 'ملء الشاشة'));
$('home').addEventListener('click', () => { forgetSession(); history.replaceState(null, '', '/'); });
document.querySelector('.brand').addEventListener('click', event => {
  if (session) {
    event.preventDefault();
    if (confirm('العودة للرئيسية؟ ستبقى الغرفة محفوظة في هذا التبويب حتى تغلقها أو تبدأ مسابقة أخرى.')) {
      location.href = '/?home=1';
    }
  }
});

$('round-limit').addEventListener('input', () => {
  const valid = Number($('round-limit').value) >= 3;
  $('drop-lowest').disabled = !valid;
  show('drop-option', valid);
});

onForm('create', async data => {
  const result = await api('create', {
    title: data.get('title'),
    roundLimit: Number(data.get('roundLimit')),
    difficulty: data.get('difficulty'),
    maxPoints: Number(data.get('maxPoints')),
    dropLowest: data.has('dropLowest')
  }, undefined, '');
  history.replaceState(null, '', '/');
  storeSession(result.pin, result.key);
});
onForm('join', async data => {
  const pin = digits(data.get('pin'));
  if (pin.length !== 6) { notice('أدخل رمزًا من 6 أرقام.'); return; }
  const result = await api('join', { name: data.get('name') }, pin, '');
  history.replaceState(null, '', '/?pin=' + pin);
  storeSession(pin, result.key);
});

if (/^\d{6}$/.test(initialPin ?? '')) $('pin').value = initialPin;
const home = new URL(location.href).searchParams.has('home');
if (session && !home && (!initialPin || session.pin === initialPin)) openRoom();
