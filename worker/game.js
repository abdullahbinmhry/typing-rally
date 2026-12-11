const lifetime = 12 * 60 * 60 * 1000;
const maxPlayers = 50;
const maxRounds = 40;
const difficulties = ['easy', 'medium', 'hard'];
const enc = new TextEncoder();
const normalize = value => value.normalize('NFC').replace(/\s+/gu, ' ').trim();
const token = () => crypto.randomUUID().replaceAll('-', '');
const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
const clean = (value, limit) => typeof value === 'string' ? normalize(value).slice(0, limit) : '';
const phase = (room, now) => {
  if (room.phase !== 'play') return room.phase;
  const round = room.rounds.at(-1);
  if (round.until && now >= round.until) return 'results';
  if (now < round.start) return 'countdown';
  return 'play';
};

// Keep score arithmetic in thousandths of a point, the same precision as the round clock.
const pointScale = 1000;
const points = units => units / pointScale;

function rankResults(results, room) {
  const sorted = results.slice().sort((a, b) => a.ms - b.ms);
  let rank = 1;
  return sorted.map((result, index) => {
    if (index > 0 && result.ms !== sorted[index - 1].ms) rank = index + 1;
    const speedPoints = room.maxPoints === undefined ? 1000 - (rank - 1) * 15 : Math.max(1, room.maxPoints - rank + 1);
    const units = room.scoring === 'time' ?
      Math.max(0, room.maxPoints * pointScale - (result.ms - sorted[0].ms)) : speedPoints * pointScale;
    return { ...result, rank, units };
  });
}

function competitionFinished(room, state) {
  return state === 'ended' || (state === 'results' && room.rounds.length >= (room.roundLimit ?? maxRounds));
}

function scoreTotals(room) {
  const totals = new Map(room.players.map(({ id, name }) => [id, {
    id, name, units: 0, completed: 0, time: 0, lowest: null
  }]));
  for (const round of room.rounds) {
    for (const result of rankResults(round.results, room)) {
      const player = totals.get(result.id);
      player.units += result.units;
      player.completed++;
      player.time += result.ms;
      if (!player.lowest || result.units < player.lowest.units ||
          (result.units === player.lowest.units && result.ms > player.lowest.ms)) {
        player.lowest = result;
      }
    }
  }
  return totals;
}

function standings(totals, rounds, dropLowest) {
  return Array.from(totals.values(), ({ id, name, units, completed, time, lowest }) => {
    // An unfinished or missed round already counts as zero.
    const discarded = dropLowest && completed === rounds ? lowest : null;
    return {
      id, name, units: units - (discarded?.units ?? 0),
      completed: completed - Number(!!discarded), time: time - (discarded?.ms ?? 0)
    };
  })
    .sort((a, b) => b.units - a.units || b.completed - a.completed || a.time - b.time)
    .map(({ id, name, units, completed }, index) => ({
      id, name, points: points(units), rank: completed ? index + 1 : null
    }));
}

function snapshot(room, key, now) {
  const host = key === room.host;
  const display = !!room.screenKey && key === room.screenKey;
  const player = room.players.find(p => p.key === key);
  if (!host && !display && !player) fail(403, 'انضم إلى المسابقة أولًا.');
  const state = phase(room, now);
  const round = room.rounds.at(-1);
  const finished = rankResults(round?.results ?? [], room);
  const roster = room.players.filter(p => !p.removed);
  const isFinal = competitionFinished(room, state);
  const showScores = state === 'results' || state === 'ended';
  const totals = showScores ? scoreTotals(room) : null;
  const dropLowest = !!room.dropLowest && room.rounds.length >= 3;
  const roundResults = new Map(finished.map(result => [result.id, result]));
  const cumulative = showScores ? standings(totals, room.rounds.length, false) : [];
  const entrants = new Set(round?.entrants ?? []);
  const results = cumulative.filter(result => result.rank !== null || entrants.has(result.id))
    .map(({ id, name, rank, points: totalPoints }) => {
      const latest = roundResults.get(id);
      return {
        id, name, cumulativeRank: rank, rank: latest?.rank ?? null,
        ms: latest?.ms ?? null, points: points(latest?.units ?? 0), totalPoints,
        enteredRound: entrants.has(id)
      };
    });
  return {
    title: room.title, pin: room.pin, host, display, screenKey: host ? room.screenKey : undefined, myId: player?.id, removed: !!player?.removed,
    now, state, locked: room.locked || isFinal, roster: host ? roster.map(({ id, name }) => ({ id, name })) : [],
    count: roster.length, completed: finished.length,
    received: finished.find(result => result.id === player?.id)?.ms ?? null,
    roundNumber: room.rounds.length, roundLimit: room.roundLimit ?? maxRounds,
    difficulty: room.difficulty ?? 'medium',
    usedPassages: host ? room.rounds.map(({ passage }) => passage) : [],
    round: round ? {
      start: round.start, until: round.until, total: round.entrants.length,
      language: round.language, eligible: host || display || round.entrants.includes(player?.id),
      passage: state === 'countdown' || (player && !round.entrants.includes(player.id)) ? '' : round.passage
    } : null,
    dropLowest, standings: isFinal ? (dropLowest ? standings(totals, room.rounds.length, true) : cumulative) : null,
    results
  };
}

