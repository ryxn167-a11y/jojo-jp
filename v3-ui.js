/* JoJo JP Agent v3 — UI Controllers (Vocab Explorer, Mining Importer, Breakdown/Loop, SRS, Daily 15m/3m, Dictation, Recorder, Menu Orderer, Yen Listening, Big-Text, Pocket, Settings) */
(function (global) {
  'use strict';

  const core = global.JoJoV3Core;
  const data = global.JOJO_V3_DATA;
  const esc = core.escapeHtml;

  let app = null; // { getState, saveState, addXP, showToast, switchTab, audio, renderPhrases, renderSlotLab, refreshAllUI, openBackupModal, openResetModal }

  // Local UI state
  let vocabFilter = 'all'; // 'all' | 'unknown' | 'learning' | 'known'
  let vocabSearch = '';
  let phraseSearch = '';
  let phraseFilterUnmastered = false;
  let phraseFilterFav = false;
  let phraseFilterUnknownWords = false;
  let phraseSubTab = 'list'; // 'list' | 'menu'
  let vocabSubTab = 'explorer'; // 'explorer' | 'mining'

  // Mining preview state
  let pendingValidatedPack = null;
  let pendingCheckedSet = new Set();

  // Breakdown / Loop modal state
  let bdSentenceId = null;
  let loopCountTarget = 3; // 1 | 3 | 5 | 0 (infinite)
  let loopRate = 1.0;
  let loopRunning = false;
  let loopCurrentRound = 0;
  let loopGapTimer = null;
  let loopToken = 0;

  // Big Text state
  let bigTextCurrent = null;

  // Pocket state
  let pocketSearch = '';

  // Menu Builder state
  let menuItemId = 'ramen';
  let menuQtyId = 'q1';
  let menuModifierIds = new Set();

  // SRS state
  let srsReviewAll = false;
  let srsQueueItems = [];
  let srsCurrentIdx = 0;
  let srsRevealed = false;

  // Daily Training state
  let dailyActiveSeg = null; // 'srsSec' | 'shadowSec' | 'listenSec' | null
  let dailyTimerInt = null;
  let quick3Queue = [];
  let quick3Idx = 0;
  let quick3RemainingSec = 180;
  let quick3TimerInt = null;
  let quick3Active = false;

  // Dictation state
  let dictMode = 'meaning'; // 'meaning' | 'assemble'
  let dictCurSentence = null;
  let dictRound = 0;
  let dictScore = 0;
  let dictAnswered = false;
  let dictChoices = [];
  let dictTiles = [];
  let dictPickedIdx = [];

  // Recorder state
  let recorder = null;
  let recSentenceId = null;
  let recIsRecording = false;
  let recCompareActive = false;
  let recLastUrl = null;
  let recStatusMsg = '未錄音：揀一句，再撳「開始錄音」。錄音只存呢部裝置記憶體，唔會上傳。';
  let recStatusType = 'info';

  // Yen Listening state
  let yenTier = 'hundreds';
  let yenCur = null;
  let yenRound = 0;
  let yenScore = 0;
  let yenAnswered = false;
  let yenChoices = [];

  function init(api) {
    app = api;
    recorder = core.createLocalRecorder();
    wireHeaderAndSettings();
    wirePhraseSubtabsAndFilters();
    wireMenuBuilder();
    wireVocabAndMining();
    wireBreakdownModal();
    wireBigTextModal();
    wirePocketModal();
    wireDrillTabsV3();
    wireSrsDrill();
    wireDailyTraining();
    wireDictationDrill();
    wireRecorderDrill();
    wireYenDrill();
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      const bd = document.getElementById('breakdown-modal');
      if (bd && bd.classList.contains('open')) {
        stopLoopPlayback();
        bd.classList.remove('open');
      }
      document.getElementById('bigtext-modal')?.classList.remove('open');
      document.getElementById('pocket-modal')?.classList.remove('open');
      document.getElementById('settings-modal')?.classList.remove('open');
    });
    renderAll();
  }

  function renderAll() {
    if (!app) return;
    updateHeaderV3();
    renderHQV3();
    renderVocabExplorer();
    renderMiningPacksList();
    renderMenuBuilder();
    renderSrsSummary();
    renderDailyPanel();
    renderRecorderSentenceSelect();
    if (document.getElementById('pocket-modal')?.classList.contains('open')) {
      renderPocketList();
    }
    if (document.getElementById('breakdown-modal')?.classList.contains('open') && bdSentenceId) {
      renderBreakdownContent(bdSentenceId);
    }
    syncSettingsModal();
    applyPitchVisibility();
  }

  function safeSpeak(text, opts) {
    try {
      if (app && app.audio && app.audio.speak) {
        app.audio.speak(text, opts || {});
      }
    } catch (e) {
      console.warn('TTS call failed safely:', e);
      if (opts && typeof opts.onError === 'function') opts.onError('語音播放失敗');
    }
  }

  function scrollTargetIntoView(idOrEl) {
    const el = typeof idOrEl === 'string' ? document.getElementById(idOrEl) : idOrEl;
    if (!el || typeof el.scrollIntoView !== 'function') return;
    try {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (e) {
      el.scrollIntoView();
    }
  }

  function applyPitchVisibility() {
    const st = app.getState();
    const show = !(st.prefs && st.prefs.showPitch === false);
    document.body.classList.toggle('hide-pitch', !show);
  }

  function formatMMSS(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  // ==================== HEADER & REGISTER & SETTINGS ====================
  function updateHeaderV3() {
    const st = app.getState();
    const favBtn = document.getElementById('btn-pocket-open');
    if (favBtn) favBtn.textContent = `⭐ 口袋速查 (${(st.favorites || []).length})`;

    const isCasual = st.prefs && st.prefs.register === 'casual';
    const regBtn = document.getElementById('btn-register-toggle');
    if (regBtn) {
      regBtn.classList.toggle('casual-on', !!isCasual);
      regBtn.textContent = isCasual ? '😎 隨意 (普通形)' : '🎩 禮貌 (です・ます)';
    }
  }

  function setRegister(mode) {
    const st = app.getState();
    st.prefs.register = mode === 'casual' ? 'casual' : 'polite';
    app.audio.playSFX('dododo');
    app.saveState(true);
    updateHeaderV3();
    app.renderPhrases();
    app.renderSlotLab(false);
    renderMenuBuilder();
    if (bdSentenceId && document.getElementById('breakdown-modal')?.classList.contains('open')) {
      renderBreakdownContent(bdSentenceId);
    }
    if (srsQueueItems[srsCurrentIdx] && !document.getElementById('srs-arena')?.classList.contains('hidden')) {
      renderSrsCard();
    }
    syncSettingsModal();
    app.showToast(mode === 'casual' ? '😎 已切換去「隨意（普通形）」（冇隨意形會照出禮貌形）' : '🎩 已切換去「禮貌（です・ます形）」');
  }

  function syncSettingsModal() {
    const st = app.getState();
    const p = st.prefs || {};
    const eng = document.getElementById('set-engine-select');
    const spd = document.getElementById('set-speed-select');
    const sfx = document.getElementById('set-sfx-btn');
    const rom = document.getElementById('set-romaji-btn');
    const reg = document.getElementById('set-register-btn');
    const pit = document.getElementById('set-pitch-btn');

    if (eng) eng.value = p.engineMode || 'auto';
    if (spd) spd.value = String(p.playbackRate || 1.0);
    if (sfx) {
      sfx.classList.toggle('btn-cyan', p.sfxEnabled !== false);
      sfx.classList.toggle('btn-white', p.sfxEnabled === false);
      sfx.textContent = p.sfxEnabled !== false ? '開啟 ON' : '關閉 OFF';
    }
    if (rom) {
      rom.classList.toggle('btn-magenta', !!st.hideRomaji);
      rom.classList.toggle('btn-white', !st.hideRomaji);
      rom.textContent = st.hideRomaji ? '隱藏中 (脫敏)' : '顯示中';
    }
    if (reg) {
      const isCas = p.register === 'casual';
      reg.classList.toggle('btn-magenta', isCas);
      reg.classList.toggle('btn-gold', !isCas);
      reg.textContent = isCas ? '隨意 (普通形)' : '禮貌 (です・ます)';
    }
    if (pit) {
      const showP = p.showPitch !== false;
      pit.classList.toggle('btn-cyan', showP);
      pit.classList.toggle('btn-white', !showP);
      pit.textContent = showP ? '顯示 ON' : '隱藏 OFF';
    }
  }

  function wireHeaderAndSettings() {
    document.getElementById('btn-register-toggle')?.addEventListener('click', () => {
      const st = app.getState();
      setRegister(st.prefs.register === 'casual' ? 'polite' : 'casual');
    });

    const sModal = document.getElementById('settings-modal');
    document.getElementById('btn-settings-open')?.addEventListener('click', () => {
      app.audio.playSFX('click');
      syncSettingsModal();
      sModal?.classList.add('open');
    });
    document.getElementById('btn-settings-close')?.addEventListener('click', () => sModal?.classList.remove('open'));
    sModal?.addEventListener('click', e => { if (e.target === sModal) sModal.classList.remove('open'); });

    document.getElementById('set-engine-select')?.addEventListener('change', e => {
      const orig = document.getElementById('audio-engine-select');
      if (orig) { orig.value = e.target.value; orig.dispatchEvent(new Event('change')); }
    });
    document.getElementById('set-speed-select')?.addEventListener('change', e => {
      const orig = document.getElementById('audio-speed-select');
      if (orig) { orig.value = e.target.value; orig.dispatchEvent(new Event('change')); }
    });
    document.getElementById('set-test-audio')?.addEventListener('click', () => {
      safeSpeak('ありがとうございます！準備できました。');
    });
    document.getElementById('set-sfx-btn')?.addEventListener('click', () => {
      document.getElementById('btn-sfx-toggle')?.click();
      syncSettingsModal();
    });
    document.getElementById('set-romaji-btn')?.addEventListener('click', () => {
      document.getElementById('btn-romaji-toggle')?.click();
      syncSettingsModal();
    });
    document.getElementById('set-register-btn')?.addEventListener('click', () => {
      const st = app.getState();
      setRegister(st.prefs.register === 'casual' ? 'polite' : 'casual');
    });
    document.getElementById('set-pitch-btn')?.addEventListener('click', () => {
      const st = app.getState();
      st.prefs.showPitch = st.prefs.showPitch === false;
      applyPitchVisibility();
      app.saveState(true);
      syncSettingsModal();
    });
    document.getElementById('set-backup-btn')?.addEventListener('click', () => {
      sModal?.classList.remove('open');
      document.getElementById('btn-backup-open')?.click();
    });
    document.getElementById('set-reset-btn')?.addEventListener('click', () => {
      sModal?.classList.remove('open');
      document.getElementById('btn-reset-open')?.click();
    });
  }

  // ==================== HQ PROGRESS DASHBOARD ====================
  function renderHQV3() {
    const heroEl = document.getElementById('hq-vocab-hero');
    if (!heroEl) return;
    const st = app.getState();
    const vs = core.getVocabSummary();
    const allSents = core.getAllSentences({ includeUnqueuedMined: false });
    const dueCount = core.getDueSrsCount();
    const dt = core.ensureTodayTraining();
    const dailyTotalMin = Math.floor(((dt.srsSec || 0) + (dt.shadowSec || 0) + (dt.listenSec || 0)) / 60);
    const streakCount = core.getDisplayStreakCount();
    const minedCount = allSents.filter(s => s.isMined).length;

    heroEl.innerHTML = `
      <div class="vocab-hero-card">
        <div class="vocab-hero-top">
          <div>
            <div style="font-size:0.82rem; color:var(--jojo-cyan); font-weight:900; letter-spacing:0.06em;">🎯 核心進度：詞彙掌握（只練未識嘅字）</div>
            <div class="vocab-hero-num" id="hq-vocab-known-ratio">${vs.known} / ${vs.total} 詞已識</div>
            <div class="vocab-hero-sub">掌握率 ${vs.pct}% ｜ 共 ${allSents.length} 句（內置 48 句 ＋ 挖句包隊列 ${minedCount} 句）</div>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button class="jojo-btn btn-gold" data-hq-act="vocab">📚 詞彙總覽</button>
            <button class="jojo-btn btn-cyan" data-hq-act="mining">⛏️ 匯入挖句包</button>
          </div>
        </div>
        <div class="vocab-progress-track">
          <div class="vocab-progress-fill" style="width:${vs.pct}%"></div>
        </div>
        <div class="vocab-status-row">
          <span class="vocab-stat-pill known">✅ 已識 ${vs.known} 詞</span>
          <span class="vocab-stat-pill learning">🟡 學習中 ${vs.learning} 詞</span>
          <span class="vocab-stat-pill unknown">🔴 未學 ${vs.unknown} 詞</span>
        </div>
      </div>

      <div class="hq-kpi-grid">
        <div class="hq-kpi-card">
          <div class="hq-kpi-label">已掌握句數</div>
          <div class="hq-kpi-val">${(st.mastered || []).length} / ${allSents.length}</div>
          <div class="hq-kpi-note">語塊庫手動掌握標記</div>
        </div>
        <div class="hq-kpi-card">
          <div class="hq-kpi-label">到期／待練 SRS</div>
          <div class="hq-kpi-val" style="color:#db2777;">${dueCount} 句</div>
          <div class="hq-kpi-note">自動過濾已識晒句子</div>
        </div>
        <div class="hq-kpi-card">
          <div class="hq-kpi-label">今日維持進度</div>
          <div class="hq-kpi-val" style="color:#0284c7;">${dailyTotalMin} / 15 分</div>
          <div class="hq-kpi-note">${dt.quick3Done ? '✅ 今日 3 分鐘任務已完成' : '⏳ 3 分鐘任務未完成'}</div>
        </div>
        <div class="hq-kpi-card">
          <div class="hq-kpi-label">連續學習日數</div>
          <div class="hq-kpi-val" style="color:#d97706;">${streakCount} 日</div>
          <div class="hq-kpi-note">最高紀錄 ${st.streak ? (st.streak.best || 0) : 0} 日</div>
        </div>
      </div>

      <div class="hq-quick-grid">
        <div class="hq-mission-card accent-gold">
          <div>
            <strong style="font-size:1.05rem;">⚡ 今日 3 分鐘必操任務</strong>
            <p style="margin:6px 0 0; font-size:0.84rem; color:#333;">自動挑選 5 句含有未學詞嘅句子，快速聽講同標記詞彙，唔使諗今日練乜！</p>
          </div>
          <button class="jojo-btn btn-magenta" data-hq-act="quick3">🚀 即刻開始 3 分鐘任務</button>
        </div>
        <div class="hq-mission-card accent-cyan">
          <div>
            <strong style="font-size:1.05rem;">⏱️ 每日 15 分鐘維持模式</strong>
            <p style="margin:6px 0 0; font-size:0.84rem; color:#333;">SRS 句子卡 5 分 ＋ 錄音對比 5 分 ＋ 聽力理解 5 分，維持日文口語手感。</p>
          </div>
          <button class="jojo-btn btn-cyan" data-hq-act="daily15">🎯 進入 15 分鐘維持模式</button>
        </div>
      </div>
    `;

    heroEl.querySelectorAll('[data-hq-act]').forEach(btn => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.hqAct;
        if (act === 'vocab') {
          vocabSubTab = 'explorer';
          app.switchTab('vocab');
          syncVocabSubtabs();
        } else if (act === 'mining') {
          vocabSubTab = 'mining';
          app.switchTab('vocab');
          syncVocabSubtabs();
        } else if (act === 'quick3') {
          app.switchTab('drills');
          activateDrillMode('daily');
          startQuick3();
        } else if (act === 'daily15') {
          app.switchTab('drills');
          activateDrillMode('daily');
          scrollTargetIntoView('drill-daily');
        }
      });
    });
  }

  // ==================== PHRASEBOOK SEARCH, FILTERS, CARDS & MENU BUILDER ====================
  function wirePhraseSubtabsAndFilters() {
    document.querySelectorAll('[data-phrase-subtab]').forEach(btn => {
      btn.addEventListener('click', () => {
        phraseSubTab = btn.dataset.phraseSubtab;
        app.audio.playSFX('click');
        document.querySelectorAll('[data-phrase-subtab]').forEach(b => b.classList.toggle('active', b === btn));
        document.getElementById('phrase-list-panel')?.classList.toggle('hidden', phraseSubTab !== 'list');
        document.getElementById('phrase-menu-panel')?.classList.toggle('hidden', phraseSubTab !== 'menu');
        if (phraseSubTab === 'menu') renderMenuBuilder();
      });
    });

    document.getElementById('phrase-search-input')?.addEventListener('input', e => {
      phraseSearch = e.target.value.trim().toLowerCase();
      app.renderPhrases();
    });
    document.getElementById('pf-unmastered')?.addEventListener('click', function () {
      phraseFilterUnmastered = !phraseFilterUnmastered;
      this.classList.toggle('on', phraseFilterUnmastered);
      app.audio.playSFX('click');
      app.renderPhrases();
    });
    document.getElementById('pf-favorites')?.addEventListener('click', function () {
      phraseFilterFav = !phraseFilterFav;
      this.classList.toggle('magenta-on', phraseFilterFav);
      app.audio.playSFX('click');
      app.renderPhrases();
    });
    document.getElementById('pf-unknown-words')?.addEventListener('click', function () {
      phraseFilterUnknownWords = !phraseFilterUnknownWords;
      this.classList.toggle('on', phraseFilterUnknownWords);
      app.audio.playSFX('click');
      app.renderPhrases();
    });

    // Event delegation on #phrases-grid
    const grid = document.getElementById('phrases-grid');
    if (grid) {
      grid.addEventListener('click', e => {
        const btn = e.target.closest('[data-p-act]');
        if (!btn) return;
        const act = btn.dataset.pAct;
        const id = btn.dataset.pid;
        const sent = core.findSentenceById(id);
        if (act === 'word-toggle') {
          const wKey = btn.dataset.word;
          const next = core.toggleWordKnown(wKey);
          app.audio.playSFX(next === 'known' ? 'win' : 'click');
          app.showToast(next === 'known' ? `✅ 已標記「${wKey}」做已識！` : `↩️ 「${wKey}」改返做未學`);
        } else if (act === 'breakdown' && sent) {
          openBreakdownModal(id);
        } else if (act === 'bigtext' && sent) {
          const disp = core.getSentenceDisplay(sent);
          openBigText({ jp: disp.jp, furi: disp.furi, romaji: disp.romaji, zh: sent.zh });
        } else if (act === 'fav' && id) {
          const starred = core.toggleFavorite(id);
          app.audio.playSFX('click');
          app.showToast(starred ? '⭐ 已加入口袋速查收藏！' : '已取消收藏');
        } else if (act === 'play' && sent) {
          const disp = core.getSentenceDisplay(sent);
          safeSpeak(disp.jp);
          const st = app.getState();
          st.phraseCounts[id] = (st.phraseCounts[id] || 0) + 1;
          core.recordDailyActivity(true);
          app.saveState();
        } else if (act === 'slow' && sent) {
          const disp = core.getSentenceDisplay(sent);
          safeSpeak(disp.jp, { rate: 0.75 });
          const st = app.getState();
          st.phraseCounts[id] = (st.phraseCounts[id] || 0) + 1;
          app.saveState();
        } else if (act === 'shadow' && sent) {
          runCardShadowLoop(sent);
        } else if (act === 'master' && id) {
          const st = app.getState();
          if (st.mastered.includes(id)) st.mastered = st.mastered.filter(x => x !== id);
          else { st.mastered.push(id); app.audio.playSFX('win'); app.addXP(10, 'chunks', 3); }
          app.saveState();
          app.renderPhrases();
        }
      });
    }
  }

  function runCardShadowLoop(sent) {
    const ind = document.getElementById('sh-' + sent.id);
    if (!ind) return;
    const disp = core.getSentenceDisplay(sent);
    ind.classList.add('active');
    let round = 1;
    function step() {
      if (round > 3) {
        ind.textContent = '✨ 3x 影子跟讀完成！(+15 XP)';
        app.audio.playSFX('win');
        const st = app.getState();
        st.phraseCounts[sent.id] = (st.phraseCounts[sent.id] || 0) + 3;
        core.recordDailyActivity(true);
        app.addXP(15, 'shadowing', 5);
        setTimeout(() => ind.classList.remove('active'), 1800);
        return;
      }
      ind.textContent = `🎧 第 ${round}/3 輪：聽 Listen...`;
      safeSpeak(disp.jp, {
        onEnd: () => {
          ind.textContent = `🗣️ 第 ${round}/3 輪：大聲跟讀 Shadow!`;
          setTimeout(() => { round++; step(); }, 1500);
        },
        onError: () => {
          ind.textContent = '⚠️ 語音播放失敗或被瀏覽器擋住，請撳測試發聲再試。';
        }
      });
    }
    step();
  }

  function getFilteredPhrases(activeCat) {
    const st = app.getState();
    const list = core.getAllSentences({ includeUnqueuedMined: false });
    return list.filter(p => {
      if (activeCat !== 'all' && p.cat !== activeCat) return false;
      if (phraseFilterUnmastered && st.mastered.includes(p.id)) return false;
      if (phraseFilterFav && !core.isFavorite(p.id)) return false;
      if (phraseFilterUnknownWords) {
        const analysis = core.analyzeSentenceWords(p);
        if (analysis.allKnown) return false;
      }
      if (phraseSearch) {
        const hay = [
          p.jp, p.furi, p.romaji, p.zh, p.tip,
          p.variant && p.variant.casual ? p.variant.casual.jp : '',
          p.variant && p.variant.casual ? p.variant.casual.furi : '',
          p.variant && p.variant.casual ? p.variant.casual.romaji : '',
          p.packName || '',
          ...(p.words || []).map(w => `${w.japanese} ${w.kana} ${w.romaji} ${w.cantonese}`)
        ].join(' ').toLowerCase();
        if (!hay.includes(phraseSearch)) return false;
      }
      return true;
    });
  }

  function buildPhraseCardHtml(p) {
    const st = app.getState();
    const done = st.mastered.includes(p.id);
    const fav = core.isFavorite(p.id);
    const disp = core.getSentenceDisplay(p);
    const analysis = core.analyzeSentenceWords(p);
    const regBadge = disp.isCasual
      ? `<span class="v3-badge casual">隨意形</span>`
      : (disp.usedFallback ? `<span class="v3-badge fallback">照出禮貌形</span>` : '');
    const minedBadge = p.isMined
      ? `<span class="v3-badge mined">⛏️ ${esc(p.packName || '挖句')}</span>`
      : '';
    const wordStatusBadge = analysis.allKnown
      ? `<span class="v3-badge known">✅ 已識晒</span>`
      : `<span class="v3-badge unknown">未熟 ${analysis.unmasteredCount} 詞</span>`;
    const pitchHtml = p.pitch
      ? `<span class="v3-badge pitch pitch-hint">音高: ${esc(p.pitch)}</span>`
      : '';
    const chipsHtml = (p.words || []).map(w => {
      const wst = core.getWordStatus(w.japanese);
      return `<button type="button" class="word-mini-chip status-${wst}" data-p-act="word-toggle" data-pid="${esc(p.id)}" data-word="${esc(w.japanese)}" title="一撳切換已識／未學：${esc(w.cantonese)}">${esc(w.japanese)}</button>`;
    }).join('');

    return `
      <div class="phrase-card ${done ? 'mastered' : ''}">
        <div>
          <div class="phrase-card-head">
            <div style="flex:1; min-width:0;">
              <div class="phrase-jp">${esc(disp.jp)}</div>
              <div class="phrase-furi">${esc(disp.furi)}</div>
              <div class="phrase-romaji romaji-text">${esc(disp.romaji)}</div>
            </div>
            <button type="button" class="star-btn ${fav ? 'starred' : ''}" data-p-act="fav" data-pid="${esc(p.id)}" aria-label="收藏短句" title="${fav ? '取消收藏' : '收藏到口袋速查'}">${fav ? '⭐' : '☆'}</button>
          </div>
          <div class="phrase-meaning">${esc(p.zh)}</div>
          <div class="phrase-badges">${minedBadge}${regBadge}${wordStatusBadge}${pitchHtml}</div>
          ${chipsHtml ? `<div class="word-chip-strip">${chipsHtml}</div>` : ''}
        </div>
        ${p.tip ? `<div class="tactical-tip"><strong>🕵️ 當地用法：</strong>${esc(p.tip)}</div>` : ''}
        <div class="shadow-indicator" id="sh-${esc(p.id)}">🎧 準備跟讀...</div>
        <div class="phrase-actions">
          <button type="button" class="mini-btn play" data-p-act="play" data-pid="${esc(p.id)}">🔊 播放</button>
          <button type="button" class="mini-btn slow" data-p-act="slow" data-pid="${esc(p.id)}">🐢 0.75x</button>
          <button type="button" class="mini-btn shadow" data-p-act="shadow" data-pid="${esc(p.id)}">🔁 3x 跟讀</button>
          <button type="button" class="mini-btn breakdown" data-p-act="breakdown" data-pid="${esc(p.id)}">🔍 拆解・循環聽</button>
          <button type="button" class="mini-btn bigtext" data-p-act="bigtext" data-pid="${esc(p.id)}">📢 大字報</button>
          <button type="button" class="mini-btn done ${done ? 'active' : ''}" data-p-act="master" data-pid="${esc(p.id)}">${done ? '✅ 已掌握' : '⬜ 掌握'}</button>
        </div>
      </div>`;
  }

  // ==================== MENU ORDER BUILDER (餐牌點菜神器) ====================
  function wireMenuBuilder() {
    document.getElementById('menu-speak-btn')?.addEventListener('click', () => {
      const built = getMenuBuiltSentence();
      safeSpeak(built.jp);
      app.addXP(5, 'chunks', 1);
    });
    document.getElementById('menu-bigtext-btn')?.addEventListener('click', () => {
      const built = getMenuBuiltSentence();
      openBigText(built);
    });
    document.getElementById('menu-clear-mods')?.addEventListener('click', () => {
      menuModifierIds.clear();
      renderMenuBuilder();
    });
  }

  function getMenuBuiltSentence() {
    const md = data.MENU_ORDER_DATA;
    const item = md.items.find(x => x.id === menuItemId) || md.items[0];
    const qty = md.quantities.find(x => x.id === menuQtyId) || md.quantities[0];
    const mods = md.modifiers.filter(m => menuModifierIds.has(m.id));
    const isCasual = app && app.getState().prefs.register === 'casual';

    const modJp = mods.map(m => m.jp).join('、');
    const modFuri = mods.map(m => m.furi).join('、');
    const modRo = mods.map(m => m.romaji).join(', ');
    const modZh = mods.map(m => m.zh).join('、');

    const endJp = isCasual ? 'ちょうだい' : 'お願いします';
    const endFuri = isCasual ? 'ちょうだい' : 'おねがいします';
    const endRo = isCasual ? 'choudai' : 'onegai shimasu';

    const jp = `${item.jp}を${qty.jp}${modJp ? '、' + modJp + 'で' : '、'}${endJp}`;
    const furi = `${item.furi}を ${qty.furi}${modFuri ? '、' + modFuri + 'で' : '、'}${endFuri}`;
    const romaji = `${item.romaji} wo ${qty.romaji}${modRo ? ', ' + modRo + ' de' : ', '}${endRo}`;
    const zh = `唔該 ${qty.zh} ${item.zh}${modZh ? '（' + modZh + '）' : ''}`;
    return { jp, furi, romaji, zh };
  }

  function renderMenuBuilder() {
    const itemsEl = document.getElementById('menu-items-chips');
    const qtyEl = document.getElementById('menu-qty-chips');
    const modEl = document.getElementById('menu-mod-chips');
    const quickEl = document.getElementById('menu-quick-actions');
    if (!itemsEl || !data.MENU_ORDER_DATA) return;

    const md = data.MENU_ORDER_DATA;
    const isCasual = app.getState().prefs.register === 'casual';

    itemsEl.innerHTML = md.items.map(it =>
      `<button type="button" class="menu-chip ${it.id === menuItemId ? 'selected' : ''}" data-mi="${it.id}">${esc(it.jp)} (${esc(it.zh)})</button>`
    ).join('');
    qtyEl.innerHTML = md.quantities.map(q =>
      `<button type="button" class="menu-chip ${q.id === menuQtyId ? 'selected' : ''}" data-mq="${q.id}">${esc(q.zh)} (${esc(q.jp)})</button>`
    ).join('');
    modEl.innerHTML = md.modifiers.map(m =>
      `<button type="button" class="menu-chip ${menuModifierIds.has(m.id) ? 'selected' : ''}" data-mm="${m.id}">${esc(m.zh)} (${esc(m.jp)})</button>`
    ).join('');

    quickEl.innerHTML = md.quickActions.map(qa => {
      const jp = isCasual && qa.casualJp ? qa.casualJp : qa.jp;
      const furi = isCasual && qa.casualFuri ? qa.casualFuri : qa.furi;
      const romaji = isCasual && qa.casualRomaji ? qa.casualRomaji : qa.romaji;
      return `
        <div class="manga-panel" style="padding:12px; display:flex; flex-direction:column; gap:6px; justify-content:space-between;">
          <div>
            <div class="jp-text" style="font-size:1.1rem; font-weight:900;">${esc(jp)}</div>
            <div class="phrase-furi">${esc(furi)}</div>
            <div class="phrase-romaji romaji-text">${esc(romaji)}</div>
            <div class="phrase-meaning" style="font-size:0.86rem;">${esc(qa.zh)}</div>
          </div>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button type="button" class="mini-btn play" data-mq-play="${qa.id}">🔊 播音</button>
            <button type="button" class="mini-btn bigtext" data-mq-big="${qa.id}">📢 大字報</button>
          </div>
        </div>`;
    }).join('');

    const built = getMenuBuiltSentence();
    document.getElementById('menu-out-jp').textContent = built.jp;
    document.getElementById('menu-out-furi').textContent = built.furi;
    document.getElementById('menu-out-romaji').textContent = built.romaji;
    document.getElementById('menu-out-zh').textContent = built.zh;

    itemsEl.querySelectorAll('[data-mi]').forEach(b => b.addEventListener('click', () => {
      menuItemId = b.dataset.mi;
      app.audio.playSFX('click');
      renderMenuBuilder();
    }));
    qtyEl.querySelectorAll('[data-mq]').forEach(b => b.addEventListener('click', () => {
      menuQtyId = b.dataset.mq;
      app.audio.playSFX('click');
      renderMenuBuilder();
    }));
    modEl.querySelectorAll('[data-mm]').forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.mm;
      if (menuModifierIds.has(id)) menuModifierIds.delete(id);
      else menuModifierIds.add(id);
      app.audio.playSFX('click');
      renderMenuBuilder();
    }));
    quickEl.querySelectorAll('[data-mq-play]').forEach(b => b.addEventListener('click', () => {
      const qa = md.quickActions.find(x => x.id === b.dataset.mqPlay);
      if (qa) safeSpeak(isCasual && qa.casualJp ? qa.casualJp : qa.jp);
    }));
    quickEl.querySelectorAll('[data-mq-big]').forEach(b => b.addEventListener('click', () => {
      const qa = md.quickActions.find(x => x.id === b.dataset.mqBig);
      if (qa) {
        openBigText({
          jp: isCasual && qa.casualJp ? qa.casualJp : qa.jp,
          furi: isCasual && qa.casualFuri ? qa.casualFuri : qa.furi,
          romaji: isCasual && qa.casualRomaji ? qa.casualRomaji : qa.romaji,
          zh: qa.zh
        });
      }
    }));
  }

  // ==================== VOCABULARY EXPLORER & SENTENCE MINING ====================
  function syncVocabSubtabs() {
    document.querySelectorAll('[data-vocab-subtab]').forEach(b => {
      b.classList.toggle('active', b.dataset.vocabSubtab === vocabSubTab);
    });
    document.getElementById('vocab-explorer-panel')?.classList.toggle('hidden', vocabSubTab !== 'explorer');
    document.getElementById('vocab-mining-panel')?.classList.toggle('hidden', vocabSubTab !== 'mining');
    if (vocabSubTab === 'explorer') renderVocabExplorer();
    else renderMiningPacksList();
  }

  function wireVocabAndMining() {
    document.querySelectorAll('[data-vocab-subtab]').forEach(btn => {
      btn.addEventListener('click', () => {
        vocabSubTab = btn.dataset.vocabSubtab;
        app.audio.playSFX('click');
        syncVocabSubtabs();
      });
    });

    document.querySelectorAll('[data-vf]').forEach(btn => {
      btn.addEventListener('click', () => {
        vocabFilter = btn.dataset.vf;
        app.audio.playSFX('click');
        document.querySelectorAll('[data-vf]').forEach(b => b.classList.toggle('on', b === btn));
        renderVocabExplorer();
      });
    });

    document.getElementById('vocab-search-input')?.addEventListener('input', e => {
      vocabSearch = e.target.value.trim().toLowerCase();
      renderVocabExplorer();
    });

    document.getElementById('vocab-grid')?.addEventListener('click', e => {
      const btn = e.target.closest('[data-v-act]');
      if (!btn) return;
      const act = btn.dataset.vAct;
      const key = btn.dataset.word;
      if (act === 'speak') {
        safeSpeak(key);
      } else if (act === 'set-status') {
        const st = btn.dataset.status;
        core.setWordStatus(key, st);
        app.audio.playSFX(st === 'known' ? 'win' : 'click');
        app.showToast(st === 'known' ? `✅ 「${key}」已識！` : (st === 'learning' ? `🟡 「${key}」設為學習中` : `🔴 「${key}」設為未學`));
      } else if (act === 'open-ctx') {
        openBreakdownModal(btn.dataset.sid);
      }
    });

    // Mining controls
    const jsonArea = document.getElementById('mining-json-input');
    const fileInput = document.getElementById('mining-file-input');

    document.getElementById('btn-mining-load-demo')?.addEventListener('click', () => {
      if (jsonArea) jsonArea.value = JSON.stringify(data.DEMO_MINED_PACK, null, 2);
      app.audio.playSFX('click');
      runMiningValidation();
    });
    document.getElementById('btn-mining-upload')?.addEventListener('click', () => fileInput?.click());
    fileInput?.addEventListener('change', async () => {
      const file = fileInput.files && fileInput.files[0];
      fileInput.value = '';
      if (!file) return;
      try {
        const txt = await file.text();
        if (jsonArea) jsonArea.value = txt;
        runMiningValidation();
      } catch (err) {
        showMiningError(['讀取檔案失敗：' + (err.message || '無法開啟檔案')]);
      }
    });
    document.getElementById('btn-mining-validate')?.addEventListener('click', runMiningValidation);
    document.getElementById('btn-mining-confirm')?.addEventListener('click', () => {
      if (!pendingValidatedPack) return;
      const created = core.commitMiningPack(pendingValidatedPack, pendingCheckedSet);
      if (created) {
        app.audio.playSFX('win');
        const qCount = pendingCheckedSet.size;
        const okEl = document.getElementById('mining-feedback-box');
        if (okEl) {
          okEl.innerHTML = `<div class="ok-box">✅ 匯入成功！「${esc(created.packName)}」已加入 ${created.lines.length} 句（其中 ${qCount} 句已加入練習隊列，其餘可隨時喺下面手動加入）。</div>`;
        }
        pendingValidatedPack = null;
        pendingCheckedSet = new Set();
        document.getElementById('mining-preview-area')?.classList.add('hidden');
        if (jsonArea) jsonArea.value = '';
        app.showToast(`⛏️ 成功匯入「${created.packName}」！`);
      }
    });
    document.getElementById('btn-mining-clear')?.addEventListener('click', () => {
      if (jsonArea) jsonArea.value = '';
      pendingValidatedPack = null;
      pendingCheckedSet = new Set();
      document.getElementById('mining-preview-area')?.classList.add('hidden');
      const fb = document.getElementById('mining-feedback-box');
      if (fb) fb.innerHTML = '';
    });

    document.getElementById('mining-packs-list')?.addEventListener('click', e => {
      const btn = e.target.closest('[data-mp-act]');
      if (!btn) return;
      const act = btn.dataset.mpAct;
      const packId = btn.dataset.packId;
      const lineId = btn.dataset.lineId;
      if (act === 'delete-pack') {
        const ok = core.deleteMiningPack(packId);
        if (ok) {
          app.audio.playSFX('click');
          app.showToast('🗑️ 已刪除挖句包（詞彙掌握狀態已完整保留）');
        }
      } else if (act === 'toggle-line') {
        const queued = core.toggleMinedLineQueued(packId, lineId);
        app.audio.playSFX('click');
        app.showToast(queued ? '➕ 已加入練習隊列' : '⏸️ 已移出練習隊列');
      } else if (act === 'breakdown') {
        openBreakdownModal(lineId);
      } else if (act === 'play-line') {
        const sent = core.findSentenceById(lineId);
        if (sent) safeSpeak(sent.jp);
      }
    });
  }

  function showMiningError(errors) {
    pendingValidatedPack = null;
    pendingCheckedSet = new Set();
    document.getElementById('mining-preview-area')?.classList.add('hidden');
    const fb = document.getElementById('mining-feedback-box');
    if (fb) {
      fb.innerHTML = `<div class="error-box" role="alert">❌ 驗證失敗，未匯入任何資料，請修正以下問題：<ul>${errors.map(er => `<li>${esc(er)}</li>`).join('')}</ul></div>`;
    }
    app.audio.playSFX('wrong');
  }

  function runMiningValidation() {
    const raw = document.getElementById('mining-json-input')?.value || '';
    const res = core.validateMiningPackJson(raw);
    if (!res.ok) {
      showMiningError(res.errors);
      return;
    }
    pendingValidatedPack = res.pack;
    pendingCheckedSet = new Set();
    const fb = document.getElementById('mining-feedback-box');
    if (fb) {
      fb.innerHTML = `<div class="ok-box">✅ 格式驗證通過！共 ${res.pack.lines.length} 句。下面已用你嘅詞彙模型自動篩選（全部詞已識會預設唔勾選，你可手動覆寫）。</div>`;
    }

    const previewLines = res.pack.lines.map((ln, idx) => {
      const analysis = core.analyzeSentenceWords(ln.words);
      if (!analysis.allKnown) pendingCheckedSet.add(idx);
      const badge = analysis.allKnown
        ? `<span class="v3-badge known">✅ 已識晒（唔使練，可手動加入）</span>`
        : `<span class="v3-badge unknown">未學／學習中：${analysis.unmasteredCount} 詞</span>`;
      const chips = ln.words.map(w => {
        const wst = core.getWordStatus(w.japanese);
        return `<span class="word-mini-chip status-${wst}">${esc(w.japanese)} (${esc(w.cantonese)})</span>`;
      }).join('');
      return `
        <label class="pack-preview-line ${analysis.allKnown ? 'all-known' : ''}">
          <input type="checkbox" data-preview-idx="${idx}" ${!analysis.allKnown ? 'checked' : ''} style="width:20px; height:20px; margin-top:4px; accent-color:#ff1e8e;" />
          <div style="flex:1; min-width:0;">
            <div class="jp-text" style="font-size:1.12rem; font-weight:900;">${esc(ln.japanese)}</div>
            <div class="phrase-furi">${esc(ln.kana)}</div>
            <div class="phrase-romaji romaji-text">${esc(ln.romaji)}</div>
            <div style="font-weight:900; font-size:0.88rem; margin-top:2px;">${esc(ln.cantonese)}</div>
            <div class="phrase-badges">${badge}</div>
            <div class="word-chip-strip">${chips}</div>
            ${ln.note ? `<div style="font-size:0.78rem; color:#555; margin-top:4px;">💡 ${esc(ln.note)}</div>` : ''}
          </div>
        </label>`;
    }).join('');

    const area = document.getElementById('mining-preview-area');
    const list = document.getElementById('mining-preview-list');
    document.getElementById('mining-preview-title').textContent = `📦 預覽：${res.pack.packName}（來源：${res.pack.source}）`;
    if (list) {
      list.innerHTML = previewLines;
      list.querySelectorAll('[data-preview-idx]').forEach(cb => {
        cb.addEventListener('change', () => {
          const i = Number(cb.dataset.previewIdx);
          if (cb.checked) pendingCheckedSet.add(i);
          else pendingCheckedSet.delete(i);
          updateMiningConfirmBtnText();
        });
      });
    }
    updateMiningConfirmBtnText();
    area?.classList.remove('hidden');
    scrollTargetIntoView(area);
  }

  function updateMiningConfirmBtnText() {
    const btn = document.getElementById('btn-mining-confirm');
    if (btn && pendingValidatedPack) {
      btn.textContent = `✅ 確認匯入（加入 ${pendingCheckedSet.size} / ${pendingValidatedPack.lines.length} 句到練習隊列）`;
    }
  }

  function renderVocabExplorer() {
    const grid = document.getElementById('vocab-grid');
    if (!grid) return;
    const all = core.getAllVocabulary();
    const vs = core.getVocabSummary();

    const cAll = document.getElementById('vf-count-all');
    const cUnk = document.getElementById('vf-count-unknown');
    const cLearn = document.getElementById('vf-count-learning');
    const cKn = document.getElementById('vf-count-known');
    if (cAll) cAll.textContent = vs.total;
    if (cUnk) cUnk.textContent = vs.unknown;
    if (cLearn) cLearn.textContent = vs.learning;
    if (cKn) cKn.textContent = vs.known;

    const filtered = all.filter(w => {
      if (vocabFilter !== 'all' && w.status !== vocabFilter) return false;
      if (vocabSearch) {
        const hay = `${w.japanese} ${w.kana} ${w.romaji} ${w.cantonese}`.toLowerCase();
        if (!hay.includes(vocabSearch)) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      grid.innerHTML = `<div class="empty-state-box">暫時冇符合條件嘅詞彙。試下轉篩選條件或者清空搜尋關鍵字！</div>`;
      return;
    }

    grid.innerHTML = filtered.map(w => {
      const ctxSent = w.sentenceIds.length ? core.findSentenceById(w.sentenceIds[0]) : null;
      const stLabel = w.status === 'known' ? '✅ 已識' : (w.status === 'learning' ? '🟡 學習中' : '🔴 未學');
      return `
        <div class="vocab-card status-${w.status}">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:6px;">
            <div>
              <div class="vocab-card-jp">${esc(w.japanese)}</div>
              <div class="vocab-card-kana">${esc(w.kana)}</div>
              <div class="vocab-card-romaji romaji-text">${esc(w.romaji)}</div>
            </div>
            <span class="v3-badge ${w.status}">${stLabel}</span>
          </div>
          <div class="vocab-card-zh">${esc(w.cantonese)}</div>
          ${ctxSent ? `<button type="button" class="vocab-ctx-link" data-v-act="open-ctx" data-sid="${esc(ctxSent.id)}">📖 例句：${esc(ctxSent.jp)}（撳拆解）</button>` : ''}
          <div class="vocab-card-actions">
            <button type="button" class="mini-btn play" data-v-act="speak" data-word="${esc(w.japanese)}">🔊</button>
            <button type="button" class="mini-btn ${w.status === 'unknown' ? 'shadow' : ''}" data-v-act="set-status" data-word="${esc(w.japanese)}" data-status="unknown">未學</button>
            <button type="button" class="mini-btn ${w.status === 'learning' ? 'slow' : ''}" data-v-act="set-status" data-word="${esc(w.japanese)}" data-status="learning">學習中</button>
            <button type="button" class="mini-btn done ${w.status === 'known' ? 'active' : ''}" data-v-act="set-status" data-word="${esc(w.japanese)}" data-status="known">已識</button>
          </div>
        </div>`;
    }).join('');
  }

  function renderMiningPacksList() {
    const wrap = document.getElementById('mining-packs-list');
    if (!wrap) return;
    const packs = (app.getState().minedPacks || []);
    if (packs.length === 0) {
      wrap.innerHTML = `<div class="empty-state-box">未有已匯入嘅挖句包。撳上面「🎁 載入示範挖句包（5 句）」即刻試晒成個流程！</div>`;
      return;
    }

    wrap.innerHTML = packs.map(pack => {
      const linesHtml = pack.lines.map(ln => {
        const analysis = core.analyzeSentenceWords(ln.words);
        const stBadge = analysis.allKnown
          ? `<span class="v3-badge known">已識晒</span>`
          : `<span class="v3-badge unknown">未熟 ${analysis.unmasteredCount} 詞</span>`;
        const qBadge = ln.queued !== false
          ? `<span class="v3-badge mined">隊列中</span>`
          : `<span class="v3-badge fallback">未入隊列</span>`;
        return `
          <div class="pack-line-row">
            <div style="flex:1; min-width:180px;">
              <div class="jp-text" style="font-weight:900;">${esc(ln.japanese)}</div>
              <div style="font-size:0.8rem; color:#444;">${esc(ln.cantonese)}</div>
              <div class="phrase-badges">${stBadge}${qBadge}</div>
            </div>
            <div style="display:flex; gap:5px; flex-wrap:wrap;">
              <button type="button" class="mini-btn play" data-mp-act="play-line" data-line-id="${esc(ln.id)}">🔊</button>
              <button type="button" class="mini-btn breakdown" data-mp-act="breakdown" data-line-id="${esc(ln.id)}">🔍 拆解</button>
              <button type="button" class="mini-btn" data-mp-act="toggle-line" data-pack-id="${esc(pack.id)}" data-line-id="${esc(ln.id)}">${ln.queued !== false ? '移出隊列' : '加入隊列'}</button>
            </div>
          </div>`;
      }).join('');

      return `
        <div class="pack-card">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:8px;">
            <div>
              <strong style="font-size:1.05rem;">📦 ${esc(pack.packName)}</strong>
              <div style="font-size:0.8rem; color:#555; font-weight:700;">來源：${esc(pack.source)} ｜ 共 ${pack.lines.length} 句</div>
            </div>
            <button type="button" class="mini-btn danger" data-mp-act="delete-pack" data-pack-id="${esc(pack.id)}">🗑️ 刪除此包</button>
          </div>
          ${linesHtml}
        </div>`;
    }).join('');
  }

  // ==================== LINE BREAKDOWN & LOOP EAR TRAINING MODAL ====================
  function stopLoopPlayback(msg) {
    loopToken++;
    loopRunning = false;
    clearTimeout(loopGapTimer);
    if (app && app.audio && app.audio.stopAll) app.audio.stopAll();
    const btn = document.getElementById('bd-loop-toggle');
    if (btn) {
      btn.textContent = '▶️ 開始循環播放';
      btn.classList.add('btn-gold');
      btn.classList.remove('btn-magenta');
    }
    const banner = document.getElementById('bd-loop-banner');
    if (banner && msg) banner.textContent = msg;
  }

  function openBreakdownModal(sentenceId) {
    const sent = core.findSentenceById(sentenceId);
    if (!sent) return;
    stopLoopPlayback('準備就緒：揀重複次數同速度，再撳「開始循環播放」。');
    bdSentenceId = sentenceId;
    renderBreakdownContent(sentenceId);
    document.getElementById('breakdown-modal')?.classList.add('open');
  }

  function renderBreakdownContent(sentenceId) {
    const sent = core.findSentenceById(sentenceId);
    if (!sent) return;
    const disp = core.getSentenceDisplay(sent);
    const analysis = core.analyzeSentenceWords(sent);
    const fav = core.isFavorite(sent.id);

    document.getElementById('bd-jp').textContent = disp.jp;
    document.getElementById('bd-furi').textContent = disp.furi;
    document.getElementById('bd-romaji').textContent = disp.romaji;
    document.getElementById('bd-zh').textContent = sent.zh;

    const metaEl = document.getElementById('bd-meta-badges');
    if (metaEl) {
      metaEl.innerHTML = [
        sent.isMined ? `<span class="v3-badge mined">⛏️ ${esc(sent.packName || '挖句')}</span>` : `<span class="v3-badge">內置短句</span>`,
        analysis.allKnown ? `<span class="v3-badge known">✅ 已識晒</span>` : `<span class="v3-badge unknown">未學／學習中 ${analysis.unmasteredCount} 詞</span>`,
        disp.isCasual ? `<span class="v3-badge casual">隨意形</span>` : (disp.usedFallback ? `<span class="v3-badge fallback">冇隨意形・照出禮貌形</span>` : ''),
        sent.pitch ? `<span class="v3-badge pitch pitch-hint">音高: ${esc(sent.pitch)}</span>` : ''
      ].join('');
    }

    const tipEl = document.getElementById('bd-note');
    if (tipEl) {
      tipEl.textContent = sent.tip || '（呢句暫無額外提示）';
    }

    const favBtn = document.getElementById('bd-fav-btn');
    if (favBtn) favBtn.textContent = fav ? '⭐ 已收藏' : '☆ 收藏';

    const grid = document.getElementById('bd-word-grid');
    if (grid) {
      grid.innerHTML = (sent.words || []).map(w => {
        const st = core.getWordStatus(w.japanese);
        const stLabel = st === 'known' ? '✅ 已識' : (st === 'learning' ? '🟡 學習中' : '🔴 未學（新詞）');
        return `
          <div class="bd-word-tile status-${st}">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:4px;">
              <strong class="jp-text" style="font-size:1.15rem;">${esc(w.japanese)}</strong>
              <button type="button" class="mini-btn play" style="padding:2px 6px;" data-bd-speak="${esc(w.japanese)}">🔊</button>
            </div>
            <div class="phrase-furi" style="font-size:0.78rem;">${esc(w.kana)}</div>
            <div class="phrase-romaji romaji-text" style="font-size:0.72rem;">${esc(w.romaji)}</div>
            <div style="font-size:0.84rem; font-weight:900;">${esc(w.cantonese)}</div>
            <button type="button" class="mini-btn done ${st === 'known' ? 'active' : ''}" style="margin-top:4px; justify-content:center;" data-bd-toggle="${esc(w.japanese)}">${stLabel}（撳切換）</button>
          </div>`;
      }).join('');
    }
  }

  function startLoopPlayback() {
    const sent = core.findSentenceById(bdSentenceId);
    if (!sent) return;
    const disp = core.getSentenceDisplay(sent);
    loopToken++;
    const myToken = loopToken;
    loopRunning = true;
    loopCurrentRound = 0;

    const btn = document.getElementById('bd-loop-toggle');
    if (btn) {
      btn.textContent = '⏹️ 停止循環播放';
      btn.classList.remove('btn-gold');
      btn.classList.add('btn-magenta');
    }

    const totalLabel = loopCountTarget === 0 ? '∞ 無限' : `${loopCountTarget} 次`;

    function playNext() {
      if (!loopRunning || myToken !== loopToken) return;
      loopCurrentRound++;
      const banner = document.getElementById('bd-loop-banner');
      if (banner) {
        banner.textContent = `🔊 播放中：「${disp.jp}」｜ 第 ${loopCurrentRound} 次 / ${totalLabel}（${loopRate}x）`;
      }
      safeSpeak(disp.jp, {
        rate: loopRate,
        onEnd: () => {
          if (!loopRunning || myToken !== loopToken) return;
          if (loopCountTarget > 0 && loopCurrentRound >= loopCountTarget) {
            stopLoopPlayback(`✅ 循環播放完成！共播放 ${loopCurrentRound} 次「${disp.jp}」。`);
            return;
          }
          loopGapTimer = setTimeout(playNext, 750);
        },
        onError: reason => {
          if (myToken !== loopToken) return;
          stopLoopPlayback(`⚠️ 循環播放已停止：${reason || '語音被瀏覽器自動播放限制擋住或無法載入'}。請先手動撳「🔊 播放一次」再試！`);
          app.showToast('🔇 循環播放已自動停止（避免無限重試）');
        }
      });
    }

    playNext();
  }

  function wireBreakdownModal() {
    const modalEl = document.getElementById('breakdown-modal');
    const close = () => {
      stopLoopPlayback();
      modalEl?.classList.remove('open');
    };
    document.getElementById('bd-close-btn')?.addEventListener('click', close);
    modalEl?.addEventListener('click', e => { if (e.target === modalEl) close(); });

    document.getElementById('bd-play-once')?.addEventListener('click', () => {
      const sent = core.findSentenceById(bdSentenceId);
      if (sent) safeSpeak(core.getSentenceDisplay(sent).jp, { rate: loopRate });
    });
    document.getElementById('bd-fav-btn')?.addEventListener('click', () => {
      if (!bdSentenceId) return;
      const starred = core.toggleFavorite(bdSentenceId);
      app.showToast(starred ? '⭐ 已加入口袋速查' : '已取消收藏');
      renderBreakdownContent(bdSentenceId);
    });
    document.getElementById('bd-bigtext-btn')?.addEventListener('click', () => {
      const sent = core.findSentenceById(bdSentenceId);
      if (!sent) return;
      const disp = core.getSentenceDisplay(sent);
      openBigText({ jp: disp.jp, furi: disp.furi, romaji: disp.romaji, zh: sent.zh });
    });
    document.getElementById('bd-mark-all-known')?.addEventListener('click', () => {
      const sent = core.findSentenceById(bdSentenceId);
      if (!sent) return;
      core.markSentenceWordsKnown(sent);
      app.audio.playSFX('win');
      app.showToast('✅ 全句詞彙已標記做「已識」');
      renderBreakdownContent(bdSentenceId);
    });
    document.getElementById('bd-go-dictation')?.addEventListener('click', () => {
      const sid = bdSentenceId;
      close();
      app.switchTab('drills');
      activateDrillMode('dictation');
      startDictation(sid);
    });
    document.getElementById('bd-go-record')?.addEventListener('click', () => {
      const sid = bdSentenceId;
      close();
      app.switchTab('drills');
      activateDrillMode('recorder');
      recSentenceId = sid;
      renderRecorderSentenceSelect();
      renderRecorderCard();
      scrollTargetIntoView('drill-recorder');
    });

    document.getElementById('bd-word-grid')?.addEventListener('click', e => {
      const spBtn = e.target.closest('[data-bd-speak]');
      if (spBtn) { safeSpeak(spBtn.dataset.bdSpeak); return; }
      const tgBtn = e.target.closest('[data-bd-toggle]');
      if (tgBtn) {
        const key = tgBtn.dataset.bdToggle;
        const next = core.toggleWordKnown(key);
        app.audio.playSFX(next === 'known' ? 'win' : 'click');
        renderBreakdownContent(bdSentenceId);
      }
    });

    document.querySelectorAll('[data-loop-count]').forEach(btn => {
      btn.addEventListener('click', () => {
        loopCountTarget = Number(btn.dataset.loopCount);
        document.querySelectorAll('[data-loop-count]').forEach(b => b.classList.toggle('on', b === btn));
        app.audio.playSFX('click');
      });
    });
    document.querySelectorAll('[data-loop-speed]').forEach(btn => {
      btn.addEventListener('click', () => {
        loopRate = Number(btn.dataset.loopSpeed) || 1.0;
        document.querySelectorAll('[data-loop-speed]').forEach(b => b.classList.toggle('on', b === btn));
        app.audio.playSFX('click');
      });
    });
    document.getElementById('bd-loop-toggle')?.addEventListener('click', () => {
      if (loopRunning) stopLoopPlayback('⏹️ 已手動停止循環播放。');
      else startLoopPlayback();
    });
  }

  // ==================== BIG-TEXT BOARD (大字報) ====================
  function openBigText(item) {
    if (!item) return;
    bigTextCurrent = item;
    document.getElementById('bigtext-jp').textContent = item.jp || '';
    document.getElementById('bigtext-furi').textContent = item.furi || '';
    document.getElementById('bigtext-romaji').textContent = item.romaji || '';
    document.getElementById('bigtext-zh').textContent = item.zh || '';
    document.getElementById('bigtext-modal')?.classList.add('open');
    app.audio.playSFX('click');
  }
  function wireBigTextModal() {
    const modalEl = document.getElementById('bigtext-modal');
    document.getElementById('bigtext-close')?.addEventListener('click', () => modalEl?.classList.remove('open'));
    modalEl?.addEventListener('click', e => { if (e.target === modalEl) modalEl.classList.remove('open'); });
    document.getElementById('bigtext-play')?.addEventListener('click', () => {
      if (bigTextCurrent) safeSpeak(bigTextCurrent.jp);
    });
    document.getElementById('bigtext-slow')?.addEventListener('click', () => {
      if (bigTextCurrent) safeSpeak(bigTextCurrent.jp, { rate: 0.75 });
    });
  }

  // ==================== POCKET QUICK-REF (口袋速查) ====================
  function wirePocketModal() {
    const modalEl = document.getElementById('pocket-modal');
    document.getElementById('btn-pocket-open')?.addEventListener('click', () => {
      app.audio.playSFX('click');
      renderPocketList();
      modalEl?.classList.add('open');
    });
    document.getElementById('pocket-close')?.addEventListener('click', () => modalEl?.classList.remove('open'));
    modalEl?.addEventListener('click', e => { if (e.target === modalEl) modalEl.classList.remove('open'); });
    document.getElementById('pocket-search')?.addEventListener('input', e => {
      pocketSearch = e.target.value.trim().toLowerCase();
      renderPocketList();
    });
    document.getElementById('pocket-list')?.addEventListener('click', e => {
      const btn = e.target.closest('[data-pk-act]');
      if (!btn) return;
      const act = btn.dataset.pkAct;
      const id = btn.dataset.pid;
      const sent = core.findSentenceById(id);
      if (act === 'play' && sent) safeSpeak(core.getSentenceDisplay(sent).jp);
      else if (act === 'bigtext' && sent) {
        const d = core.getSentenceDisplay(sent);
        openBigText({ jp: d.jp, furi: d.furi, romaji: d.romaji, zh: sent.zh });
      } else if (act === 'breakdown' && sent) {
        modalEl?.classList.remove('open');
        openBreakdownModal(id);
      } else if (act === 'unstar' && id) {
        core.toggleFavorite(id);
        renderPocketList();
      }
    });
  }

  function renderPocketList() {
    const wrap = document.getElementById('pocket-list');
    if (!wrap) return;
    const favIds = app.getState().favorites || [];
    const list = favIds.map(core.findSentenceById).filter(Boolean).filter(s => {
      if (!pocketSearch) return true;
      return `${s.jp} ${s.furi} ${s.romaji} ${s.zh}`.toLowerCase().includes(pocketSearch);
    });
    if (list.length === 0) {
      wrap.innerHTML = `<div class="empty-state-box">口袋速查暫時空嘅！去「實戰語塊庫」或者拆解畫面撳 ☆ 星號收藏常用句子。</div>`;
      return;
    }
    wrap.innerHTML = list.map(s => {
      const d = core.getSentenceDisplay(s);
      return `
        <div class="pack-line-row">
          <div style="flex:1; min-width:170px;">
            <div class="jp-text" style="font-size:1.1rem; font-weight:900;">${esc(d.jp)}</div>
            <div class="phrase-romaji romaji-text">${esc(d.romaji)}</div>
            <div style="font-size:0.86rem; font-weight:900;">${esc(s.zh)}</div>
          </div>
          <div style="display:flex; gap:5px; flex-wrap:wrap;">
            <button type="button" class="mini-btn play" data-pk-act="play" data-pid="${esc(s.id)}">🔊</button>
            <button type="button" class="mini-btn bigtext" data-pk-act="bigtext" data-pid="${esc(s.id)}">📢 大字報</button>
            <button type="button" class="mini-btn breakdown" data-pk-act="breakdown" data-pid="${esc(s.id)}">🔍 拆解</button>
            <button type="button" class="mini-btn danger" data-pk-act="unstar" data-pid="${esc(s.id)}">✕</button>
          </div>
        </div>`;
    }).join('');
  }

  // ==================== DRILL TABS ROUTING ====================
  const DRILL_MODE_IDS = ['srs', 'daily', 'dictation', 'recorder', 'yen', 'blind', 'gauntlet'];
  function activateDrillMode(mode) {
    document.querySelectorAll('.drill-tab-btn').forEach(b => b.classList.toggle('on', b.dataset.mode === mode));
    DRILL_MODE_IDS.forEach(m => {
      document.getElementById('drill-' + m)?.classList.toggle('hidden', m !== mode);
    });
    if (mode === 'srs') renderSrsSummary();
    if (mode === 'daily') renderDailyPanel();
    if (mode === 'recorder') { renderRecorderSentenceSelect(); renderRecorderCard(); }
  }
  function wireDrillTabsV3() {
    document.querySelectorAll('.drill-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        app.audio.playSFX('click');
        activateDrillMode(btn.dataset.mode);
      });
    });
  }

  // ==================== DRILL 1: SRS SENTENCE CARDS ====================
  function renderSrsSummary() {
    const info = document.getElementById('srs-queue-info');
    if (!info) return;
    const q = core.getSrsQueue({ reviewAll: srsReviewAll });
    info.textContent = `到期複習：${q.due.length} 句 ｜ 含未學／學習中詞新句：${q.fresh.length} 句${srsReviewAll ? ` ｜ 未到期：${q.upcoming.length} 句` : ''}`;
  }

  function startSrsSession() {
    const q = core.getSrsQueue({ reviewAll: srsReviewAll });
    srsQueueItems = q.queue;
    srsCurrentIdx = 0;
    srsRevealed = false;
    const arena = document.getElementById('srs-arena');
    arena?.classList.remove('hidden');
    renderSrsCard();
    scrollTargetIntoView(arena);
  }

  function renderSrsCard() {
    const arena = document.getElementById('srs-arena');
    if (!arena) return;
    const item = srsQueueItems[srsCurrentIdx];
    if (!item) {
      arena.innerHTML = `<div class="srs-card"><h3>🎉 今輪 SRS 隊列已全部清空！</h3><p style="font-weight:700; color:#444;">含未學／學習中詞嘅句子暫時冇到期卡。想再練可以開啟「全部複習」。</p></div>`;
      return;
    }
    const s = core.findSentenceById(item.sentence.id) || item.sentence;
    const disp = core.getSentenceDisplay(s);
    const analysis = core.analyzeSentenceWords(s);
    const card = app.getState().srsCards[s.id] || null;
    const hasNew = analysis.unknownCount > 0;

    // Render DOM FIRST before playing audio!
    arena.innerHTML = `
      <div style="display:flex; justify-content:space-between; font-weight:900; font-size:0.85rem; flex-wrap:wrap; gap:6px;">
        <span>進度：${srsCurrentIdx + 1} / ${srsQueueItems.length}</span>
        <span>${hasNew ? `🆕 含 ${analysis.unknownCount} 個新詞（連上下文一齊學）` : (analysis.learningCount > 0 ? `🟡 含 ${analysis.learningCount} 個學習中詞` : '✅ 全部詞已識（複習模式）')}</span>
      </div>
      <div class="srs-card">
        <div class="phrase-badges" style="justify-content:center; margin-bottom:10px;">
          ${s.isMined ? `<span class="v3-badge mined">⛏️ ${esc(s.packName)}</span>` : ''}
          ${disp.isCasual ? `<span class="v3-badge casual">隨意形</span>` : (disp.usedFallback ? `<span class="v3-badge fallback">照出禮貌形</span>` : '')}
        </div>
        <div class="jp-text" style="font-size:1.75rem; font-weight:900;">${esc(disp.jp)}</div>
        <div class="phrase-furi" style="margin-top:4px;">${esc(disp.furi)}</div>
        <div class="phrase-romaji romaji-text">${esc(disp.romaji)}</div>
        ${s.pitch ? `<div class="phrase-badges pitch-hint" style="justify-content:center; margin-top:6px;"><span class="v3-badge pitch">音高: ${esc(s.pitch)}</span></div>` : ''}
        <div style="margin-top:12px; display:flex; gap:8px; justify-content:center; flex-wrap:wrap;">
          <button type="button" class="jojo-btn btn-cyan" id="srs-play-btn">🔊 播音</button>
          <button type="button" class="jojo-btn btn-white" id="srs-slow-btn">🐢 慢速</button>
          <button type="button" class="jojo-btn btn-white" id="srs-open-bd">🔍 拆解・循環聽</button>
        </div>
        ${!srsRevealed ? `
          <div style="margin-top:16px;">
            <button type="button" class="jojo-btn btn-gold" id="srs-reveal-btn" style="font-size:1rem; padding:12px 24px;">👀 睇意思同詞彙拆解</button>
          </div>
        ` : `
          <div style="margin-top:16px; border-top:3px dashed #ccc; padding-top:12px;">
            <div class="phrase-meaning" style="font-size:1.1rem;">${esc(s.zh)}</div>
            ${s.tip ? `<div class="tactical-tip" style="text-align:left; margin-top:8px;">${esc(s.tip)}</div>` : ''}
            <div class="word-chip-strip" style="justify-content:center; margin-top:10px;">
              ${(s.words || []).map(w => {
                const wst = core.getWordStatus(w.japanese);
                return `<button type="button" class="word-mini-chip status-${wst}" data-srs-word="${esc(w.japanese)}">${esc(w.japanese)}｜${esc(w.cantonese)}</button>`;
              }).join('')}
            </div>
            <div style="margin-top:10px;">
              <button type="button" class="mini-btn done active" id="srs-all-known-btn">✅ 全句詞標記已識</button>
            </div>
            <div class="srs-rating-grid">
              <button type="button" class="srs-rate-btn srs-rate-again" data-srs-rate="again">忘記 (${core.formatIntervalLabel(core.previewNextInterval(card, 'again'))})</button>
              <button type="button" class="srs-rate-btn srs-rate-hard" data-srs-rate="hard">有啲難 (${core.formatIntervalLabel(core.previewNextInterval(card, 'hard'))})</button>
              <button type="button" class="srs-rate-btn srs-rate-good" data-srs-rate="good">記得 (${core.formatIntervalLabel(core.previewNextInterval(card, 'good'))})</button>
              <button type="button" class="srs-rate-btn srs-rate-easy" data-srs-rate="easy">好熟 (${core.formatIntervalLabel(core.previewNextInterval(card, 'easy'))})</button>
            </div>
          </div>
        `}
      </div>
    `;

    document.getElementById('srs-play-btn')?.addEventListener('click', () => safeSpeak(disp.jp));
    document.getElementById('srs-slow-btn')?.addEventListener('click', () => safeSpeak(disp.jp, { rate: 0.75 }));
    document.getElementById('srs-open-bd')?.addEventListener('click', () => openBreakdownModal(s.id));
    document.getElementById('srs-reveal-btn')?.addEventListener('click', () => {
      srsRevealed = true;
      app.audio.playSFX('click');
      renderSrsCard();
    });
    document.getElementById('srs-all-known-btn')?.addEventListener('click', () => {
      core.markSentenceWordsKnown(s);
      app.audio.playSFX('win');
      app.showToast('✅ 已將全句詞標為已識');
      renderSrsCard();
    });
    arena.querySelectorAll('[data-srs-word]').forEach(b => {
      b.addEventListener('click', () => {
        const next = core.toggleWordKnown(b.dataset.srsWord);
        app.audio.playSFX(next === 'known' ? 'win' : 'click');
        renderSrsCard();
      });
    });
    arena.querySelectorAll('[data-srs-rate]').forEach(b => {
      b.addEventListener('click', () => {
        const rating = b.dataset.srsRate;
        const updated = core.rateSrsCard(s.id, rating);
        app.audio.playSFX(rating === 'again' ? 'wrong' : 'win');
        if (updated) {
          app.showToast(rating === 'again' ? '🟡 已縮短間隔，詞彙降返「學習中」' : `✅ 下次複習：${core.formatIntervalLabel(updated.intervalDays)}`);
        }
        srsCurrentIdx++;
        srsRevealed = false;
        renderSrsSummary();
        renderSrsCard();
      });
    });

    if (!srsRevealed) {
      safeSpeak(disp.jp);
    }
  }

  function wireSrsDrill() {
    document.getElementById('srs-review-all-btn')?.addEventListener('click', function () {
      srsReviewAll = !srsReviewAll;
      this.classList.toggle('magenta-on', srsReviewAll);
      this.textContent = `全部複習: ${srsReviewAll ? '開（包含已識晒）' : '關（只練未識／學習中）'}`;
      app.audio.playSFX('click');
      renderSrsSummary();
    });
    document.getElementById('srs-start-btn')?.addEventListener('click', startSrsSession);
  }

  // ==================== DRILL 2: DAILY 15-MIN MAINTENANCE & 3-MIN QUICK TASK ====================
  function renderDailyPanel() {
    const dt = core.ensureTodayTraining();
    if (!dt) return;
    const segs = [
      { key: 'srsSec', title: '1. SRS 句子卡', target: 300, mode: 'srs', desc: '先過今日到期卡同新詞句' },
      { key: 'shadowSec', title: '2. 錄音 Shadowing', target: 300, mode: 'recorder', desc: '跟住原音錄低自己把聲對比' },
      { key: 'listenSec', title: '3. 聽力理解', target: 300, mode: 'dictation', desc: '盲聽揀意思／逐詞砌句' }
    ];
    const grid = document.getElementById('daily-segments-grid');
    if (grid) {
      grid.innerHTML = segs.map(seg => {
        const used = dt[seg.key] || 0;
        const remain = Math.max(0, seg.target - used);
        const pct = Math.min(100, Math.round((used / seg.target) * 100));
        const running = dailyActiveSeg === seg.key;
        const done = used >= seg.target;
        return `
          <div class="daily-seg-card ${running ? 'running' : (done ? 'completed' : '')}">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <strong>${seg.title}</strong>
              <span class="v3-badge ${done ? 'known' : 'learning'}">${done ? '✅ 完成' : `${pct}%`}</span>
            </div>
            <div style="font-size:0.78rem; color:#444;">${seg.desc}</div>
            <div class="daily-timer-big">${formatMMSS(remain)}</div>
            <div style="font-size:0.75rem; font-weight:700; color:#555;">今日已用：${formatMMSS(used)} / 05:00</div>
            <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <button type="button" class="mini-btn ${running ? 'shadow' : 'play'}" data-daily-toggle="${seg.key}">${running ? '⏸️ 暫停' : '▶️ 開始計時'}</button>
              <button type="button" class="mini-btn breakdown" data-daily-jump="${seg.mode}">前往練習 ➔</button>
            </div>
          </div>`;
      }).join('');

      grid.querySelectorAll('[data-daily-toggle]').forEach(b => {
        b.addEventListener('click', () => {
          const k = b.dataset.dailyToggle;
          if (dailyActiveSeg === k) {
            clearInterval(dailyTimerInt);
            dailyActiveSeg = null;
          } else {
            clearInterval(dailyTimerInt);
            dailyActiveSeg = k;
            dailyTimerInt = setInterval(() => {
              core.addDailyTrainingSeconds(k, 1);
              renderDailyPanel();
              renderHQV3();
            }, 1000);
          }
          app.audio.playSFX('click');
          renderDailyPanel();
        });
      });
      grid.querySelectorAll('[data-daily-jump]').forEach(b => {
        b.addEventListener('click', () => {
          activateDrillMode(b.dataset.dailyJump);
          scrollTargetIntoView('drill-' + b.dataset.dailyJump);
        });
      });
    }

    const totUsed = (dt.srsSec || 0) + (dt.shadowSec || 0) + (dt.listenSec || 0);
    const totEl = document.getElementById('daily-total-summary');
    if (totEl) {
      totEl.textContent = `今日維持進度：已用 ${formatMMSS(totUsed)} / 15:00（${Math.min(100, Math.round((totUsed / 900) * 100))}%）`;
    }
    const q3Badge = document.getElementById('quick3-status-badge');
    if (q3Badge) {
      q3Badge.textContent = dt.quick3Done ? '✅ 今日已完成 3 分鐘任務' : '⏳ 今日未完成';
      q3Badge.className = 'v3-badge ' + (dt.quick3Done ? 'known' : 'learning');
    }
  }

  function startQuick3() {
    clearInterval(quick3TimerInt);
    quick3Queue = core.getQuick3Sentences();
    quick3Idx = 0;
    quick3RemainingSec = 180;
    quick3Active = true;
    const arena = document.getElementById('quick3-arena');
    arena?.classList.remove('hidden');
    renderQuick3Card();
    scrollTargetIntoView(arena);
    quick3TimerInt = setInterval(() => {
      if (!quick3Active) { clearInterval(quick3TimerInt); return; }
      quick3RemainingSec = Math.max(0, quick3RemainingSec - 1);
      const tEl = document.getElementById('q3-timer');
      if (tEl) tEl.textContent = formatMMSS(quick3RemainingSec);
      if (quick3RemainingSec <= 0) {
        clearInterval(quick3TimerInt);
        app.showToast('⏱️ 3 分鐘夠鐘！繼續完成埋剩低嗰幾句就掂。');
      }
    }, 1000);
  }

  function renderQuick3Card() {
    const arena = document.getElementById('quick3-arena');
    if (!arena) return;
    const s = quick3Queue[quick3Idx];
    if (!s) {
      clearInterval(quick3TimerInt);
      quick3Active = false;
      const dt = core.ensureTodayTraining();
      dt.quick3Done = true;
      core.recordDailyActivity(true);
      app.addXP(30, 'listening', 8);
      app.saveState(true);
      app.audio.playSFX('win');
      arena.innerHTML = `<div class="ok-box" style="text-align:center;">🎉 今日 3 分鐘必操任務完成！(+30 XP) 連續學習日數已更新！</div>`;
      renderDailyPanel();
      renderHQV3();
      return;
    }
    const d = core.getSentenceDisplay(s);
    arena.innerHTML = `
      <div class="srs-card" style="background:#fff9db;">
        <div style="display:flex; justify-content:space-between; font-weight:900; margin-bottom:8px;">
          <span>句數：${quick3Idx + 1} / ${quick3Queue.length}</span>
          <span>⏱️ <span id="q3-timer" style="color:var(--jojo-magenta);">${formatMMSS(quick3RemainingSec)}</span></span>
        </div>
        <div class="jp-text" style="font-size:1.5rem; font-weight:900;">${esc(d.jp)}</div>
        <div class="phrase-furi">${esc(d.furi)}</div>
        <div class="phrase-romaji romaji-text">${esc(d.romaji)}</div>
        <div class="phrase-meaning">${esc(s.zh)}</div>
        <div class="word-chip-strip" style="justify-content:center; margin:10px 0;">
          ${(s.words || []).map(w => {
            const wst = core.getWordStatus(w.japanese);
            return `<button type="button" class="word-mini-chip status-${wst}" data-q3-word="${esc(w.japanese)}">${esc(w.japanese)}｜${esc(w.cantonese)}</button>`;
          }).join('')}
        </div>
        <div style="display:flex; gap:8px; justify-content:center; flex-wrap:wrap; margin-top:10px;">
          <button type="button" class="jojo-btn btn-cyan" id="q3-play">🔊 播放</button>
          <button type="button" class="jojo-btn btn-white" id="q3-slow">🐢 慢速</button>
          <button type="button" class="jojo-btn btn-gold" id="q3-next">${quick3Idx < quick3Queue.length - 1 ? '下一句 ➔' : '✅ 完成今日 3 分鐘！'}</button>
        </div>
      </div>
    `;
    document.getElementById('q3-play')?.addEventListener('click', () => safeSpeak(d.jp));
    document.getElementById('q3-slow')?.addEventListener('click', () => safeSpeak(d.jp, { rate: 0.75 }));
    document.getElementById('q3-next')?.addEventListener('click', () => {
      quick3Idx++;
      app.audio.playSFX('click');
      renderQuick3Card();
    });
    arena.querySelectorAll('[data-q3-word]').forEach(b => {
      b.addEventListener('click', () => {
        core.toggleWordKnown(b.dataset.q3Word);
        renderQuick3Card();
      });
    });
    safeSpeak(d.jp);
  }

  function wireDailyTraining() {
    document.getElementById('btn-start-quick3')?.addEventListener('click', startQuick3);
    document.getElementById('btn-daily-reset-timer')?.addEventListener('click', () => {
      clearInterval(dailyTimerInt);
      dailyActiveSeg = null;
      const dt = core.ensureTodayTraining();
      dt.srsSec = 0; dt.shadowSec = 0; dt.listenSec = 0;
      app.saveState(true);
      renderDailyPanel();
      app.showToast('已重置今日計時器');
    });
  }

  // ==================== DRILL 3: DICTATION (聴寫模式) ====================
  function startDictation(specificSentenceId) {
    dictRound = 0;
    dictScore = 0;
    const arena = document.getElementById('dictation-arena');
    arena?.classList.remove('hidden');
    nextDictationQ(specificSentenceId || null);
    scrollTargetIntoView(arena);
  }

  function nextDictationQ(specificSentenceId) {
    const all = core.getAllSentences({ includeUnqueuedMined: false });
    if (all.length === 0) return;
    dictRound++;
    dictAnswered = false;
    dictPickedIdx = [];

    if (specificSentenceId) {
      dictCurSentence = core.findSentenceById(specificSentenceId);
    } else {
      const q = core.getSrsQueue({ reviewAll: false }).queue;
      const basePool = q.length > 0 ? q.map(x => x.sentence) : all;
      const multiPool = dictMode === 'assemble' ? basePool.filter(s => (s.words || []).length >= 2) : basePool;
      const pool = multiPool.length > 0 ? multiPool : basePool;
      dictCurSentence = pool[Math.floor(Math.random() * pool.length)];
    }
    if (!dictCurSentence) return;

    const disp = core.getSentenceDisplay(dictCurSentence);

    if (dictMode === 'meaning') {
      const opts = [dictCurSentence];
      const shuffledPool = [...all].sort(() => Math.random() - 0.5);
      for (const cand of shuffledPool) {
        if (opts.length >= 4) break;
        if (!opts.some(o => o.id === cand.id)) opts.push(cand);
      }
      dictChoices = opts.sort(() => Math.random() - 0.5);
    } else {
      dictTiles = (dictCurSentence.words || []).map((w, idx) => ({ w, idx }))
        .sort(() => Math.random() - 0.5);
    }

    renderDictationQ(disp);
    // Speak AFTER DOM rendered!
    safeSpeak(disp.jp);
  }

  function renderDictationQ(disp) {
    const arena = document.getElementById('dictation-arena');
    if (!arena || !dictCurSentence) return;
    const d = disp || core.getSentenceDisplay(dictCurSentence);

    let interactionHtml = '';
    if (dictMode === 'meaning') {
      interactionHtml = `
        <div class="grid-2" id="dict-meaning-grid">
          ${dictChoices.map((o, i) => `
            <button type="button" class="jojo-btn btn-white" style="padding:14px; font-size:0.95rem;" data-dict-choice="${i}">${esc(o.zh)}</button>
          `).join('')}
        </div>`;
    } else {
      const pickedWords = dictPickedIdx.map((ti, pos) =>
        `<button type="button" class="word-tile-btn picked" data-dict-unpick="${pos}">${esc(dictTiles[ti].w.japanese)}</button>`
      ).join('');
      const bankHtml = dictTiles.map((t, ti) =>
        `<button type="button" class="word-tile-btn" data-dict-pick="${ti}" ${dictPickedIdx.includes(ti) ? 'disabled' : ''}>${esc(t.w.japanese)}</button>`
      ).join('');
      interactionHtml = `
        <div style="font-size:0.84rem; font-weight:900; margin-bottom:6px;">聽完之後，按順序撳下面詞塊砌返成句（${dictPickedIdx.length} / ${dictTiles.length}）：</div>
        <div class="assemble-zone" id="dict-assemble-zone">${pickedWords || '<span style="color:#888; font-weight:700;">撳下面詞塊砌句…</span>'}</div>
        <div class="assemble-bank" id="dict-assemble-bank">${bankHtml}</div>
        <div style="display:flex; gap:8px; justify-content:center; flex-wrap:wrap;">
          <button type="button" class="jojo-btn btn-white" id="dict-clear-tiles">↺ 清空重砌</button>
          <button type="button" class="jojo-btn btn-gold" id="dict-submit-tiles">✅ 提交答案</button>
        </div>`;
    }

    arena.innerHTML = `
      <div style="display:flex; justify-content:space-between; font-weight:900; font-size:0.86rem; margin-bottom:8px;">
        <span>題號：#${dictRound} ｜ 得分：${dictScore}</span>
        <span>${dictMode === 'meaning' ? '揀廣東話意思' : '逐詞砌返成句'}</span>
      </div>
      <div class="dossier-box">
        <div style="font-size:0.78rem; color:var(--jojo-cyan); font-weight:900;">🎧 聽寫模式 // 先播音・隱藏日文</div>
        <div style="display:flex; gap:8px; justify-content:center; margin-top:10px; flex-wrap:wrap;">
          <button type="button" class="jojo-btn btn-gold" id="dict-replay">🔊 重播</button>
          <button type="button" class="jojo-btn btn-cyan" id="dict-slow">🐢 0.75x 慢速</button>
        </div>
        ${dictAnswered ? '' : `<div class="redacted-bar">████████ [答完先顯示日文同拆解] ████████</div>`}
      </div>
      <div id="dict-interaction">${interactionHtml}</div>
      <div id="dict-result-area" class="hidden" style="margin-top:12px;"></div>
    `;

    document.getElementById('dict-replay')?.addEventListener('click', () => safeSpeak(d.jp));
    document.getElementById('dict-slow')?.addEventListener('click', () => safeSpeak(d.jp, { rate: 0.75 }));

    if (dictMode === 'meaning') {
      arena.querySelectorAll('[data-dict-choice]').forEach(btn => {
        btn.addEventListener('click', () => {
          if (dictAnswered) return;
          const chosen = dictChoices[Number(btn.dataset.dictChoice)];
          const ok = chosen.id === dictCurSentence.id;
          arena.querySelectorAll('[data-dict-choice]').forEach(b => b.disabled = true);
          btn.style.background = ok ? '#dcfce7' : '#fee2e2';
          finishDictationAnswer(ok, d);
        });
      });
    } else {
      arena.querySelectorAll('[data-dict-pick]').forEach(btn => {
        btn.addEventListener('click', () => {
          if (dictAnswered) return;
          const ti = Number(btn.dataset.dictPick);
          if (!dictPickedIdx.includes(ti)) dictPickedIdx.push(ti);
          renderDictationQ(d);
        });
      });
      arena.querySelectorAll('[data-dict-unpick]').forEach(btn => {
        btn.addEventListener('click', () => {
          if (dictAnswered) return;
          dictPickedIdx.splice(Number(btn.dataset.dictUnpick), 1);
          renderDictationQ(d);
        });
      });
      document.getElementById('dict-clear-tiles')?.addEventListener('click', () => {
        dictPickedIdx = [];
        renderDictationQ(d);
      });
      document.getElementById('dict-submit-tiles')?.addEventListener('click', () => {
        if (dictAnswered) return;
        const userStr = dictPickedIdx.map(ti => dictTiles[ti].w.japanese).join('');
        const targetStr = (dictCurSentence.words || []).map(w => w.japanese).join('');
        const ok = userStr === targetStr;
        finishDictationAnswer(ok, d);
      });
    }
  }

  function finishDictationAnswer(ok, disp) {
    dictAnswered = true;
    const resEl = document.getElementById('dict-result-area');
    const st = app.getState();
    let downgradedCount = 0;

    if (ok) {
      dictScore += 15;
      app.audio.playSFX('win');
      app.addXP(15, 'listening', 5);
      if (dictScore > (st.drillRecords.dictationBestScore || 0)) {
        st.drillRecords.dictationBestScore = dictScore;
        app.saveState(true);
      }
    } else {
      app.audio.playSFX('wrong');
      downgradedCount = core.downgradeWordsToLearning(dictCurSentence.words);
    }

    const wordsHtml = (dictCurSentence.words || []).map(w => {
      const wst = core.getWordStatus(w.japanese);
      return `<button type="button" class="word-mini-chip status-${wst}" data-dict-wt="${esc(w.japanese)}">${esc(w.japanese)} (${esc(w.kana)}) — ${esc(w.cantonese)}</button>`;
    }).join('');

    if (resEl) {
      resEl.classList.remove('hidden');
      resEl.innerHTML = `
        <div class="${ok ? 'ok-box' : 'error-box'}">
          ${ok
            ? `✅ 答啱！(+15 XP)`
            : `❌ 答錯咗！呢句嘅詞彙已自動降返做「學習中」（${downgradedCount} 個詞更新），等陣會優先再出。`}
          <div class="jp-text" style="font-size:1.25rem; margin-top:8px; color:#000;">${esc(disp.jp)}</div>
          <div class="phrase-furi">${esc(disp.furi)}</div>
          <div class="phrase-romaji romaji-text">${esc(disp.romaji)}</div>
          <div style="margin-top:4px; color:#000;">意思：${esc(dictCurSentence.zh)}</div>
          <div class="word-chip-strip" style="margin-top:8px;">${wordsHtml}</div>
          <div style="margin-top:10px; display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="jojo-btn btn-gold" id="dict-next-btn">下一題 ➔</button>
            <button type="button" class="jojo-btn btn-white" id="dict-open-bd">🔍 開拆解・循環聽</button>
          </div>
        </div>
      `;
      resEl.querySelectorAll('[data-dict-wt]').forEach(b => {
        b.addEventListener('click', () => {
          core.toggleWordKnown(b.dataset.dictWt);
          const wst = core.getWordStatus(b.dataset.dictWt);
          b.className = `word-mini-chip status-${wst}`;
        });
      });
      document.getElementById('dict-next-btn')?.addEventListener('click', () => nextDictationQ(null));
      document.getElementById('dict-open-bd')?.addEventListener('click', () => openBreakdownModal(dictCurSentence.id));
    }
    const red = document.querySelector('#dictation-arena .redacted-bar');
    if (red) red.classList.add('hidden');
  }

  function wireDictationDrill() {
    document.querySelectorAll('[data-dict-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        dictMode = btn.dataset.dictMode;
        document.querySelectorAll('[data-dict-mode]').forEach(b => b.classList.toggle('on', b === btn));
        app.audio.playSFX('click');
      });
    });
    document.getElementById('dict-start-btn')?.addEventListener('click', () => startDictation(null));
  }

  // ==================== DRILL 4: RECORDING SHADOWING COMPARATOR ====================
  function renderRecorderSentenceSelect() {
    const sel = document.getElementById('rec-sentence-select');
    if (!sel) return;
    const all = core.getAllSentences({ includeUnqueuedMined: false });
    if (!recSentenceId || !all.some(s => s.id === recSentenceId)) {
      recSentenceId = all[0] ? all[0].id : null;
    }
    sel.innerHTML = all.map(s =>
      `<option value="${esc(s.id)}" ${s.id === recSentenceId ? 'selected' : ''}>${s.isMined ? '⛏️ ' : ''}${esc(s.jp)} — ${esc(s.zh)}</option>`
    ).join('');
  }

  function renderRecorderCard() {
    const sent = core.findSentenceById(recSentenceId);
    if (!sent) return;
    const d = core.getSentenceDisplay(sent);
    document.getElementById('rec-jp').textContent = d.jp;
    document.getElementById('rec-furi').textContent = d.furi;
    document.getElementById('rec-romaji').textContent = d.romaji;
    document.getElementById('rec-zh').textContent = sent.zh;

    const btnRec = document.getElementById('rec-toggle-btn');
    if (btnRec) {
      btnRec.innerHTML = recIsRecording
        ? `<span class="rec-dot"></span> 停止錄音`
        : `🎙️ 開始錄音`;
      btnRec.classList.toggle('btn-magenta', recIsRecording);
      btnRec.classList.toggle('btn-gold', !recIsRecording);
    }
    const statusBox = document.getElementById('rec-status-box');
    if (statusBox) {
      statusBox.className = recStatusType === 'error' ? 'error-box' : (recStatusType === 'ok' ? 'ok-box' : 'warn-box');
      statusBox.textContent = recStatusMsg;
    }
    const audioEl = document.getElementById('rec-user-audio');
    if (audioEl) {
      if (recLastUrl) {
        audioEl.src = recLastUrl;
        audioEl.classList.remove('hidden');
      } else {
        audioEl.classList.add('hidden');
      }
    }
    const playUserBtn = document.getElementById('rec-play-user');
    const compBtn = document.getElementById('rec-compare-btn');
    if (playUserBtn) playUserBtn.disabled = !recLastUrl;
    if (compBtn) compBtn.disabled = !recLastUrl || recCompareActive;
  }

  function wireRecorderDrill() {
    document.getElementById('rec-sentence-select')?.addEventListener('change', e => {
      recSentenceId = e.target.value;
      renderRecorderCard();
    });
    document.getElementById('rec-play-native')?.addEventListener('click', () => {
      const s = core.findSentenceById(recSentenceId);
      if (s) safeSpeak(core.getSentenceDisplay(s).jp);
    });
    document.getElementById('rec-toggle-btn')?.addEventListener('click', async () => {
      if (!recIsRecording) {
        recStatusMsg = '請求咪高峰權限中…';
        recStatusType = 'info';
        renderRecorderCard();
        const res = await recorder.start();
        if (!res.ok) {
          recIsRecording = false;
          recStatusMsg = '⚠️ ' + res.error;
          recStatusType = 'error';
          renderRecorderCard();
          return;
        }
        recIsRecording = true;
        recStatusMsg = '🔴 錄音中（只存呢部裝置，唔會上傳）… 讀完撳「停止錄音」。';
        recStatusType = 'info';
        renderRecorderCard();
      } else {
        const res = await recorder.stop();
        recIsRecording = false;
        if (!res.ok) {
          recStatusMsg = '⚠️ ' + res.error;
          recStatusType = 'error';
        } else {
          recLastUrl = res.url;
          recStatusMsg = '✅ 錄音完成！只存喺本機裝置記憶體。你可以按「播放我把聲」或者「對比播放（原音→你）」。';
          recStatusType = 'ok';
          app.addXP(10, 'shadowing', 4);
          core.recordDailyActivity(true);
        }
        renderRecorderCard();
      }
    });
    document.getElementById('rec-play-user')?.addEventListener('click', () => {
      const audioEl = document.getElementById('rec-user-audio');
      if (audioEl && recLastUrl) {
        audioEl.currentTime = 0;
        audioEl.play().catch(() => {
          recStatusMsg = '⚠️ 瀏覽器阻擋播放，請直接撳下面播放器嘅 ▶️。';
          recStatusType = 'error';
          renderRecorderCard();
        });
      }
    });
    document.getElementById('rec-compare-btn')?.addEventListener('click', () => {
      const s = core.findSentenceById(recSentenceId);
      const audioEl = document.getElementById('rec-user-audio');
      if (!s || !recLastUrl || !audioEl) return;
      recCompareActive = true;
      recStatusMsg = '🎧 對比中：第 1 段 — 原音示範…';
      recStatusType = 'info';
      renderRecorderCard();
      safeSpeak(core.getSentenceDisplay(s).jp, {
        onEnd: () => {
          recStatusMsg = '🗣️ 對比中：第 2 段 — 你嘅錄音…';
          renderRecorderCard();
          audioEl.currentTime = 0;
          audioEl.onended = () => {
            recCompareActive = false;
            recStatusMsg = '✨ 對比播放完成！聽得出節奏或者重音差邊啲嗎？';
            recStatusType = 'ok';
            renderRecorderCard();
          };
          audioEl.play().catch(() => {
            recCompareActive = false;
            recStatusMsg = '⚠️ 無法自動播錄音，請手動撳播放器。';
            recStatusType = 'error';
            renderRecorderCard();
          });
        },
        onError: () => {
          recCompareActive = false;
          recStatusMsg = '⚠️ 原音播放失敗，已停止對比。';
          recStatusType = 'error';
          renderRecorderCard();
        }
      });
    });
  }

  // ==================== DRILL 5: YEN PRICE LISTENING (練聽價錢) ====================
  function generateYenPrice(tierKey) {
    const t = data.YEN_TIERS[tierKey] || data.YEN_TIERS.hundreds;
    const actualTier = tierKey === 'mixed'
      ? ['hundreds', 'thousands', 'man'][Math.floor(Math.random() * 3)]
      : tierKey;
    const spec = data.YEN_TIERS[actualTier] || t;
    const steps = Math.floor((spec.max - spec.min) / spec.step);
    return spec.min + Math.floor(Math.random() * (steps + 1)) * spec.step;
  }

  function makeYenChoices(target) {
    const set = new Set([target]);
    const deltas = target < 1000
      ? [10, -10, 100, -100, 20, -20, 50, -50]
      : (target < 10000
        ? [100, -100, 1000, -1000, 200, -200, 300, -300]
        : [1000, -1000, 5000, -5000, 10000, -10000, 500, -500]);
    let tries = 0;
    while (set.size < 4 && tries < 60) {
      tries++;
      const d = deltas[Math.floor(Math.random() * deltas.length)];
      const cand = target + d;
      if (cand >= 100 && cand <= 99900) set.add(cand);
    }
    return Array.from(set).sort(() => Math.random() - 0.5);
  }

  function startYenDrill() {
    yenRound = 0;
    yenScore = 0;
    const arena = document.getElementById('yen-arena');
    arena?.classList.remove('hidden');
    nextYenQ();
    scrollTargetIntoView(arena);
  }

  function nextYenQ() {
    yenRound++;
    yenAnswered = false;
    yenCur = generateYenPrice(yenTier);
    yenChoices = makeYenChoices(yenCur);
    const info = data.yenToJapanese(yenCur);
    const arena = document.getElementById('yen-arena');
    if (!arena) return;

    // Render DOM FIRST before speaking!
    arena.innerHTML = `
      <div style="display:flex; justify-content:space-between; font-weight:900; font-size:0.86rem; margin-bottom:8px;">
        <span>題號：#${yenRound} ｜ 得分：${yenScore}</span>
        <span>難度：${esc(data.YEN_TIERS[yenTier].label)}</span>
      </div>
      <div class="yen-display-box">
        <div style="font-size:0.8rem; color:var(--jojo-cyan); font-weight:900;">💴 日圓價錢聽力 // 聽數字揀啱價錢</div>
        <div style="margin-top:10px; display:flex; gap:8px; justify-content:center; flex-wrap:wrap;">
          <button type="button" class="jojo-btn btn-gold" id="yen-replay">🔊 重播價錢</button>
          <button type="button" class="jojo-btn btn-cyan" id="yen-slow">🐢 慢速播</button>
        </div>
        <div id="yen-reveal" class="hidden" style="margin-top:12px;">
          <div class="jp-text" style="font-size:1.5rem; font-weight:900; color:var(--jojo-lime);">¥${yenCur.toLocaleString('en-US')}</div>
          <div class="phrase-furi" style="color:#fff;">${esc(info.kana)}</div>
          <div class="phrase-romaji romaji-text" style="color:#ddd;">${esc(info.romaji)}</div>
        </div>
      </div>
      <div class="grid-2" id="yen-choices-grid">
        ${yenChoices.map(val => `<button type="button" class="jojo-btn btn-white yen-choice-btn" data-yen-val="${val}">¥${val.toLocaleString('en-US')}</button>`).join('')}
      </div>
      <div id="yen-fb" class="hidden" style="margin-top:10px;"></div>
    `;

    document.getElementById('yen-replay')?.addEventListener('click', () => safeSpeak(info.kana));
    document.getElementById('yen-slow')?.addEventListener('click', () => safeSpeak(info.kana, { rate: 0.75 }));

    arena.querySelectorAll('[data-yen-val]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (yenAnswered) return;
        yenAnswered = true;
        const picked = Number(btn.dataset.yenVal);
        const ok = picked === yenCur;
        arena.querySelectorAll('[data-yen-val]').forEach(b => {
          b.disabled = true;
          if (Number(b.dataset.yenVal) === yenCur) b.style.background = '#dcfce7';
        });
        if (!ok) btn.style.background = '#fee2e2';
        document.getElementById('yen-reveal')?.classList.remove('hidden');

        if (ok) {
          yenScore += 10;
          app.audio.playSFX('win');
          app.addXP(10, 'listening', 4);
          const st = app.getState();
          if (yenScore > (st.drillRecords.yenBestScore || 0)) {
            st.drillRecords.yenBestScore = yenScore;
            app.saveState(true);
            const badge = document.getElementById('yen-best-badge');
            if (badge) badge.textContent = `🏆 最高分: ${yenScore}`;
          }
        } else {
          app.audio.playSFX('wrong');
        }
        const fb = document.getElementById('yen-fb');
        if (fb) {
          fb.classList.remove('hidden');
          fb.innerHTML = `<div class="${ok ? 'ok-box' : 'error-box'}">${ok ? '✅ 聽啱價錢！(+10 XP)' : `❌ 正確係 ¥${yenCur.toLocaleString('en-US')}（${esc(info.kana)}）`} <button type="button" class="jojo-btn btn-gold" id="yen-next-btn" style="margin-left:10px;">下一題 ➔</button></div>`;
          document.getElementById('yen-next-btn')?.addEventListener('click', nextYenQ);
        }
      });
    });

    safeSpeak(info.kana);
  }

  function wireYenDrill() {
    document.querySelectorAll('[data-yen-tier]').forEach(btn => {
      btn.addEventListener('click', () => {
        yenTier = btn.dataset.yenTier;
        document.querySelectorAll('[data-yen-tier]').forEach(b => b.classList.toggle('on', b === btn));
        app.audio.playSFX('click');
      });
    });
    document.getElementById('yen-start-btn')?.addEventListener('click', startYenDrill);
  }

  global.JoJoV3UI = {
    init,
    renderAll,
    getFilteredPhrases,
    buildPhraseCardHtml,
    openBreakdownModal,
    openBigText,
    renderMenuBuilder,
    renderHQV3,
    updateHeaderV3,
    syncSettingsModal,
    setRegister,
    scrollTargetIntoView,
    safeSpeak
  };
})(window);
