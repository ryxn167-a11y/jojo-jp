/* JoJo JP Agent v3 — Core Engine (Vocab Model, Sentence Mining Validator, SRS, Streak/Daily, MediaRecorder) */
(function (global) {
  'use strict';

  const V3_STATE_DEFAULTS = {
    wordStatus: {},
    minedPacks: [],
    srsCards: {},
    favorites: [],
    streak: { count: 0, best: 0, lastActiveDate: '' },
    dailyTraining: { date: '', srsSec: 0, shadowSec: 0, listenSec: 0, quick3Done: false, quick3Ids: [] },
    prefs: { register: 'polite', showPitch: true },
    drillRecords: { yenBestScore: 0, dictationBestScore: 0 }
  };

  const VALID_WORD_STATUSES = ['unknown', 'learning', 'known'];

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isPlainObject(v) {
    return !!v && typeof v === 'object' && !Array.isArray(v);
  }

  function numOr(v, fallback, min = 0, max = Infinity) {
    return (typeof v === 'number' && Number.isFinite(v)) ? Math.min(max, Math.max(min, v)) : fallback;
  }

  function getLocalDateStr(dateObj) {
    const d = dateObj || new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function getPrevDateStr(dateStr) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() - 1);
    return getLocalDateStr(dt);
  }

  function sanitizeWord(w) {
    if (!isPlainObject(w)) return null;
    const japanese = typeof w.japanese === 'string' ? w.japanese.trim() : '';
    const kana = typeof w.kana === 'string' ? w.kana.trim() : '';
    const romaji = typeof w.romaji === 'string' ? w.romaji.trim() : '';
    const cantonese = typeof w.cantonese === 'string' ? w.cantonese.trim() : '';
    if (!japanese || !kana || !romaji || !cantonese) return null;
    return { japanese, kana, romaji, cantonese };
  }

  function sanitizeMinedPacks(rawPacks) {
    if (!Array.isArray(rawPacks)) return [];
    const out = [];
    for (const p of rawPacks) {
      if (!isPlainObject(p)) continue;
      const packName = typeof p.packName === 'string' ? p.packName.trim() : '';
      const source = typeof p.source === 'string' ? p.source.trim() : '';
      if (!packName || !Array.isArray(p.lines)) continue;
      const id = (typeof p.id === 'string' && p.id.trim()) ? p.id.trim() : `pack_${Date.now()}_${out.length}`;
      const importedAt = typeof p.importedAt === 'string' ? p.importedAt : new Date().toISOString();
      const lines = [];
      p.lines.forEach((ln, idx) => {
        if (!isPlainObject(ln)) return;
        const japanese = typeof ln.japanese === 'string' ? ln.japanese.trim() : '';
        const kana = typeof ln.kana === 'string' ? ln.kana.trim() : '';
        const romaji = typeof ln.romaji === 'string' ? ln.romaji.trim() : '';
        const cantonese = typeof ln.cantonese === 'string' ? ln.cantonese.trim() : '';
        if (!japanese || !kana || !romaji || !cantonese || !Array.isArray(ln.words)) return;
        const words = ln.words.map(sanitizeWord).filter(Boolean);
        if (words.length === 0) return;
        const lid = (typeof ln.id === 'string' && ln.id.trim()) ? ln.id.trim() : `${id}_l${idx}`;
        lines.push({
          id: lid,
          japanese,
          kana,
          romaji,
          cantonese,
          words,
          note: typeof ln.note === 'string' ? ln.note.trim() : '',
          queued: ln.queued !== false
        });
      });
      if (lines.length > 0) {
        out.push({ id, packName, source: source || '手動匯入', importedAt, lines });
      }
    }
    return out;
  }

  function sanitizeWordStatus(raw) {
    if (!isPlainObject(raw)) return {};
    const out = {};
    for (const [k, v] of Object.entries(raw)) {
      if (typeof k === 'string' && k.trim() && VALID_WORD_STATUSES.includes(v)) {
        out[k.trim()] = v;
      }
    }
    return out;
  }

  function sanitizeSrsCards(raw) {
    if (!isPlainObject(raw)) return {};
    const out = {};
    for (const [id, c] of Object.entries(raw)) {
      if (!isPlainObject(c)) continue;
      out[id] = {
        intervalDays: numOr(c.intervalDays, 0, 0, 3650),
        ease: numOr(c.ease, 2.5, 1.3, 3.5),
        reps: numOr(c.reps, 0, 0, 10000),
        lapses: numOr(c.lapses, 0, 0, 10000),
        dueAt: numOr(c.dueAt, 0, 0, Number.MAX_SAFE_INTEGER),
        lastReviewedAt: numOr(c.lastReviewedAt, 0, 0, Number.MAX_SAFE_INTEGER)
      };
    }
    return out;
  }

  function sanitizeFavorites(raw) {
    if (!Array.isArray(raw)) return [];
    const seen = new Set();
    const out = [];
    for (const x of raw) {
      if (typeof x === 'string' && x.trim() && !seen.has(x)) {
        seen.add(x);
        out.push(x);
      }
    }
    return out;
  }

  function mergeV3State(baseNormalized, raw) {
    const r = isPlainObject(raw) ? raw : {};
    const rawPrefs = isPlainObject(r.prefs) ? r.prefs : {};
    const rawDrills = isPlainObject(r.drillRecords) ? r.drillRecords : {};
    const rawStreak = isPlainObject(r.streak) ? r.streak : {};
    const rawDaily = isPlainObject(r.dailyTraining) ? r.dailyTraining : {};

    baseNormalized.wordStatus = sanitizeWordStatus(r.wordStatus);
    baseNormalized.minedPacks = sanitizeMinedPacks(r.minedPacks);
    baseNormalized.srsCards = sanitizeSrsCards(r.srsCards);
    baseNormalized.favorites = sanitizeFavorites(r.favorites);
    baseNormalized.streak = {
      count: numOr(rawStreak.count, 0, 0, 100000),
      best: numOr(rawStreak.best, 0, 0, 100000),
      lastActiveDate: typeof rawStreak.lastActiveDate === 'string' ? rawStreak.lastActiveDate : ''
    };
    baseNormalized.dailyTraining = {
      date: typeof rawDaily.date === 'string' ? rawDaily.date : '',
      srsSec: numOr(rawDaily.srsSec, 0, 0, 86400),
      shadowSec: numOr(rawDaily.shadowSec, 0, 0, 86400),
      listenSec: numOr(rawDaily.listenSec, 0, 0, 86400),
      quick3Done: !!rawDaily.quick3Done,
      quick3Ids: Array.isArray(rawDaily.quick3Ids) ? rawDaily.quick3Ids.filter(x => typeof x === 'string') : []
    };
    baseNormalized.prefs.register = rawPrefs.register === 'casual' ? 'casual' : 'polite';
    baseNormalized.prefs.showPitch = rawPrefs.showPitch !== false;
    baseNormalized.drillRecords.yenBestScore = numOr(rawDrills.yenBestScore, 0, 0, 1000000);
    baseNormalized.drillRecords.dictationBestScore = numOr(rawDrills.dictationBestScore, 0, 0, 1000000);
    return baseNormalized;
  }

  function validateV3CandidateFields(candidate) {
    if ('wordStatus' in candidate && !isPlainObject(candidate.wordStatus)) {
      throw new Error('存檔損壞：wordStatus 格式唔啱。');
    }
    if ('minedPacks' in candidate && !Array.isArray(candidate.minedPacks)) {
      throw new Error('存檔損壞：minedPacks 唔係清單。');
    }
    if ('srsCards' in candidate && !isPlainObject(candidate.srsCards)) {
      throw new Error('存檔損壞：srsCards 格式唔啱。');
    }
    if ('favorites' in candidate && !Array.isArray(candidate.favorites)) {
      throw new Error('存檔損壞：favorites 唔係清單。');
    }
    if ('streak' in candidate && !isPlainObject(candidate.streak)) {
      throw new Error('存檔損壞：streak 格式唔啱。');
    }
    if ('dailyTraining' in candidate && !isPlainObject(candidate.dailyTraining)) {
      throw new Error('存檔損壞：dailyTraining 格式唔啱。');
    }
  }

  // Runtime connector (set by index.html via JoJoV3Core.attachApp(api))
  let appApi = null;
  function attachApp(api) {
    appApi = api;
  }
  function getState() {
    if (!appApi) return null;
    return appApi.getState();
  }
  function getPhrases() {
    if (!appApi) return [];
    return appApi.getPhrases() || [];
  }
  function getV3Data() {
    return global.JOJO_V3_DATA || {};
  }
  function save(immediate) {
    if (appApi && appApi.saveState) appApi.saveState(!!immediate);
  }
  function notifyRefresh() {
    if (appApi && appApi.onV3Changed) appApi.onV3Changed();
  }

  // Enrich built-in phrases and combine with imported mined packs
  function getAllSentences(opts) {
    const includeUnqueued = !!(opts && opts.includeUnqueuedMined);
    const data = getV3Data();
    const pw = data.PHRASE_WORDS || {};
    const pp = data.PHRASE_PITCH || {};
    const pv = data.PHRASE_VARIANTS || {};
    const state = getState();

    const builtIn = getPhrases().map(p => ({
      id: p.id,
      cat: p.cat,
      jp: p.jp,
      furi: p.furi,
      romaji: p.romaji,
      zh: p.zh,
      tip: p.tip || '',
      pitch: pp[p.id] || '',
      variant: pv[p.id] || null,
      words: Array.isArray(pw[p.id]) ? pw[p.id] : [],
      isMined: false,
      queued: true
    }));

    const mined = [];
    const packs = (state && Array.isArray(state.minedPacks)) ? state.minedPacks : [];
    for (const pack of packs) {
      for (const ln of pack.lines) {
        if (!includeUnqueued && ln.queued === false) continue;
        mined.push({
          id: ln.id,
          cat: 'mined',
          jp: ln.japanese,
          furi: ln.kana,
          romaji: ln.romaji,
          zh: ln.cantonese,
          tip: ln.note || '',
          pitch: '',
          variant: null,
          words: Array.isArray(ln.words) ? ln.words : [],
          isMined: true,
          packId: pack.id,
          packName: pack.packName,
          source: pack.source,
          queued: ln.queued !== false
        });
      }
    }
    return builtIn.concat(mined);
  }

  function findSentenceById(id) {
    return getAllSentences({ includeUnqueuedMined: true }).find(s => s.id === id) || null;
  }

  function getSentenceDisplay(sentence) {
    if (!sentence) return { jp: '', furi: '', romaji: '', isCasual: false, usedFallback: false };
    const state = getState();
    const wantCasual = !!(state && state.prefs && state.prefs.register === 'casual');
    if (wantCasual) {
      if (sentence.variant && sentence.variant.casual) {
        return {
          jp: sentence.variant.casual.jp,
          furi: sentence.variant.casual.furi,
          romaji: sentence.variant.casual.romaji,
          isCasual: true,
          usedFallback: false
        };
      }
      return {
        jp: sentence.jp,
        furi: sentence.furi,
        romaji: sentence.romaji,
        isCasual: false,
        usedFallback: true
      };
    }
    return {
      jp: sentence.jp,
      furi: sentence.furi,
      romaji: sentence.romaji,
      isCasual: false,
      usedFallback: false
    };
  }

  // Vocabulary model
  function getWordKey(w) {
    if (!w) return '';
    return String(typeof w === 'string' ? w : (w.japanese || '')).trim();
  }

  function getWordStatus(key) {
    const state = getState();
    if (!state || !state.wordStatus) return 'unknown';
    const s = state.wordStatus[String(key || '').trim()];
    return VALID_WORD_STATUSES.includes(s) ? s : 'unknown';
  }

  function setWordStatus(key, status, silent) {
    const state = getState();
    const cleanKey = String(key || '').trim();
    if (!state || !cleanKey) return;
    if (!state.wordStatus) state.wordStatus = {};
    if (!VALID_WORD_STATUSES.includes(status)) return;
    if (status === 'unknown') {
      delete state.wordStatus[cleanKey];
    } else {
      state.wordStatus[cleanKey] = status;
    }
    recordDailyActivity(true);
    save(true);
    if (!silent) notifyRefresh();
  }

  function toggleWordKnown(key) {
    const cur = getWordStatus(key);
    const next = cur === 'known' ? 'unknown' : 'known';
    setWordStatus(key, next);
    if (next === 'known' && appApi && appApi.addXP) {
      appApi.addXP(3, 'chunks', 1);
    }
    return next;
  }

  function downgradeWordsToLearning(words) {
    const state = getState();
    if (!state || !Array.isArray(words) || words.length === 0) return 0;
    if (!state.wordStatus) state.wordStatus = {};
    let changed = 0;
    for (const w of words) {
      const k = getWordKey(w);
      if (!k) continue;
      if (state.wordStatus[k] !== 'learning') {
        state.wordStatus[k] = 'learning';
        changed++;
      }
    }
    if (changed > 0) {
      save(true);
      notifyRefresh();
    }
    return changed;
  }

  function markSentenceWordsKnown(sentence) {
    const state = getState();
    if (!state || !sentence || !Array.isArray(sentence.words)) return;
    if (!state.wordStatus) state.wordStatus = {};
    for (const w of sentence.words) {
      const k = getWordKey(w);
      if (k) state.wordStatus[k] = 'known';
    }
    save(true);
    notifyRefresh();
  }

  function getAllVocabulary() {
    const sentences = getAllSentences({ includeUnqueuedMined: true });
    const map = new Map();
    for (const s of sentences) {
      for (const w of (s.words || [])) {
        const key = getWordKey(w);
        if (!key) continue;
        if (!map.has(key)) {
          map.set(key, {
            key,
            japanese: w.japanese,
            kana: w.kana,
            romaji: w.romaji,
            cantonese: w.cantonese,
            status: getWordStatus(key),
            sentenceIds: [s.id],
            isFromMinedOnly: !!s.isMined
          });
        } else {
          const entry = map.get(key);
          if (!entry.sentenceIds.includes(s.id)) entry.sentenceIds.push(s.id);
          if (!s.isMined) entry.isFromMinedOnly = false;
        }
      }
    }
    return Array.from(map.values());
  }

  function getVocabSummary() {
    const all = getAllVocabulary();
    let known = 0;
    let learning = 0;
    let unknown = 0;
    for (const w of all) {
      if (w.status === 'known') known++;
      else if (w.status === 'learning') learning++;
      else unknown++;
    }
    const total = all.length;
    return {
      total,
      known,
      learning,
      unknown,
      pct: total > 0 ? Math.round((known / total) * 100) : 0
    };
  }

  function analyzeSentenceWords(sentenceOrWords) {
    const words = Array.isArray(sentenceOrWords)
      ? sentenceOrWords
      : (sentenceOrWords && Array.isArray(sentenceOrWords.words) ? sentenceOrWords.words : []);
    const seen = new Set();
    let unknownCount = 0;
    let learningCount = 0;
    let knownCount = 0;
    const unknownKeys = [];

    for (const w of words) {
      const k = getWordKey(w);
      if (!k || seen.has(k)) continue;
      seen.add(k);
      const st = getWordStatus(k);
      if (st === 'known') knownCount++;
      else if (st === 'learning') {
        learningCount++;
        unknownKeys.push(k);
      } else {
        unknownCount++;
        unknownKeys.push(k);
      }
    }
    const uniqueCount = seen.size;
    return {
      words,
      uniqueCount,
      unknownCount,
      learningCount,
      knownCount,
      unmasteredCount: unknownCount + learningCount,
      unmasteredKeys: unknownKeys,
      allKnown: uniqueCount > 0 && unknownCount === 0 && learningCount === 0
    };
  }

  // Strict Mining Pack Validator (Fixed Schema)
  function validateMiningPackJson(rawText) {
    const errors = [];
    const trimmed = String(rawText || '').trim();
    if (!trimmed) {
      return { ok: false, errors: ['請先貼上 JSON 文字或者上載 .json 檔案。'] };
    }
    let parsed;
    try {
      parsed = JSON.parse(trimmed);
    } catch (e) {
      return { ok: false, errors: [`JSON 語法錯誤：${e.message || '括號、引號或者逗號可能唔完整'}`] };
    }
    if (!isPlainObject(parsed)) {
      return { ok: false, errors: ['最外層必須係一個 JSON 物件 { ... }。'] };
    }
    if (typeof parsed.packName !== 'string' || !parsed.packName.trim()) {
      errors.push('缺少必填欄位 "packName"（挖句包名稱，唔可以係空字串）。');
    }
    if (typeof parsed.source !== 'string' || !parsed.source.trim()) {
      errors.push('缺少必填欄位 "source"（YouTube 頻道名或者影片標題，唔可以係空字串）。');
    }
    if (!Array.isArray(parsed.lines) || parsed.lines.length === 0) {
      errors.push('欄位 "lines" 必須係非空陣列 [ ... ]，最少要有 1 句。');
      return { ok: false, errors };
    }

    const cleanLines = [];
    const lineReqFields = ['japanese', 'kana', 'romaji', 'cantonese'];
    const wordReqFields = ['japanese', 'kana', 'romaji', 'cantonese'];

    parsed.lines.forEach((ln, li) => {
      const label = `第 ${li + 1} 句 (lines[${li}])`;
      if (!isPlainObject(ln)) {
        errors.push(`${label}：必須係一個物件 { ... }。`);
        return;
      }
      for (const f of lineReqFields) {
        if (typeof ln[f] !== 'string' || !ln[f].trim()) {
          errors.push(`${label}：缺少必填欄位 "${f}" 或者內容係空。`);
        }
      }
      if ('note' in ln && ln.note !== undefined && ln.note !== null && typeof ln.note !== 'string') {
        errors.push(`${label}：可選欄位 "note" 必須係文字（字串）。`);
      }
      if (!Array.isArray(ln.words) || ln.words.length === 0) {
        errors.push(`${label}：缺少必填欄位 "words"，或者陣列係空（最少要有 1 個詞拆解）。`);
        return;
      }
      const cleanWords = [];
      ln.words.forEach((w, wi) => {
        const wLabel = `${label} 第 ${wi + 1} 個詞 (words[${wi}])`;
        if (!isPlainObject(w)) {
          errors.push(`${wLabel}：必須係物件 { japanese, kana, romaji, cantonese }。`);
          return;
        }
        for (const wf of wordReqFields) {
          if (typeof w[wf] !== 'string' || !w[wf].trim()) {
            errors.push(`${wLabel}：缺少必填欄位 "${wf}" 或者內容係空。`);
          }
        }
        if (wordReqFields.every(wf => typeof w[wf] === 'string' && w[wf].trim())) {
          cleanWords.push({
            japanese: w.japanese.trim(),
            kana: w.kana.trim(),
            romaji: w.romaji.trim(),
            cantonese: w.cantonese.trim()
          });
        }
      });

      if (lineReqFields.every(f => typeof ln[f] === 'string' && ln[f].trim()) && cleanWords.length === ln.words.length) {
        cleanLines.push({
          japanese: ln.japanese.trim(),
          kana: ln.kana.trim(),
          romaji: ln.romaji.trim(),
          cantonese: ln.cantonese.trim(),
          words: cleanWords,
          note: typeof ln.note === 'string' ? ln.note.trim() : ''
        });
      }
    });

    if (errors.length > 0) {
      return { ok: false, errors };
    }

    return {
      ok: true,
      pack: {
        packName: parsed.packName.trim(),
        source: parsed.source.trim(),
        lines: cleanLines
      }
    };
  }

  function commitMiningPack(validatedPack, queuedIndexSet) {
    const state = getState();
    if (!state || !validatedPack) return null;
    if (!Array.isArray(state.minedPacks)) state.minedPacks = [];
    const uid = `mp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const packObj = {
      id: uid,
      packName: validatedPack.packName,
      source: validatedPack.source,
      importedAt: new Date().toISOString(),
      lines: validatedPack.lines.map((ln, idx) => ({
        id: `${uid}_l${idx}`,
        japanese: ln.japanese,
        kana: ln.kana,
        romaji: ln.romaji,
        cantonese: ln.cantonese,
        words: ln.words,
        note: ln.note || '',
        queued: queuedIndexSet ? queuedIndexSet.has(idx) : true
      }))
    };
    state.minedPacks.push(packObj);
    recordDailyActivity(true);
    save(true);
    notifyRefresh();
    return packObj;
  }

  function toggleMinedLineQueued(packId, lineId) {
    const state = getState();
    if (!state || !Array.isArray(state.minedPacks)) return false;
    const pack = state.minedPacks.find(p => p.id === packId);
    if (!pack) return false;
    const line = pack.lines.find(l => l.id === lineId);
    if (!line) return false;
    line.queued = !line.queued;
    save(true);
    notifyRefresh();
    return line.queued;
  }

  // IMPORTANT: Deleting a mined pack NEVER modifies wordStatus!
  function deleteMiningPack(packId) {
    const state = getState();
    if (!state || !Array.isArray(state.minedPacks)) return false;
    const before = state.minedPacks.length;
    state.minedPacks = state.minedPacks.filter(p => p.id !== packId);
    if (state.minedPacks.length === before) return false;
    save(true);
    notifyRefresh();
    return true;
  }

  // Favorites
  function isFavorite(id) {
    const state = getState();
    return !!(state && Array.isArray(state.favorites) && state.favorites.includes(id));
  }
  function toggleFavorite(id) {
    const state = getState();
    if (!state || !id) return false;
    if (!Array.isArray(state.favorites)) state.favorites = [];
    const exists = state.favorites.includes(id);
    if (exists) state.favorites = state.favorites.filter(x => x !== id);
    else state.favorites.push(id);
    save(true);
    notifyRefresh();
    return !exists;
  }

  // Real SRS Scheduler
  const DAY_MS = 24 * 60 * 60 * 1000;

  function getSrsQueue(opts) {
    const reviewAll = !!(opts && opts.reviewAll);
    const state = getState();
    const cards = (state && state.srsCards) || {};
    const now = Date.now();
    const sentences = getAllSentences({ includeUnqueuedMined: false });

    const due = [];
    const fresh = [];
    const upcoming = [];

    for (const s of sentences) {
      const analysis = analyzeSentenceWords(s);
      if (!reviewAll && analysis.allKnown) continue;
      const card = cards[s.id] || null;
      const item = { sentence: s, analysis, card };
      if (card && card.dueAt <= now) {
        due.push(item);
      } else if (!card) {
        fresh.push(item);
      } else if (reviewAll) {
        upcoming.push(item);
      }
    }

    due.sort((a, b) => (a.card.dueAt - b.card.dueAt));
    // i+1 priority: sentences with learning words or fewer unknown words first
    fresh.sort((a, b) => {
      const aScore = a.analysis.unknownCount === 0 ? 0.5 : a.analysis.unknownCount;
      const bScore = b.analysis.unknownCount === 0 ? 0.5 : b.analysis.unknownCount;
      return aScore - bScore;
    });
    upcoming.sort((a, b) => (a.card.dueAt - b.card.dueAt));

    return {
      due,
      fresh,
      upcoming,
      queue: due.concat(fresh, upcoming)
    };
  }

  function getDueSrsCount() {
    const q = getSrsQueue({ reviewAll: false });
    return q.due.length + q.fresh.length;
  }

  function formatIntervalLabel(days) {
    if (days <= 0) return '10 分鐘後';
    if (days < 1) return `${Math.max(1, Math.round(days * 24))} 小時後`;
    if (days === 1) return '1 日後';
    if (days < 30) return `${Math.round(days)} 日後`;
    return `${(days / 30).toFixed(1)} 個月後`;
  }

  function previewNextInterval(card, rating) {
    const prevInt = card ? (card.intervalDays || 0) : 0;
    const prevEase = card ? (card.ease || 2.5) : 2.5;
    if (rating === 'again') return 0;
    if (rating === 'hard') return prevInt <= 0 ? 0.5 : Math.max(1, Math.round(prevInt * 1.2 * 10) / 10);
    if (rating === 'good') return prevInt <= 0 ? 1 : Math.max(1, Math.round(prevInt * prevEase));
    if (rating === 'easy') return prevInt <= 0 ? 4 : Math.max(3, Math.round(prevInt * prevEase * 1.3));
    return 1;
  }

  function rateSrsCard(sentenceId, rating) {
    const state = getState();
    const sentence = findSentenceById(sentenceId);
    if (!state || !sentence) return null;
    if (!state.srsCards) state.srsCards = {};
    const now = Date.now();
    const prev = state.srsCards[sentenceId] || { intervalDays: 0, ease: 2.5, reps: 0, lapses: 0, dueAt: 0, lastReviewedAt: 0 };

    let nextInt = previewNextInterval(prev, rating);
    let ease = prev.ease;
    let reps = prev.reps;
    let lapses = prev.lapses;

    if (rating === 'again') {
      ease = Math.max(1.3, +(ease - 0.2).toFixed(2));
      reps = 0;
      lapses += 1;
      downgradeWordsToLearning(sentence.words);
    } else if (rating === 'hard') {
      ease = Math.max(1.3, +(ease - 0.12).toFixed(2));
      reps += 1;
      if (state.wordStatus) {
        for (const w of sentence.words) {
          const k = getWordKey(w);
          if (k && !state.wordStatus[k]) state.wordStatus[k] = 'learning';
        }
      }
    } else if (rating === 'good') {
      reps += 1;
      if (state.wordStatus) {
        for (const w of sentence.words) {
          const k = getWordKey(w);
          if (k && !state.wordStatus[k]) state.wordStatus[k] = 'learning';
        }
      }
      if (appApi && appApi.addXP) appApi.addXP(12, 'chunks', 3);
    } else if (rating === 'easy') {
      ease = Math.min(3.5, +(ease + 0.15).toFixed(2));
      reps += 1;
      if (state.wordStatus) {
        for (const w of sentence.words) {
          const k = getWordKey(w);
          if (k) state.wordStatus[k] = 'known';
        }
      }
      if (appApi && appApi.addXP) appApi.addXP(18, 'chunks', 4);
    }

    const dueAt = rating === 'again' ? now + 10 * 60 * 1000 : now + Math.round(nextInt * DAY_MS);
    const updated = {
      intervalDays: nextInt,
      ease,
      reps,
      lapses,
      dueAt,
      lastReviewedAt: now
    };
    state.srsCards[sentenceId] = updated;
    recordDailyActivity(true);
    save(true);
    notifyRefresh();
    return updated;
  }

  // Streak & Daily Training
  function ensureTodayTraining() {
    const state = getState();
    if (!state) return null;
    const today = getLocalDateStr();
    if (!state.dailyTraining || state.dailyTraining.date !== today) {
      state.dailyTraining = {
        date: today,
        srsSec: 0,
        shadowSec: 0,
        listenSec: 0,
        quick3Done: false,
        quick3Ids: []
      };
    }
    return state.dailyTraining;
  }

  function recordDailyActivity(skipSave) {
    const state = getState();
    if (!state) return;
    if (!state.streak) state.streak = { count: 0, best: 0, lastActiveDate: '' };
    const today = getLocalDateStr();
    if (state.streak.lastActiveDate === today) return;
    const yesterday = getPrevDateStr(today);
    if (state.streak.lastActiveDate === yesterday) {
      state.streak.count = (state.streak.count || 0) + 1;
    } else {
      state.streak.count = 1;
    }
    state.streak.lastActiveDate = today;
    state.streak.best = Math.max(state.streak.best || 0, state.streak.count);
    if (!skipSave) save(true);
  }

  function getDisplayStreakCount() {
    const state = getState();
    if (!state || !state.streak) return 0;
    const today = getLocalDateStr();
    const yesterday = getPrevDateStr(today);
    if (state.streak.lastActiveDate === today || state.streak.lastActiveDate === yesterday) {
      return state.streak.count || 0;
    }
    return 0;
  }

  function addDailyTrainingSeconds(segmentKey, sec) {
    const dt = ensureTodayTraining();
    if (!dt) return;
    if (!['srsSec', 'shadowSec', 'listenSec'].includes(segmentKey)) return;
    dt[segmentKey] = Math.min(3600, (dt[segmentKey] || 0) + sec);
    recordDailyActivity(true);
    save(false);
  }

  function getQuick3Sentences() {
    const dt = ensureTodayTraining();
    if (dt && Array.isArray(dt.quick3Ids) && dt.quick3Ids.length === 5) {
      const existing = dt.quick3Ids.map(findSentenceById).filter(Boolean);
      if (existing.length === 5) return existing;
    }
    const q = getSrsQueue({ reviewAll: false }).queue;
    let pool = q.map(x => x.sentence);
    if (pool.length < 5) {
      const all = getAllSentences({ includeUnqueuedMined: false });
      for (const s of all) {
        if (!pool.some(p => p.id === s.id)) pool.push(s);
        if (pool.length >= 5) break;
      }
    }
    const picked = pool.slice(0, 5);
    if (dt) {
      dt.quick3Ids = picked.map(s => s.id);
      save(false);
    }
    return picked;
  }

  // Safe local MediaRecorder wrapper (audio never leaves device)
  function createLocalRecorder() {
    let mediaRecorder = null;
    let stream = null;
    let chunks = [];
    let audioUrl = null;

    function revoke() {
      if (audioUrl) {
        try { URL.revokeObjectURL(audioUrl); } catch (e) {}
        audioUrl = null;
      }
    }

    function stopStream() {
      if (stream) {
        try { stream.getTracks().forEach(t => t.stop()); } catch (e) {}
        stream = null;
      }
    }

    async function start() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
        return { ok: false, error: '呢部瀏覽器唔支援錄音（MediaRecorder），請用最新版 Chrome / Safari / Edge，並確認係 HTTPS 或 localhost。' };
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (err) {
        const name = err && err.name ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          return { ok: false, error: '未獲得咪高峰權限。請喺瀏覽器網址列允許咪高峰，再試一次。' };
        }
        if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          return { ok: false, error: '搵唔到咪高峰裝置。請駁好咪高峰後再試。' };
        }
        return { ok: false, error: `無法啟動咪高峰：${(err && err.message) || name || '未知錯誤'}` };
      }

      try {
        chunks = [];
        revoke();
        const opts = {};
        if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported('audio/webm')) {
          opts.mimeType = 'audio/webm';
        }
        mediaRecorder = new MediaRecorder(stream, opts);
        mediaRecorder.ondataavailable = e => {
          if (e.data && e.data.size > 0) chunks.push(e.data);
        };
        mediaRecorder.start();
        return { ok: true };
      } catch (err) {
        stopStream();
        return { ok: false, error: `無法建立錄音器：${(err && err.message) || '未知錯誤'}` };
      }
    }

    function stop() {
      return new Promise(resolve => {
        if (!mediaRecorder || mediaRecorder.state === 'inactive') {
          stopStream();
          resolve({ ok: false, error: '目前冇錄緊音。' });
          return;
        }
        mediaRecorder.onstop = () => {
          stopStream();
          const mime = (mediaRecorder && mediaRecorder.mimeType) || 'audio/webm';
          const blob = new Blob(chunks, { type: mime });
          revoke();
          audioUrl = URL.createObjectURL(blob);
          resolve({ ok: true, url: audioUrl, size: blob.size });
        };
        try {
          mediaRecorder.stop();
        } catch (err) {
          stopStream();
          resolve({ ok: false, error: `停止錄音失敗：${(err && err.message) || '未知錯誤'}` });
        }
      });
    }

    function isRecording() {
      return !!(mediaRecorder && mediaRecorder.state === 'recording');
    }

    return {
      start,
      stop,
      isRecording,
      getUrl() { return audioUrl; },
      clear() { revoke(); stopStream(); chunks = []; }
    };
  }

  global.JoJoV3Core = {
    V3_STATE_DEFAULTS,
    escapeHtml,
    mergeV3State,
    validateV3CandidateFields,
    attachApp,
    getAllSentences,
    findSentenceById,
    getSentenceDisplay,
    getWordKey,
    getWordStatus,
    setWordStatus,
    toggleWordKnown,
    downgradeWordsToLearning,
    markSentenceWordsKnown,
    getAllVocabulary,
    getVocabSummary,
    analyzeSentenceWords,
    validateMiningPackJson,
    commitMiningPack,
    toggleMinedLineQueued,
    deleteMiningPack,
    isFavorite,
    toggleFavorite,
    getSrsQueue,
    getDueSrsCount,
    previewNextInterval,
    formatIntervalLabel,
    rateSrsCard,
    getLocalDateStr,
    ensureTodayTraining,
    recordDailyActivity,
    getDisplayStreakCount,
    addDailyTrainingSeconds,
    getQuick3Sentences,
    createLocalRecorder
  };
})(window);