export async function game(request, db, path, pin, receivedAt) {
  try {
    if (request.method === 'GET' && path === 'state') {
      const row = await db.read(pin, receivedAt);
      if (!row) fail(404, 'لم نجد هذه المسابقة أو انتهت صلاحيتها.');
      const state = snapshot(JSON.parse(row.data), bearer(request), Date.now());
      return Response.json(state);
    }
    if (request.method !== 'POST') fail(405, 'الطلب غير مدعوم.');
    const raw = await request.text();
    if (enc.encode(raw).length > 16000) fail(413, 'الطلب أكبر من الحد المسموح.');
    let body;
    try { body = JSON.parse(raw); } catch { fail(400, 'الطلب غير صالح.'); }
    if (!body || typeof body !== 'object') fail(400, 'الطلب غير صالح.');

    if (path === 'create') {
      const host = token();
      const title = clean(body.title, 60) || 'سباق الحروف';
      const roundLimit = body.roundLimit ?? maxRounds;
      const difficulty = body.difficulty ?? 'medium';
      const maxPoints = body.maxPoints ?? 100;
      if (!Number.isInteger(maxPoints) || maxPoints < 5 || maxPoints > 100) {
        fail(400, 'اختر نقاط المركز الأول بين 5 و100.');
      }
      if (!Number.isInteger(roundLimit) || roundLimit < 1 || roundLimit > maxRounds) {
        fail(400, 'اختر عدد جولات بين 1 و40.');
      }
      if (!difficulties.includes(difficulty)) fail(400, 'اختر مستوى صعوبة صالحًا.');
      await db.prune(receivedAt);
      for (let attempt = 0; attempt < 12; attempt++) {
        const values = crypto.getRandomValues(new Uint32Array(1));
        const code = String(100000 + values[0] % 900000);
        const room = { pin: code, title, host, roundLimit, difficulty, maxPoints, scoring: 'time', dropLowest: body.dropLowest !== false && roundLimit >= 3, screenKey: token(), locked: false, phase: 'lobby', players: [], rounds: [] };
        if (await db.insert(code, receivedAt + lifetime, JSON.stringify(room))) {
          return Response.json({ pin: code, key: host });
        }
      }
      fail(503, 'تعذر إنشاء المسابقة. حاول مرة أخرى.');
    }

    const key = bearer(request);
    // Compare-and-swap keeps the room consistent across devices and Worker instances.
    for (let attempt = 0; attempt < 65; attempt++) {
      const row = await db.read(pin, receivedAt);
      if (!row) fail(404, 'لم نجد هذه المسابقة أو انتهت صلاحيتها.');
      const room = JSON.parse(row.data);
      const result = mutate(room, path, body, key, receivedAt);
      if (result.unchanged || await db.save(pin, row.revision, JSON.stringify(room))) {
        return Response.json(result.payload);
      }
      if (attempt > 2) await new Promise(resolve => setTimeout(resolve, 12 + Math.random() * 65));
    }
    fail(503, 'الاتصال مزدحم. حاول مرة أخرى.');
  } catch (error) {
    if (!error.status) console.error(error);
    return Response.json({ error: error.status ? error.message : 'حدث خطأ في الخادم. حاول مرة أخرى.' },
      { status: error.status || 500 });
  }
}

function bearer(request) {
  return request.headers.get('authorization')?.match(/^Bearer ([a-f0-9]{32})$/)?.[1] ?? '';
}

function mutate(room, path, body, key, now) {
  const state = phase(room, now);
  const round = room.rounds.at(-1);
  const active = room.players.filter(p => !p.removed);

  if (path === 'join') {
    if (competitionFinished(room, state) || room.locked) fail(409, 'الانضمام مغلق حاليًا.');
    if (active.length >= maxPlayers) fail(409, 'اكتملت المسابقة بـ 50 متسابقًا.');
    const name = clean(body.name, 30);
    if (name.length < 2) fail(400, 'اكتب اسمًا من حرفين على الأقل.');
    if (active.some(p => p.name.toLowerCase() === name.toLowerCase())) fail(409, 'هذا الاسم مستخدم. اختر اسمًا آخر.');
    const player = { id: token(), name, key: token() };
    room.players.push(player);
    return { payload: { key: player.key } };
  }
  if (path === 'submit') {
    const player = active.find(p => p.key === key);
    if (!player) fail(403, 'انضم إلى المسابقة أولًا.');
    if (!round || body.round !== room.rounds.length || !round.entrants.includes(player.id)) {
      fail(409, 'هذه الجولة غير متاحة لك.');
    }
    const existing = round.results.find(result => result.id === player.id);
    if (existing) return { unchanged: true, payload: { ms: existing.ms } };
    if (state !== 'play') fail(409, 'انتهى وقت الجولة أو لم تبدأ بعد.');
    if (typeof body.text !== 'string' || normalize(body.text) !== round.passage) {
      fail(422, 'راجع النص وعلامات الترقيم ثم حاول مجددًا.');
    }
    const ms = now - round.start;
    round.results.push({ id: player.id, ms });
    if (round.entrants.every(id => !active.some(p => p.id === id) || round.results.some(result => result.id === id))) {
      room.phase = 'results';
    }
    return { payload: { ms } };
  }

  if (key !== room.host) fail(403, 'هذا الإجراء متاح للمشرف فقط.');
  if (state === 'ended') fail(409, 'انتهت المسابقة.');
  if (path === 'start') {
    if (!['lobby', 'results'].includes(state)) fail(409, 'هناك جولة جارية بالفعل.');
    if (!active.length) fail(409, 'انتظر انضمام متسابق واحد على الأقل.');
    if (room.rounds.length >= (room.roundLimit ?? maxRounds)) {
      fail(409, 'وصلت المسابقة إلى عدد الجولات المحدد.');
    }
    const passage = clean(body.passage, 1400);
    if (passage.length < 5) fail(400, 'أدخل نصًا من خمسة أحرف على الأقل.');
    if (room.roundLimit && room.rounds.some(round => round.passage === passage)) {
      fail(409, 'استُخدم هذا النص في جولة سابقة. اختر نصًا آخر.');
    }
    if (!['ar', 'en'].includes(body.language)) fail(400, 'اختر لغة الجولة.');
    const seconds = body.seconds;
    if (seconds !== null && (!Number.isInteger(seconds) || seconds < 5 || seconds > 1800)) {
      fail(400, 'أدخل مدة من 5 إلى 1800 ثانية.');
    }
    const start = Date.now() + 4000;
    room.rounds.push({
      passage, language: body.language, start, until: seconds ? start + seconds * 1000 : null,
      entrants: active.map(p => p.id), results: []
    });
    room.phase = 'play';
  } else if (path === 'close') {
    if (!['play', 'countdown'].includes(state)) fail(409, 'لا توجد جولة جارية.');
    room.phase = 'results';
  } else if (path === 'lock') {
    room.locked = !room.locked;
  } else if (path === 'remove') {
    const player = active.find(p => p.id === body.id);
    if (!player) fail(404, 'المتسابق غير موجود.');
    player.removed = true;
    if (['play', 'countdown'].includes(state) &&
      round.entrants.every(id => id === player.id || !active.some(p => p.id === id) ||
        round.results.some(result => result.id === id))) room.phase = 'results';
  } else if (path === 'end') {
    room.locked = true;
    room.phase = 'ended';
  } else {
    fail(404, 'الإجراء غير موجود.');
  }
  return { payload: { ok: true } };
}
