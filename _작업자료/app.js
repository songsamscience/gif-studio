/* 송쌤과학 모션랩 V__VERSION__ — 화면 본체: 장면 편집 · 화면 녹화 · 저장(GIF · MP4 · WebP) · 보내기/받기
   이 프로젝트용으로 쓴 코드입니다. */
(() => {
  'use strict';
  const VERSION = '__VERSION__';
  const UI = window.SongsamUI, link = UI.link, host = window.songsamHost || null, Media = window.MotionMedia;
  /* 도구 안에서만 쓰는 아이콘(직접 그린 선 그림) */
  Object.assign(UI.ICONS, {
    redo: 'M15 7l5 5-5 5 M20 12H10a6 6 0 0 0 0 12',
    newdoc: 'M7 3h7l4 4v14H7z M14 3v4h4 M12 11v6 M9 14h6',
    monitor: 'M3 5h18v11H3z M9 20h6 M12 16v4',
    tab: 'M3 5h18v14H3z M3 9h18 M6.5 7h.01 M9.5 7h.01',
    region: 'M4 8V4h4 M16 4h4v4 M20 16v4h-4 M8 20H4v-4 M9 9h6v6H9z',
    camera: 'M4 8h3l2-3h6l2 3h3v11H4z M12 16.5a3 3 0 1 0 0-6a3 3 0 0 0 0 6z',
    film: 'M4 5h16v14H4z M8 5v14 M16 5v14 M4 9.7h4 M4 14.3h4 M16 9.7h4 M16 14.3h4',
    timer: 'M12 21a8 8 0 1 0 0-16a8 8 0 0 0 0 16z M12 9v4l2.5 2 M10 2h4',
    crop: 'M7 3v14h14 M3 7h14v14',
    minus: 'M5 12h14',
    fit: 'M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5',
    prev: 'M15 6l-6 6 6 6',
    next: 'M9 6l6 6-6 6',
    trash: 'M5 7h14 M10 7V4h4v3 M7 7l1 13h8l1-13'
  });

  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const clamp = (x, a, b) => Math.max(a, Math.min(b, Number(x) || 0));
  const uid = () => crypto.randomUUID?.() || 'f' + Date.now() + Math.random().toString(36).slice(2);
  const clone = value => JSON.parse(JSON.stringify(value));
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  const abortError = () => new DOMException('취소', 'AbortError');
  const MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');
  const MOD = MAC ? '⌘' : 'Ctrl';
  const LIMIT = {frames: 600, side: 1280, image: 50 * 1048576, video: 500 * 1048576};
  const FORMAT = {gif: {label: 'GIF', ext: 'gif'}, mp4: {label: 'MP4', ext: 'mp4'}, webp: {label: 'WebP', ext: 'webp'}};
  const FPS_OPTIONS = [[5, '5장'], [10, '10장'], [15, '15장'], [20, '20장']];
  const TARGETS = [1, 2, 5, 10, 20];
  const FONT = 'Paperlogy,"Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Malgun Gothic",sans-serif';
  const TITLE0 = '움직이는 수업 자료';
  const TOOLS = ['images', 'record', 'tab', 'snapshot', 'frames', 'playback', 'crop', 'annotate', 'export', 'region'];   // 단축키 1~9, 0
  const names = {images: '사진·영상 넣기', record: '화면·창 녹화', tab: '브라우저 탭 녹화', snapshot: '한 장씩 찍기', frames: '장면 정리', playback: '시간·빠르기', crop: '자르기·크기', annotate: '글자·표시', export: '저장 설정', region: '화면 일부만 녹화'};
  const descriptions = {
    images: '사진 여러 장이나 영상 파일을 넣어 움직이는 자료로 만들어요.',
    record: '고른 화면이나 프로그램 창을 짧게 녹화해요.',
    tab: '열어 둔 실험 사이트의 탭을 골라 녹화해요.',
    snapshot: '공유한 화면의 필요한 곳을 한 장씩 담아요.',
    frames: '쓸 장면만 남기고 순서를 바꿔요.',
    playback: '중요한 장면은 오래 보여 주고, 전체 빠르기를 맞춰요.',
    crop: '필요한 곳만 남기고 크기를 맞춰요.',
    annotate: '장면 위에 설명 글과 화살표·네모를 넣어요.',
    export: '형식과 품질을 고르면 저장 단추 한 번으로 만들고 저장해요.',
    region: '공유한 화면에서 필요한 곳만 네모로 골라 녹화해요.'
  };
  const defaults = () => ({width: 800, height: 450, fit: 'contain', matte: '#ffffff', colors: 128, fps: 10, direction: 'forward', repeat: 'infinite', count: 3, dedupe: true,
    format: 'gif', dither: false, diff: 'exact', target: 0, vq: 'mid'});
  function loadOptions() {
    const d = defaults();
    try {
      const saved = JSON.parse(localStorage.getItem('ss.gif.options') || 'null');
      if (saved && typeof saved === 'object') for (const k of Object.keys(d)) if (k in saved) d[k] = saved[k];
    } catch {}
    d.width = Math.round(clamp(d.width, 16, LIMIT.side)); d.height = Math.round(clamp(d.height, 16, LIMIT.side));
    if (![64, 128, 256].includes(d.colors)) d.colors = 128;
    if (![5, 10, 15, 20].includes(d.fps)) d.fps = 10;
    if (!/^#[0-9a-f]{6}$/i.test(d.matte)) d.matte = '#ffffff';
    if (!['contain', 'cover'].includes(d.fit)) d.fit = 'contain';
    if (!['forward', 'reverse', 'pingpong'].includes(d.direction)) d.direction = 'forward';
    if (!['once', 'infinite', 'count'].includes(d.repeat)) d.repeat = 'infinite';
    d.count = Math.round(clamp(d.count, 2, 100)); d.dedupe = !!d.dedupe; d.dither = !!d.dither;
    if (!FORMAT[d.format]) d.format = 'gif';
    if (!['off', 'exact', 'near'].includes(d.diff)) d.diff = 'exact';
    d.target = clamp(d.target, 0, 200);
    if (!['low', 'mid', 'high'].includes(d.vq)) d.vq = 'mid';
    return d;
  }

  const sources = new Map();
  let state = {frames: [], out: loadOptions(), crop: null, title: TITLE0};
  let tool = 'images', cursor = 0, selected = new Set(), undo = [], redo = [];
  let dirty = false, busy = false, aborter = null, exporter = null, result = null;
  let playbackTimer, playing = false, playbackSequence = [], playBase = 0, playIcon = '';
  let zoom = 1, viewFit = true, paintVersion = 0;
  let captureState = {state: 'idle', mode: 'record', elapsed: 0, maxSeconds: 15}, recording = null;
  let recordSettings = {countdown: 3, maxSeconds: 15}, extractSettings = {start: 0, end: 0};
  let captureRegion = {x: 0, y: 0, w: 1, h: 1}, recordingRegion = null, regionPointer = null;
  let direct = null;   // 설치판에서 「화면에서 바로 고르기」를 하는 중인지
  let regionConfirmed = false, confirmedRegion = null, confirmedSourceSize = null, regionPreviewRequest = null;
  let overlayDraft = null, pointerDraft = null, sizeLock = true, targetCustom = false, linkReady = false, lastTitleKey = '';
  const annoForm = {kind: 'text', scope: 'current', text: '', color: '#17181c', textSize: 32, lineSize: 4, x: null, y: null, w: null, h: null};
  const seenHandoffs = new Set();
  targetCustom = state.out.target > 0 && !TARGETS.includes(state.out.target);

  const captureSupported = window.isSecureContext && !!navigator.mediaDevices?.getDisplayMedia;
  const recordSupported = captureSupported && typeof MediaRecorder !== 'undefined';
  const activeFrame = () => state.frames[cursor];
  const count = () => state.frames.length;
  const captureActive = () => ['selecting', 'ready', 'countdown', 'recording', 'paused', 'stopping', 'snapshot'].includes(captureState.state);
  const locked = () => busy || ['selecting', 'countdown', 'recording', 'paused', 'stopping'].includes(captureState.state);
  const narrow = () => matchMedia('(max-width:860px)').matches;
  const time = ms => (ms / 1000).toLocaleString('ko-KR', {maximumFractionDigits: 2}) + ' 초';
  const sizeParts = n => n < 1048576 ? [(n / 1024).toFixed(1), 'KB'] : [(n / 1048576).toFixed(2), 'MB'];
  const bytes = n => sizeParts(n).join(' ');
  const selectedFrames = () => state.frames.filter(f => selected.has(f.id));
  const frameSequence = () => {
    let list = [...state.frames];
    if (state.out.direction === 'reverse') list.reverse();
    if (state.out.direction === 'pingpong' && list.length > 2) list = list.concat(list.slice(1, -1).reverse());
    return list;
  };
  const totalTime = () => frameSequence().reduce((sum, f) => sum + f.delay, 0);
  const isVideoFile = file => /^video\//.test(file.type) || /\.(mp4|m4v|mov|webm|mkv)$/i.test(file.name || '');
  const isImageFile = file => /^image\/(png|jpeg|webp|gif|apng)$/.test(file.type) || /\.(png|jpe?g|webp|gif|apng)$/i.test(file.name || '');
  function cropPixels() {
    const {width: w, height: h} = state.out, c = state.crop || {x: 0, y: 0, w: 1, h: 1};
    const x = Math.round(c.x * w), y = Math.round(c.y * h);
    return {x, y, w: Math.max(1, Math.min(w - x, Math.round(c.w * w))), h: Math.max(1, Math.min(h - y, Math.round(c.h * h)))};
  }
  /* 알림은 한 번에 둘까지만 쌓는다(결과 단추를 덮지 않게). 단추가 달린 알림은 스스로 사라질 때까지 둔다. */
  function toast(message, type) {
    UI.toast(message, type ? {type} : undefined);
    const old = [...document.querySelectorAll('.ss-toasts .ss-toast')].slice(0, -2);
    for (const el of old) if (!el.querySelector('button')) el.remove();
  }
  function persist() { try { localStorage.setItem('ss.gif.options', JSON.stringify(state.out)); } catch {} }
  function releaseResult() { if (result) { URL.revokeObjectURL(result.url); result = null; } $('resultPanel').hidden = true; $('resultPanel').replaceChildren(); }
  function collectSources() {
    const keep = new Set(state.frames.map(f => f.source));
    for (const hist of [...undo, ...redo]) for (const f of hist.frames) keep.add(f.source);
    for (const [id, src] of sources) if (!keep.has(id)) { URL.revokeObjectURL(src.url); URL.revokeObjectURL(src.thumb); sources.delete(id); }
  }
  const snapshot = () => clone(state);
  function commit(fn, message) {
    if (locked()) { toast('하던 일을 마친 뒤 고쳐 주세요.'); return; }
    stopPlayback(); undo.push(snapshot()); if (undo.length > 50) undo.shift(); redo = [];
    fn(); dirty = true; releaseResult(); persist();
    cursor = clamp(cursor, 0, Math.max(0, count() - 1));
    selected = new Set([...selected].filter(id => state.frames.some(f => f.id === id)));
    if (!selected.size && activeFrame()) selected.add(activeFrame().id);
    collectSources(); render(); if (message) toast(message);
  }
  function restore(direction) {
    if (locked()) return;
    const from = direction === 'undo' ? undo : redo, to = direction === 'undo' ? redo : undo;
    if (!from.length) return;
    stopPlayback(); to.push(snapshot()); state = from.pop();
    cursor = clamp(cursor, 0, Math.max(0, count() - 1)); selected = new Set(activeFrame() ? [activeFrame().id] : []);
    dirty = true; overlayDraft = null; releaseResult(); persist(); collectSources(); render();
  }
  function setTool(next, force = false, byUser = false) {
    if (!names[next]) return;
    if (busy && !force) return;
    if (captureActive() && next !== tool && !force) { toast('지금 도구에서 화면 공유를 끝낸 뒤 다른 도구를 골라 주세요.'); return; }
    if (overlayDraft) applyDraft();
    tool = next;
    document.querySelectorAll('#rail [data-tool]').forEach(b => { if (b.dataset.tool === tool) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    document.documentElement.removeAttribute('data-ss-open');
    renderSettings(); renderStatus(); renderCanvas();
    if (byUser && narrow()) $('panel').scrollIntoView({behavior: 'smooth', block: 'start'});
  }
  function setCurrent(index, multi = false, range = false) {
    stopPlayback(); const f = state.frames[index]; if (!f) return;
    if (range) { const start = Math.min(cursor, index), end = Math.max(cursor, index); selected = new Set(state.frames.slice(start, end + 1).map(x => x.id)); }
    else if (multi) { if (selected.has(f.id) && selected.size > 1) selected.delete(f.id); else selected.add(f.id); }
    else selected = new Set([f.id]);
    cursor = index; renderTimeline(); renderStatus(); renderSettings(); renderCanvas();
  }

  /* ── 화면 그리기 ───────────────────────────────────────────────────── */
  function renderStatus() {
    const c = cropPixels(), n = count(), lock = locked(), cap = captureActive(), fmt = FORMAT[state.out.format].label;
    $('barCtx').innerHTML = `<b>${esc(state.title)}</b>` + (n ? ` · 장면 ${n}장 · ${time(totalTime())} · ${c.w} × ${c.h} px` : '');
    $('frameSummary').textContent = n ? `${cursor + 1} / ${n} 장면 · ${time(activeFrame()?.delay || 0)}` : '장면이 아직 없어요';
    $('makeLabel').textContent = fmt + ' 저장';
    const make = $('makeGif');
    make.disabled = lock || !n || cap;
    make.title = !n ? '사진이나 녹화한 장면을 먼저 넣어 주세요.' : cap ? '화면 공유를 끝낸 뒤 저장할 수 있어요.' : `${fmt} 만들어 바로 저장 (${MOD}+Enter)`;
    $('undo').disabled = lock || !undo.length; $('redo').disabled = lock || !redo.length;
    $('newProject').disabled = lock; $('sendButton').disabled = lock || !n || cap;
    $('prevFrame').disabled = !n || lock; $('nextFrame').disabled = !n || lock;
    const play = $('play'); play.disabled = !n || lock;
    play.setAttribute('aria-label', playing ? '미리 보기 멈춤' : '미리 보기 재생'); play.setAttribute('aria-pressed', String(playing));
    const icon = playing ? 'pause' : 'play';
    if (icon !== playIcon) { playIcon = icon; play.innerHTML = UI.icon(icon, 'ss-ico--fill'); }
    document.querySelectorAll('[data-action="record"],[data-action="tab"],[data-action="region"]').forEach(b => {
      b.disabled = !recordSupported || busy || cap;
      b.title = recordSupported ? '녹화할 화면 고르기' : '이 기기에서는 화면 녹화를 쓸 수 없어요. PC의 Chrome이나 Edge에서 열어 주세요.';
    });
    document.querySelectorAll('[data-action="images"],#demoButton').forEach(b => { b.disabled = lock || cap; });
    document.querySelectorAll('[data-proxy]').forEach(b => { b.disabled = $(b.dataset.proxy).disabled; });
    const key = state.title + '|' + (dirty && n > 0);
    if (linkReady && key !== lastTitleKey) { lastTitleKey = key; link.send('ss:title', {title: state.title, dirty: !!(dirty && n > 0)}); }
  }
  function render() { renderStatus(); renderSettings(); renderTimeline(); renderCanvas(); }
  const btn = (action, label, disabled = false, cls = '', attrs = '') => `<button type="button" class="ss-btn ${cls}" data-action="${action}" ${disabled ? 'disabled' : ''} ${attrs}>${label}</button>`;
  const field = (id, label, value, type = 'number', attrs = '') => `<label class="ss-field" for="${id}"><span class="ss-label">${label}</span><input class="ss-input${type === 'color' ? ' ml-color' : ''}" id="${id}" type="${type}" value="${esc(value)}" ${attrs}></label>`;
  const select = (id, label, options, current, attrs = '') => `<label class="ss-field" for="${id}"><span class="ss-label">${label}</span><select class="ss-select" id="${id}" ${attrs}>${options.map(([value, text]) => `<option value="${value}" ${String(value) === String(current) ? 'selected' : ''}>${text}</option>`).join('')}</select></label>`;
  const hint = (text, warn) => `<p class="ss-help${warn ? ' ss-help--error' : ''}">${text}</p>`;
  const divider = () => '<hr class="ss-divider">';
  const two = (...items) => `<div class="ml-two">${items.join('')}</div>`;
  const group = text => `<p class="ml-group__title">${text}</p>`;
  const meta = (label, value) => `<div class="ml-meta"><span>${label}</span><strong>${value}</strong></div>`;
  const seg = (action, options, current, label) => `<div class="ss-seg" role="group" aria-label="${label}">${options.map(([value, text, off]) => `<button type="button" data-action="${action}" data-value="${value}" aria-pressed="${String(value) === String(current)}" ${off ? 'disabled' : ''}>${text}</button>`).join('')}</div>`;
  const STATE_TEXT = {idle: '화면을 골라 주세요', selecting: '공유할 화면을 고르고 있어요', ready: '녹화할 준비가 됐어요', recording: '녹화하고 있어요', paused: '잠깐 멈췄어요', stopping: '녹화를 마무리하고 있어요', recorded: '녹화를 마쳤어요', snapshot: '한 장씩 찍을 준비가 됐어요'};

  function clipHTML() {
    const o = state.out, r = recording, max = Math.round(r.duration * 100) / 100;
    const est = Math.max(1, Math.ceil(Math.max(0, extractSettings.end - extractSettings.start) * o.fps));
    return group(`쓸 구간 고르기 · 전체 ${time(r.duration * 1000)}`)
      + two(field('extractStart', '시작 (초)', extractSettings.start, 'number', `min="0" max="${max}" step="0.1"`), field('extractEnd', '끝 (초)', extractSettings.end, 'number', `min="0" max="${max}" step="0.1"`))
      + two(btn('markStart', '여기를 시작으로'), btn('markEnd', '여기를 끝으로'))
      + (r.fromFile ? select('clipFPS', '1초에 몇 장 꺼낼까요', FPS_OPTIONS, o.fps) : '')
      + meta('가져올 장면', `<span id="clipEstimate">약 ${est}장</span>`)
      + hint(`영상을 돌려 보며 구간을 정해요. 고른 구간${r.region ? '과 고른 곳' : ''}만 장면으로 꺼내 지금 장면 뒤에 붙여요. 한 번에 ${LIMIT.frames}장까지예요.`);
  }
  function renderSettings() {
    $('toolTitle').textContent = names[tool]; $('toolDescription').textContent = descriptions[tool];
    $('stageGuidance').textContent = tool === 'crop' ? '남길 곳을 끌어서 고르거나 숫자로 정해 주세요.'
      : tool === 'annotate' ? (annoForm.kind === 'text' ? '글자를 놓을 자리를 눌러 주세요.' : '표시할 곳을 끌어서 그려 주세요.')
      : tool === 'region' && !direct && !(nearCapture() && !captureActive()) ? '공유한 화면에서 녹화할 곳을 끌어서 고른 뒤 「이곳으로 정하기」를 눌러 주세요.'
      : tool === 'snapshot' && captureState.state === 'snapshot' ? '찍을 곳을 끌어서 골라 주세요. 고르지 않으면 화면 전체를 찍어요.'
      : count() ? '' : '사진·영상을 끌어 놓거나 붙여 넣어 보세요.';
    const off = !count() || locked(), sel = selectedFrames(), o = state.out, c = cropPixels(), cap = captureActive();
    let html = '', foot = '';
    if (tool === 'images') {
      const fileClip = recording?.fromFile;
      html += hint(`사진 여러 장 · 영상 · 움직이는 GIF를 넣을 수 있어요.<br>끌어 놓기와 ${MOD}+V 붙여 넣기도 돼요.`);
      if (fileClip) html += divider() + `<p class="ml-source">넣은 영상 <strong>${esc(recording.name)}</strong> · ${recording.width} × ${recording.height} px</p>` + clipHTML();
      html += divider() + group('지금 든 것') + meta('장면', `${count()}장`) + meta('전체 길이', time(totalTime()))
        + two(btn('sort', '이름순으로 정렬', off), btn('demo', '예제 넣기', locked() || cap))
        + hint('더 넣으면 마지막 장면 뒤에 이어 붙어요.');
      foot = fileClip
        ? two(btn('extract', '장면으로 가져오기', busy || cap, 'ml-key'), btn('pick', '다른 파일 고르기', locked() || cap))
        : btn('pick', UI.icon('open') + '파일 고르기', locked() || cap, 'ss-btn--block ml-key');
    }
    if (['record', 'tab', 'region', 'snapshot'].includes(tool)) {
      const snap = tool === 'snapshot', regionMode = tool === 'region', supported = snap ? captureSupported : recordSupported, s = captureState.state;
      const clip = !snap && recording && !recording.fromFile && !cap;
      const near = nearCapture() && (regionMode || snap), nearIdle = near && !cap && !clip;
      html += hint(nearIdle ? `단추를 누르면 이 창이 잠깐 숨어요. 그때 화면 위에서 ${snap ? '찍을' : '녹화할'} 곳을 바로 끌어서 골라요.`
        : regionMode ? '먼저 공유할 화면·창·탭을 고르고, 미리보기에서 녹화할 곳을 네모로 정해요.'
        : snap ? '공유한 화면에서 찍을 곳을 끌어서 고르고, 필요한 순간마다 한 장씩 담아요.'
        : `녹화할 ${tool === 'tab' ? '탭' : '화면이나 창'}을 열어 두고, 브라우저가 띄우는 고르기 창에서 골라 주세요.`);
      if (regionMode && !direct && !nearIdle) html += `<ol id="captureSteps" class="ml-steps" aria-label="일부만 녹화하는 순서">${captureStepsHTML()}</ol>`;
      if (!supported) html += hint('이 기기에서는 화면 ' + (snap ? '공유' : '녹화') + '를 쓸 수 없어요. PC의 Chrome이나 Edge에서 열어 주세요. 사진·영상 넣기는 그대로 쓸 수 있어요.', true);
      const live = s === 'recording' ? 'rec' : '';
      html += `<div class="ml-status" role="status" data-live="${live}"><span class="ml-status__kind">${s === 'recording' ? '녹화 중' : s === 'paused' ? '잠깐 멈춤' : '화면 녹화'}</span><strong>${regionMode && s === 'ready' ? regionReadyText() : s === 'countdown' ? `${captureState.remaining || 0}초 뒤에 시작해요` : STATE_TEXT[s] || '준비됐어요'}</strong><span class="ml-status__time">${time((captureState.elapsed || 0) * 1000)}</span></div>`;
      if (regionMode && !direct && !nearIdle) html += regionSettingsHTML(); else if (snap && cap) html += regionSettingsHTML();
      if (!snap) {
        html += divider() + two(select('maxSeconds', '가장 길게', [['15', '15초'], ['30', '30초'], ['60', '60초']], recordSettings.maxSeconds), select('countdown', '시작 전에', [['3', '3초 세기'], ['0', '바로 시작']], recordSettings.countdown))
          + select('captureFPS', '1초에 몇 장 꺼낼까요', FPS_OPTIONS, o.fps) + hint('소리는 담기지 않아요. 녹화를 멈춘 뒤 쓸 구간을 골라요.');
        if (clip) html += divider() + clipHTML();
        if (tool === 'record' || near) html += divider() + hotkeyButton();
      }
      if (snap && near) html += divider() + hotkeyButton();
      if (!host) html += hint('브라우저의 「공유 중지」로도 끝낼 수 있어요.');
      if (!cap) foot = clip
        ? two(btn('extract', regionMode && !near ? '4. 장면으로 가져오기' : '장면으로 가져오기', busy, 'ml-key'), btn(near ? 'nearCapture' : 'selectCapture', '다시 녹화', !supported || busy))
        : nearIdle ? `<div class="ml-near">${btn('nearCapture', UI.icon('crop') + (snap ? '화면에서 바로 골라 찍기' : '화면에서 바로 골라 녹화'), !supported || busy, 'ss-btn--block ml-key')}${btn('selectCapture', snap ? '창이나 화면을 골라 여러 장 찍기' : '창을 골라 미리보기에서 정하기', !supported || busy, 'ss-btn--block')}</div>`
        : btn('selectCapture', regionMode ? '1. 공유할 화면 고르기' : snap ? '찍을 화면 고르기' : '녹화할 화면 고르기', !supported || busy, 'ss-btn--block ml-key');
      else if (s === 'ready') foot = two(btn('startRecord', regionMode ? '3. 녹화 시작' : '녹화 시작', busy || regionMode && (!regionConfirmed || !regionSourceSize().width), 'ml-key'), btn('closeCapture', '공유 끝내기'));
      else if (s === 'snapshot') foot = two(btn('takeSnapshot', '지금 화면 찍기', busy, 'ml-key'), btn('closeCapture', '공유 끝내기', busy));
      else if (['recording', 'paused'].includes(s)) foot = two(btn(s === 'paused' ? 'resumeRecord' : 'pauseRecord', s === 'paused' ? '이어서 녹화' : '잠깐 멈춤'), btn('stopRecord', '녹화 멈추기', false, 'ml-key'));
      else if (s === 'countdown') foot = btn('stopRecord', '시작 취소', false, 'ss-btn--block');
    }
    if (tool === 'frames') {
      html += group(`${sel.length}장을 골랐어요`) + two(btn('selectAll', '모두 고르기', off), btn('duplicate', '복제', off))
        + two(btn('moveEarlier', '앞으로 옮기기', off), btn('moveLater', '뒤로 옮기기', off))
        + btn('delete', UI.icon('trash') + '고른 장면 지우기', off, 'ss-btn--danger ss-btn--block')
        + two(btn('trimBefore', '이 앞을 지우기', off || cursor === 0), btn('trimAfter', '이 뒤를 지우기', off || cursor === count() - 1))
        + hint(`작은 그림을 끌어 순서를 바꿔요. Shift는 이어서, ${MOD}은 하나씩 더 골라요.`)
        + divider() + group('장면 솎기') + two(btn('thin', '2장마다 1장 남기기', off || count() < 2, '', 'data-value="2"'), btn('thin', '3장마다 1장 남기기', off || count() < 3, '', 'data-value="3"'))
        + hint('장면 수를 줄여 용량을 낮춰요. 전체 길이는 그대로예요.')
        + divider() + group('지금 장면') + two(btn('savePng', 'PNG 저장', off), btn('send', '보내기', off));
    }
    if (tool === 'playback') {
      html += field('frameDelay', '한 장면을 보여 줄 시간 (ms)', Math.round(sel[0]?.delay || 500), 'number', 'min="20" max="60000" step="10"')
        + two(btn('delaySelected', '고른 장면에', off), btn('delayAll', '모든 장면에', off))
        + divider() + group('전체 빠르기')
        + `<div class="ml-two">${[[0.5, '0.5배 느리게'], [0.75, '0.75배'], [1.5, '1.5배'], [2, '2배 빠르게']].map(([v, t]) => btn('speed', t, off, '', `data-value="${v}"`)).join('')}</div>`
        + two(field('totalSeconds', '전체 길이 (초)', (totalTime() / 1000).toFixed(1), 'number', 'min="0.1" max="600" step="0.1"'), `<div class="ss-field"><span class="ss-label" aria-hidden="true">&nbsp;</span>${btn('fitDuration', '이 길이로 맞추기', off)}</div>`)
        + hint('빠르기를 바꾸면 모든 장면의 시간이 함께 바뀌어요.')
        + divider() + select('direction', '재생 방향', [['forward', '순서대로'], ['reverse', '거꾸로'], ['pingpong', '갔다가 돌아오기']], o.direction)
        + select('repeat', '반복', [['once', '한 번만'], ['infinite', '끝없이'], ['count', '횟수 정하기']], o.repeat)
        + (o.repeat === 'count' ? field('repeatCount', '모두 몇 번', o.count, 'number', 'min="2" max="100" step="1"') : '')
        + meta('한 바퀴 길이', time(totalTime()));
    }
    if (tool === 'crop') {
      const d = overlayDraft?.type === 'crop' ? overlayDraft.crop : c;
      html += group('전체 크기') + two(field('outputWidth', '가로 (px)', o.width, 'number', `min="16" max="${LIMIT.side}" step="1"`), field('outputHeight', '세로 (px)', o.height, 'number', `min="16" max="${LIMIT.side}" step="1"`))
        + `<label class="ml-check"><input id="sizeLock" type="checkbox" ${sizeLock ? 'checked' : ''}> 가로세로 비율 지키기</label>`
        + select('sizePreset', '가로 크기 고르기', [[480, '480 px'], [640, '640 px'], [800, '800 px'], [1024, '1024 px']], o.width)
        + select('fitMode', '사진 맞추기', [['contain', '다 보이게 (빈 곳은 바탕색)'], ['cover', '꽉 채우기 (넘치면 잘림)']], o.fit) + field('matte', '바탕색', o.matte, 'color')
        + divider() + group('남길 곳') + two(field('cropX', '왼쪽 (px)', d.x, 'number', `min="0" max="${o.width - 1}"`), field('cropY', '위 (px)', d.y, 'number', `min="0" max="${o.height - 1}"`))
        + two(field('cropW', '너비 (px)', d.w, 'number', `min="1" max="${o.width}"`), field('cropH', '높이 (px)', d.h, 'number', `min="1" max="${o.height}"`))
        + hint('화면에서 끌어서 고르거나 숫자로 정해요. 모든 장면이 같은 자리로 잘려요.') + meta('저장되는 크기', `${c.w} × ${c.h} px`);
      foot = two(btn('applyCrop', '자르기 적용', off, 'ml-key'), btn('resetCrop', '자르기 풀기', off || !state.crop));
    }
    if (tool === 'annotate') {
      const k = annoForm.kind, v = annoValues(), list = activeFrame()?.annotations || [];
      html += seg('annoKind', [['text', '글자'], ['arrow', '화살표'], ['rect', '네모'], ['mask', '가리기']], k, '넣을 것')
        + select('annotationScope', '어디에 넣을까요', [['current', '지금 장면'], ['selected', '고른 장면'], ['all', '모든 장면']], annoForm.scope)
        + (k === 'text' ? `<label class="ss-field" for="captionText"><span class="ss-label">넣을 글자</span><textarea class="ss-textarea" id="captionText" rows="3" maxlength="300" placeholder="예: 시간이 지날수록 색이 변해요">${esc(annoForm.text)}</textarea></label>` : '')
        + two(field('annotationColor', k === 'mask' ? '가릴 색' : k === 'text' ? '글자 색' : '선 색', annoForm.color, 'color'),
          k === 'mask' ? '<span></span>' : field('annotationSize', k === 'text' ? '글자 크기 (px)' : '선 굵기 (px)', k === 'text' ? annoForm.textSize : annoForm.lineSize, 'number', k === 'text' ? 'min="8" max="160"' : 'min="1" max="30"'))
        + two(field('annotationX', '왼쪽 (px)', v.x), field('annotationY', '위 (px)', v.y))
        + (k !== 'text' ? two(field('annotationW', '너비 (px)', v.w), field('annotationH', '높이 (px)', v.h)) : '')
        + hint(k === 'text' ? '화면을 눌러 자리를 정해요. 옅게 보이는 글자가 넣을 자리예요. 줄을 바꿔 써도 돼요.' : '화면에서 끌어서 그리면 바로 들어가요. 숫자로 정한 뒤 아래 단추를 눌러도 돼요.')
        + divider() + group(`지금 장면에 넣은 것 ${list.length}개`)
        + (list.length ? `<div class="ml-annos">${list.map((a, i) => `<div class="ml-anno"><span>${esc(annotationLabel(a))}</span>${btn('removeAnnotation', '지우기', off, 'ss-btn--quiet', `data-value="${i}"`)}</div>`).join('')}</div>` : hint('아직 없어요.'))
        + two(btn('clearAnnotations', '이 장면 것 모두 지우기', off || !list.length), btn('clearAllAnnotations', '모든 장면에서 지우기', off || !state.frames.some(f => f.annotations.length)));
      foot = btn('addAnnotation', k === 'text' ? '글자 넣기' : '표시 넣기', off, 'ss-btn--block ml-key');
    }
    if (tool === 'export') {
      const f = o.format, mp4ok = Media.Mp4Video.supported();
      const preset = o.width === 480 && o.colors === 64 ? 'small' : o.width === 800 && o.colors === 128 ? 'balanced' : o.width === 1024 && o.colors === 256 ? 'clear' : '';
      html += field('projectName', '파일 이름', state.title, 'text', 'maxlength="80" autocomplete="off"')
        + group('저장 형식') + seg('format', [['gif', 'GIF'], ['mp4', 'MP4', !mp4ok], ['webp', 'WebP']], f, '저장 형식')
        + hint(f === 'gif' ? '어디에나 넣을 수 있어요. 색은 장면마다 256가지까지예요.' : f === 'mp4' ? '용량이 가장 작고 색이 고와요. 발표 자료·영상 편집에 좋아요.' : 'GIF보다 작고 색이 고와요. 오래된 프로그램에서는 안 열릴 수 있어요.')
        + (mp4ok ? '' : hint('이 브라우저는 MP4로 저장하지 못해요. PC의 Chrome이나 Edge에서 쓸 수 있어요.'))
        + divider() + group('크기와 품질') + `<div class="ss-tiles ss-tiles--3">${[['small', '작게', '480 px', '64색'], ['balanced', '보통', '800 px', '128색'], ['clear', '선명하게', '1024 px', '256색']].map(([key, label, px, col]) => `<button type="button" class="ss-tile" data-action="preset" data-value="${key}" aria-pressed="${preset === key}" ${locked() ? 'disabled' : ''}>${label}<small>${px}${f === 'gif' ? ' · ' + col : ''}</small></button>`).join('')}</div>`;
      if (f === 'gif') {
        html += select('colors', '색 수', [[64, '64색 (작은 용량)'], [128, '128색'], [256, '256색 (고운 색)']], o.colors)
          + `<div class="ss-row"><label class="ss-label" for="dither">색 띠 줄이기</label><input class="ss-switch" id="dither" type="checkbox" role="switch" ${o.dither ? 'checked' : ''}></div>`
          + hint('사진·그라데이션에 켜면 띠가 줄어요. 용량은 커져요. 글자가 많은 화면은 꺼 두는 쪽이 깨끗해요.')
          + select('diff', '바뀐 곳만 담기', [['off', '안 함'], ['exact', '똑같은 곳은 비우기 (화질 그대로)'], ['near', '비슷한 곳도 비우기 (더 작게)']], o.diff)
          + `<label class="ml-check"><input id="dedupe" type="checkbox" ${o.dedupe ? 'checked' : ''}> 똑같은 장면이 이어지면 하나로 합치기</label>`;
      } else {
        html += group('화질') + seg('vq', [['low', '낮게'], ['mid', '보통'], ['high', '높게']], o.vq, '화질')
          + hint(f === 'mp4' ? '소리 없는 영상으로 저장해요. 반복은 재생하는 프로그램에서 정해요.' : '반복 횟수는 「시간·빠르기」에서 정한 대로 들어가요.');
      }
      html += divider() + select('target', '용량 맞추기', [[0, '안 맞춤'], ...TARGETS.map(n => [n, `${n} MB 아래로`]), ['custom', '직접 정하기']], targetCustom ? 'custom' : o.target)
        + (targetCustom ? field('targetCustom', '몇 MB 아래로', o.target || 3, 'number', 'min="0.1" max="200" step="0.1"') : '')
        + hint(o.target > 0 ? '넘으면 크기·색 수·화질을 스스로 줄여 다시 만들어요. 시간이 더 걸려요.' : '메신저·게시판의 첨부 한도에 맞출 때 써요.')
        + divider() + meta('크기', `${c.w} × ${c.h} px`) + meta('길이', time(totalTime())) + meta('장면', `${frameSequence().length}장`);
      if (f === 'gif') html += btn('hostFine', '더 고운 GIF로 저장', off || cap, 'ss-btn--block', 'data-ss-desktop="media.ffmpeg" data-ss-why="두 번 훑어 색을 고르는 더 고운 GIF는 설치판에서 쓸 수 있어요."');
      foot = btn('make', `${FORMAT[f].label} 저장`, off || cap, 'ss-btn--block ml-key');
    }
    $('settings').innerHTML = html;
    const footBox = $('panelFoot'); footBox.innerHTML = foot; footBox.hidden = !foot;
    if ($('sizePreset') && ![480, 640, 800, 1024].includes(o.width)) $('sizePreset').selectedIndex = -1;
    if (locked()) $('settings').querySelectorAll('input,select,textarea').forEach(el => { el.disabled = true; });
    UI.mount($('panel'));
  }
  function annotationLabel(a) {
    if (a.type === 'text') { const t = a.text.replace(/\s+/g, ' '); return '글자 「' + (t.length > 14 ? t.slice(0, 14) + '…' : t) + '」'; }
    return {arrow: '화살표', rect: '네모', mask: '가리기'}[a.type] || '표시';
  }
  function renderTimeline() {
    const holder = $('timeline'); holder.replaceChildren();
    for (const [index, f] of state.frames.entries()) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'ml-frame frame-item' + (index === cursor ? ' is-current' : '');
      b.dataset.id = f.id; b.dataset.index = index; b.draggable = !locked();
      b.setAttribute('aria-pressed', String(selected.has(f.id)));
      b.setAttribute('aria-label', `장면 ${index + 1}: ${f.name}, ${Math.round(f.delay)} ms`);
      b.title = f.name + ' · ' + Math.round(f.delay) + ' ms';
      const image = document.createElement('img'); image.src = sources.get(f.source)?.thumb || ''; image.alt = ''; image.draggable = false;
      const text = document.createElement('span'); text.textContent = String(index + 1).padStart(2, '0') + ' · ' + Math.round(f.delay) + ' ms';
      b.append(image, text); holder.append(b);
    }
    if (!count()) { const p = document.createElement('p'); p.className = 'ml-strip__empty'; p.textContent = '넣은 사진과 녹화한 장면이 여기에 차례로 놓여요.'; holder.append(p); }
    else holder.querySelector('.is-current')?.scrollIntoView({block: 'nearest', inline: 'nearest'});
  }
  async function sourceImage(id) {
    const src = sources.get(id); if (!src) throw new Error('장면의 원본을 읽지 못했어요. 사진을 다시 넣어 주세요.');
    try { return await createImageBitmap(src.blob, {imageOrientation: 'from-image'}); }
    catch { const img = new Image(); img.src = src.url; await img.decode(); return img; }
  }
  async function compose(frame, raw = false) {
    const image = await sourceImage(frame.source), o = state.out;
    const base = document.createElement('canvas'); base.width = o.width; base.height = o.height;
    const ctx = base.getContext('2d', {willReadFrequently: true});
    ctx.fillStyle = o.matte; ctx.fillRect(0, 0, o.width, o.height);
    const iw = image.width || image.naturalWidth, ih = image.height || image.naturalHeight;
    const scale = o.fit === 'cover' ? Math.max(o.width / iw, o.height / ih) : Math.min(o.width / iw, o.height / ih), w = iw * scale, h = ih * scale;
    ctx.imageSmoothingQuality = 'high'; ctx.drawImage(image, (o.width - w) / 2, (o.height - h) / 2, w, h); image.close?.();
    for (const a of frame.annotations) drawAnnotation(ctx, a, o.width, o.height);
    if (raw || !state.crop) return base;
    const c = cropPixels(), out = document.createElement('canvas'); out.width = c.w; out.height = c.h;
    out.getContext('2d', {willReadFrequently: true}).drawImage(base, c.x, c.y, c.w, c.h, 0, 0, c.w, c.h);
    base.width = 0; base.height = 0; return out;
  }
  function isLight(hex) { const n = parseInt(String(hex).slice(1), 16) || 0; return ((n >> 16 & 255) * 299 + (n >> 8 & 255) * 587 + (n & 255) * 114) / 1000 > 150; }
  function drawAnnotation(ctx, a, w, h, alpha = 1) {
    ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = a.color; ctx.strokeStyle = a.color; ctx.lineWidth = Math.max(1, a.size * w); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const x = a.x * w, y = a.y * h, aw = a.w * w, ah = a.h * h;
    if (a.type === 'text') {
      const px = Math.max(8, a.size * w);
      ctx.font = `700 ${px}px ${FONT}`; ctx.textBaseline = 'top'; ctx.lineWidth = Math.max(2, px * .14); ctx.strokeStyle = isLight(a.color) ? '#17181c' : '#ffffff';
      for (const [i, line] of a.text.split('\n').entries()) { ctx.strokeText(line, x, y + i * px * 1.35); ctx.fillText(line, x, y + i * px * 1.35); }
    } else if (a.type === 'rect') ctx.strokeRect(x, y, aw, ah);
    else if (a.type === 'mask') ctx.fillRect(x, y, aw, ah);
    else if (a.type === 'arrow') {
      const x2 = x + aw, y2 = y + ah, angle = Math.atan2(ah, aw), head = Math.max(12, a.size * w * 4);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2);
      ctx.moveTo(x2 - head * Math.cos(angle - Math.PI / 6), y2 - head * Math.sin(angle - Math.PI / 6)); ctx.lineTo(x2, y2);
      ctx.lineTo(x2 - head * Math.cos(angle + Math.PI / 6), y2 - head * Math.sin(angle + Math.PI / 6)); ctx.stroke();
    }
    ctx.restore();
  }
  function stageMode(mode) { $('stageWrap').dataset.mode = mode; }
  async function renderCanvas() {
    const version = ++paintVersion, canvas = $('stageCanvas'), video = $('stageVideo');
    renderRegionOverlay();
    if (captureActive()) { canvas.hidden = true; $('stageEmpty').hidden = true; video.hidden = false; stageMode('video'); return; }
    const clipTools = recording ? (recording.fromFile ? ['images'] : ['record', 'tab', 'region']) : [];
    if (clipTools.includes(tool)) {
      canvas.hidden = true; $('stageEmpty').hidden = true; video.hidden = false; video.controls = true; stageMode('video');
      if (video.getAttribute('src') !== recording.url) { video.srcObject = null; video.src = recording.url; video.pause(); }
      requestAnimationFrame(renderRegionOverlay); return;
    }
    if (!video.hidden) { video.pause(); video.hidden = true; }
    if (!count()) { canvas.hidden = true; $('stageEmpty').hidden = false; stageMode(result && !$('resultPanel').hidden ? 'result' : 'empty'); return; }
    $('stageEmpty').hidden = true; canvas.hidden = false; stageMode(result && !$('resultPanel').hidden ? 'result' : 'work');
    try {
      const frame = activeFrame(), raw = tool === 'crop' || tool === 'annotate', rendered = await compose(frame, raw);
      if (version !== paintVersion) { rendered.width = 0; rendered.height = 0; return; }
      canvas.width = rendered.width; canvas.height = rendered.height;
      const ctx = canvas.getContext('2d'); ctx.drawImage(rendered, 0, 0); rendered.width = 0; rendered.height = 0;
      if (tool === 'crop') {
        const r = overlayDraft?.type === 'crop' ? overlayDraft.crop : cropPixels();
        ctx.fillStyle = 'rgba(23,24,28,.52)';
        ctx.fillRect(0, 0, canvas.width, r.y); ctx.fillRect(0, r.y, r.x, r.h); ctx.fillRect(r.x + r.w, r.y, canvas.width - r.x - r.w, r.h); ctx.fillRect(0, r.y + r.h, canvas.width, canvas.height - r.y - r.h);
        ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(2, canvas.width / 400); ctx.setLineDash([8, 6]); ctx.strokeRect(r.x, r.y, r.w, r.h);
      }
      if (overlayDraft?.type === 'annotation') drawAnnotation(ctx, overlayDraft.annotation, state.out.width, state.out.height);
      else if (tool === 'annotate' && !locked()) { const ghost = readAnnotation(null, true); if (ghost) drawAnnotation(ctx, ghost, state.out.width, state.out.height, .5); }
      fitCanvas(); canvas.style.cursor = tool === 'crop' || tool === 'annotate' ? 'crosshair' : 'default';
    } catch (error) { if (version === paintVersion) toast(error.message, 'error'); }
  }
  function fitCanvas() {
    const canvas = $('stageCanvas'); if (canvas.hidden) return;
    const parent = $('stageWrap'), availableW = Math.max(120, parent.clientWidth - 32), availableH = Math.max(120, parent.clientHeight - 24);
    if (viewFit) zoom = Math.min(1, availableW / canvas.width, availableH / canvas.height);
    canvas.style.width = Math.max(1, canvas.width * zoom) + 'px'; canvas.style.height = Math.max(1, canvas.height * zoom) + 'px';
    $('zoomLabel').textContent = Math.round(zoom * 100) + ' %';
  }
  function stopPlayback() { const was = playing; playing = false; clearTimeout(playbackTimer); if (was) renderStatus(); }
  function playToggle() {
    if (playing) { stopPlayback(); return; }
    if (!count() || locked() || captureActive()) return;
    if (overlayDraft) applyDraft();
    playbackSequence = frameSequence(); playing = true; playBase = performance.now(); schedulePlayback();
  }
  function schedulePlayback() {
    if (!playing || !playbackSequence.length) return;
    const t = performance.now() - playBase, total = playbackSequence.reduce((s, f) => s + f.delay, 0);
    const limit = state.out.repeat === 'once' ? 1 : state.out.repeat === 'count' ? state.out.count : Infinity;
    if (t >= total * limit) { stopPlayback(); return; }
    const elapsed = t % total; let accum = 0, index = 0;
    for (; index < playbackSequence.length - 1; index++) { if (elapsed < accum + playbackSequence[index].delay) break; accum += playbackSequence[index].delay; }
    const f = playbackSequence[index]; cursor = state.frames.findIndex(x => x.id === f.id); selected = new Set([f.id]);
    renderStatus(); renderTimeline(); renderCanvas();
    playbackTimer = setTimeout(schedulePlayback, Math.max(16, accum + f.delay - elapsed));
  }

  /* ── 넣기 ─────────────────────────────────────────────────────────── */
  function canvasBlob(canvas, type = 'image/png') { return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('장면을 그림으로 바꾸지 못했어요. 크기를 줄여 다시 해 보세요.')), type)); }
  async function prepareSource(blob, name) {
    let image;
    try { image = await createImageBitmap(blob, {imageOrientation: 'from-image'}); }
    catch { const url = URL.createObjectURL(blob); try { image = new Image(); image.src = url; await image.decode(); } finally { URL.revokeObjectURL(url); } }
    const w = image.width || image.naturalWidth, h = image.height || image.naturalHeight;
    if (!w || !h) throw new Error('읽을 수 없는 그림이에요.');
    const thumbnail = document.createElement('canvas'); thumbnail.width = 192; thumbnail.height = 108;
    const ctx = thumbnail.getContext('2d'); ctx.fillStyle = '#ecece7'; ctx.fillRect(0, 0, 192, 108);
    const scale = Math.min(192 / w, 108 / h); ctx.drawImage(image, (192 - w * scale) / 2, (108 - h * scale) / 2, w * scale, h * scale);
    const thumb = await canvasBlob(thumbnail, 'image/jpeg'); image.close?.(); thumbnail.width = 0;
    const id = uid(); sources.set(id, {blob, url: URL.createObjectURL(blob), thumb: URL.createObjectURL(thumb), w, h, name}); return id;
  }
  function frameFromSource(id, delay = 500) { const src = sources.get(id); return {id: uid(), source: id, name: src.name, delay, annotations: []}; }
  function dropPrepared(list) { for (const f of list) { const s = sources.get(f.source); if (s) { URL.revokeObjectURL(s.url); URL.revokeObjectURL(s.thumb); sources.delete(f.source); } } }
  function addPrepared(frames, label) {
    const first = count() === 0; undo.push(snapshot()); if (undo.length > 50) undo.shift(); redo = [];
    state.frames.push(...frames);
    if (first && frames.length) {
      const src = sources.get(frames[0].source);
      state.out.height = Math.max(16, Math.round(state.out.width * src.h / src.w));
      if (state.out.height > LIMIT.side) { state.out.width = Math.round(state.out.width * LIMIT.side / state.out.height); state.out.height = LIMIT.side; }
      state.crop = null;
    }
    cursor = count() - frames.length; selected = new Set(frames.map(f => f.id)); dirty = true; releaseResult(); persist(); render(); toast(label);
  }
  function beginTask(title) {
    busy = true; stopPlayback(); aborter = new AbortController();
    if ($('modalOverlay').open) closeModal();
    const d = $('progressOverlay'); $('progressTitle').textContent = title; progress('준비하고 있어요.', 0, 1);
    d.hidden = false; if (!d.open) d.showModal(); $('cancelTask').disabled = false; renderStatus(); return aborter.signal;
  }
  function progress(message, n, total) {
    $('progressDetail').textContent = message; const bar = $('progressBar');
    if (total) { const p = Math.round(clamp(n / total, 0, 1) * 100); bar.style.setProperty('--ss-p', p + '%'); bar.setAttribute('aria-valuenow', p); }
  }
  function finishTask() {
    busy = false; aborter = null; exporter = null;
    const d = $('progressOverlay'); if (d.open) d.close(); d.hidden = true;
    renderStatus(); renderSettings(); renderTimeline();
    renderRegionOverlay();
  }
  function clearRecording() { if (recording?.url) URL.revokeObjectURL(recording.url); recording = null; const v = $('stageVideo'); if (!v.srcObject) { v.removeAttribute('src'); v.load(); } }
  async function loadVideoFile(file, signal, range) {
    if (file.size > LIMIT.video) throw new Error(`${file.name}: 영상은 500 MB까지 넣을 수 있어요. 먼저 짧게 잘라 주세요.`);
    const info = await window.probeGifVideo(file, signal);
    clearRecording();
    recording = {blob: file, duration: info.duration, width: info.width, height: info.height, region: null, fromFile: true, name: file.name || '영상', url: URL.createObjectURL(file)};
    const start = clamp(range?.start, 0, Math.max(0, info.duration - .05));
    const end = range && Number(range.end) > start ? Math.min(info.duration, Number(range.end)) : Math.min(info.duration, start + 10);
    extractSettings = {start: Math.round(start * 100) / 100, end: Math.round(end * 100) / 100};
  }
  async function importFiles(files, options = {}) {
    if (locked() || captureActive()) return false;
    files = [...files].filter(Boolean); if (!files.length) return false;
    const signal = beginTask('파일을 넣고 있어요'), prepared = [], errors = [];
    let loadedVideo = false, capacity = LIMIT.frames - count();
    try {
      const videos = files.filter(isVideoFile), images = files.filter(f => !isVideoFile(f));
      for (const [i, file] of images.entries()) {
        if (signal.aborted) throw abortError();
        progress(`${i + 1} / ${images.length} 사진을 읽고 있어요.`, i, images.length);
        const name = file.name || '붙여 넣은 그림.png';
        if (!isImageFile(file)) { errors.push(name + ': PNG · JPEG · WebP · GIF 사진이나 영상 파일을 넣어 주세요.'); continue; }
        if (file.size > LIMIT.image) { errors.push(name + ': 사진은 50 MB까지 넣을 수 있어요.'); continue; }
        if (capacity - prepared.length <= 0) { errors.push(`${name}: 장면은 ${LIMIT.frames}장까지 넣을 수 있어요.`); continue; }
        try {
          if (await Media.isAnimated(file)) {
            let decoded = null;
            try { decoded = await Media.decodeAnimated(file, {signal, maxFrames: capacity - prepared.length, maxSide: LIMIT.side, onProgress: p => progress(`${name}: ${p.current} / ${p.total} 장면을 풀고 있어요.`, p.current, p.total)}); }
            catch (error) { if (error.name === 'AbortError') throw error; }
            if (decoded) {
              for (const [n, frame] of decoded.frames.entries()) { const id = await prepareSource(frame.blob, decoded.frames.length > 1 ? `${name} ${String(n + 1).padStart(3, '0')}` : name); prepared.push(frameFromSource(id, decoded.frames.length > 1 ? frame.delay : 500)); }
              if (decoded.truncated) errors.push(`${name}: 장면이 많아 앞에서 ${decoded.frames.length}장만 넣었어요.`);
              continue;
            }
            errors.push(name + ': 이 브라우저는 움직이는 그림을 풀지 못해 첫 장면만 넣었어요.');
          }
          const id = await prepareSource(file, name); prepared.push(frameFromSource(id));
        } catch (error) { if (error.name === 'AbortError') throw error; errors.push(name + ': 그림을 읽지 못했어요.'); }
      }
      if (signal.aborted) throw abortError();
      if (videos.length) {
        progress('영상을 읽고 있어요.', 0, 1);
        try { await loadVideoFile(videos[0], signal, options.range); loadedVideo = true; }
        catch (error) { if (error.name === 'AbortError') throw error; errors.push(`${videos[0].name}: ${error.message}`); }
        if (videos.length > 1) errors.push('영상은 한 번에 하나만 넣을 수 있어요. 첫 영상만 열었어요.');
      }
      if (prepared.length) addPrepared(prepared, `장면 ${prepared.length}장을 넣었어요.`);
      if (loadedVideo) { setTool('images', true); toast('영상을 열었어요. 쓸 구간을 고른 뒤 「장면으로 가져오기」를 눌러 주세요.'); }
      else if (prepared.length) setTool('frames', true);
      finishTask();
      if (errors.length) showModal('넣지 못한 것이 있어요', `${prepared.length || loadedVideo ? '<p>나머지는 그대로 넣었어요.</p>' : ''}<ul>${errors.map(err => `<li>${esc(err)}</li>`).join('')}</ul>`);
      return prepared.length > 0 || loadedVideo;
    } catch (error) {
      dropPrepared(prepared);
      finishTask();
      if (error.name === 'AbortError') toast('넣기를 그만뒀어요. 넣어 둔 장면은 그대로예요.'); else toast(error.message || '파일을 넣지 못했어요. 다시 해 보세요.', 'error');
      return false;
    } finally { $('imageInput').value = ''; }
  }
  async function loadDemo() {
    if (locked() || captureActive()) return;
    const signal = beginTask('예제를 만들고 있어요'), prepared = [];
    try {
      for (let i = 0; i < 4; i++) {
        if (signal.aborted) throw abortError();
        const c = document.createElement('canvas'); c.width = 800; c.height = 450; const x = c.getContext('2d');
        x.fillStyle = '#f5f5f1'; x.fillRect(0, 0, 800, 450);
        x.fillStyle = '#17181c'; x.font = `800 30px ${FONT}`; x.fillText('물질의 확산 관찰', 48, 56);
        x.font = `400 18px ${FONT}`; x.fillStyle = '#43464d'; x.fillText('색소가 물 전체로 퍼지는 과정을 견주어 봐요.', 48, 90);
        x.strokeStyle = '#84878d'; x.lineWidth = 3; x.beginPath(); x.moveTo(275, 125); x.lineTo(275, 350); x.quadraticCurveTo(275, 372, 300, 372); x.lineTo(500, 372); x.quadraticCurveTo(525, 372, 525, 350); x.lineTo(525, 125); x.stroke();
        x.fillStyle = ['#e6efe9', '#d3e6da', '#b9d9c5', '#9bcbae'][i]; x.fillRect(279, 192, 242, 170);
        for (let j = 0; j < 45; j++) { const spread = 30 + i * 28, px = 400 + Math.sin(j * 17) * spread, py = 220 + Math.cos(j * 11) * Math.min(110, 35 + i * 24); x.fillStyle = '#16773f'; x.beginPath(); x.arc(px, py, 3.5, 0, Math.PI * 2); x.fill(); }
        x.font = `700 20px ${FONT}`; x.fillStyle = '#17181c'; x.fillText(['처음', '잠시 뒤', '시간이 더 지난 뒤', '고르게 퍼진 상태'][i], 48, 409);
        x.fillStyle = '#5f636b'; x.font = `500 14px ${FONT}`; x.fillText('송쌤과학 · 예제 그림', 620, 409);
        const id = await prepareSource(await canvasBlob(c), `확산 관찰 ${i + 1}.png`); prepared.push(frameFromSource(id, 800)); progress(`${i + 1} / 4 장면`, i + 1, 4);
      }
      if (signal.aborted) throw abortError();
      addPrepared(prepared, '예제 4장을 넣었어요. 위의 저장 단추를 눌러 보세요.'); setTool('frames', true);
    } catch (e) { dropPrepared(prepared); toast(e.name === 'AbortError' ? '예제 만들기를 그만뒀어요.' : e.message); }
    finally { finishTask(); }
  }

  /* ── 고치기 ───────────────────────────────────────────────────────── */
  function updateSize(width, height) { width = Math.round(clamp(width, 16, LIMIT.side)); height = Math.round(clamp(height, 16, LIMIT.side)); commit(() => { state.out.width = width; state.out.height = height; }, '크기를 바꿨어요.'); }
  function setPreset(kind) {
    const p = {small: [480, 5, 64], balanced: [800, 10, 128], clear: [1024, 15, 256]}[kind]; if (!p) return;
    let w = p[0], h = Math.round(state.out.height * p[0] / state.out.width);
    if (h > LIMIT.side) { w = Math.round(w * LIMIT.side / h); h = LIMIT.side; }
    commit(() => Object.assign(state.out, {width: w, height: Math.max(16, h), fps: p[1], colors: p[2]}), '크기와 색 수를 바꿨어요. 다음 녹화에서 꺼내는 장면 수도 함께 바뀌어요.');
  }
  function changeDelay(scope) {
    const ids = new Set(scope === 'all' ? state.frames.map(f => f.id) : selected), delay = $('frameDelay') ? Number($('frameDelay').value) : 500;
    if (!Number.isFinite(delay) || delay < 20 || delay > 60000) { toast('보여 줄 시간은 20~60,000 ms로 넣어 주세요.'); return; }
    commit(() => { for (const f of state.frames) if (ids.has(f.id)) f.delay = Math.round(clamp(delay, 20, 60000) / 10) * 10; }, '보여 줄 시간을 바꿨어요.');
  }
  function changeSpeed(factor, message) {
    if (!count() || !(factor > 0)) return;
    commit(() => { for (const f of state.frames) f.delay = Math.round(clamp(f.delay / factor, 20, 60000) / 10) * 10; }, message || `전체 빠르기를 ${factor}배로 바꿨어요.`);
  }
  function fitDuration() {
    const want = Number($('totalSeconds')?.value), now = totalTime() / 1000;
    if (!Number.isFinite(want) || want < .1 || want > 600) { toast('전체 길이는 0.1~600초로 넣어 주세요.'); return; }
    if (now > 0) changeSpeed(now / want, `전체 길이를 ${time(want * 1000)}에 맞췄어요.`);
  }
  function thinFrames(step) {
    step = Math.round(step); const before = count(); if (!(step >= 2) || before < step) return;
    commit(() => {
      const kept = []; let last = null;
      state.frames.forEach((f, i) => { if (i % step === 0) { kept.push(f); last = f; } else last.delay = Math.min(60000, last.delay + f.delay); });
      state.frames = kept; cursor = 0; selected = new Set(kept.length ? [kept[0].id] : []);
    }, `장면을 ${before}장에서 ${Math.ceil(before / step)}장으로 줄였어요. 길이는 그대로예요.`);
  }
  function deleteSelected() { if (!selected.size) return; commit(() => { state.frames = state.frames.filter(f => !selected.has(f.id)); }, `고른 장면을 지웠어요. ${MOD}+Z로 되돌릴 수 있어요.`); }
  function moveSelected(dir) {
    commit(() => {
      const f = state.frames;
      if (dir < 0) { for (let i = 1; i < f.length; i++) if (selected.has(f[i].id) && !selected.has(f[i - 1].id)) [f[i], f[i - 1]] = [f[i - 1], f[i]]; }
      else { for (let i = f.length - 2; i >= 0; i--) if (selected.has(f[i].id) && !selected.has(f[i + 1].id)) [f[i], f[i + 1]] = [f[i + 1], f[i]]; }
      cursor = f.findIndex(x => selected.has(x.id));
    });
  }
  function readCrop() {
    const o = state.out, x = Math.round(clamp($('cropX')?.value, 0, o.width - 1)), y = Math.round(clamp($('cropY')?.value, 0, o.height - 1));
    return {x, y, w: Math.round(clamp($('cropW')?.value, 1, o.width - x)), h: Math.round(clamp($('cropH')?.value, 1, o.height - y))};
  }
  function applyCrop(r) { commit(() => { state.crop = {x: r.x / state.out.width, y: r.y / state.out.height, w: r.w / state.out.width, h: r.h / state.out.height}; overlayDraft = null; }, '모든 장면을 같은 자리로 잘랐어요.'); }
  function annoValues() {
    const o = state.out, text = annoForm.kind === 'text';
    return {x: annoForm.x ?? Math.round(o.width * .08), y: annoForm.y ?? Math.round(o.height * (text ? .82 : .3)), w: annoForm.w ?? Math.round(o.width * .4), h: annoForm.h ?? Math.round(o.height * .2)};
  }
  function syncAnnoForm() {
    if (tool !== 'annotate') return;
    const num = id => { const el = $(id); return el && el.value !== '' && Number.isFinite(Number(el.value)) ? Number(el.value) : null; };
    if ($('captionText')) annoForm.text = $('captionText').value;
    if ($('annotationColor')) annoForm.color = $('annotationColor').value;
    if ($('annotationScope')) annoForm.scope = $('annotationScope').value;
    const size = num('annotationSize'); if (size !== null) annoForm[annoForm.kind === 'text' ? 'textSize' : 'lineSize'] = size;
    for (const [key, id] of [['x', 'annotationX'], ['y', 'annotationY'], ['w', 'annotationW'], ['h', 'annotationH']]) if ($(id)) annoForm[key] = num(id);
  }
  function readAnnotation(rect, quiet) {
    const o = state.out, k = annoForm.kind, v = annoValues(), text = k === 'text';
    const size = clamp(text ? annoForm.textSize : annoForm.lineSize, text ? 8 : 1, text ? 160 : 30) / o.width;
    const a = {type: k, color: annoForm.color, size, x: clamp(rect?.x ?? v.x, 0, o.width) / o.width, y: clamp(rect?.y ?? v.y, 0, o.height) / o.height,
      w: clamp(rect?.w ?? v.w, -o.width, o.width) / o.width, h: clamp(rect?.h ?? v.h, -o.height, o.height) / o.height, text: annoForm.text.trim()};
    if (text && !a.text) { if (!quiet) toast('넣을 글자를 먼저 써 주세요.'); return null; }
    return a;
  }
  function addAnnotation(a) {
    if (!a) return;
    const scope = annoForm.scope, ids = new Set(scope === 'all' ? state.frames.map(f => f.id) : scope === 'selected' ? [...selected] : [activeFrame()?.id]);
    commit(() => { for (const f of state.frames) if (ids.has(f.id)) f.annotations.push(clone(a)); overlayDraft = null; }, a.type === 'text' ? '글자를 넣었어요.' : '표시를 넣었어요.');
  }
  function applyDraft() { const d = overlayDraft; if (!d) return; overlayDraft = null; if (d.type === 'crop') applyCrop(d.crop); else addAnnotation(d.annotation); }
  function pointerPoint(event) { const r = $('stageCanvas').getBoundingClientRect(); return {x: clamp((event.clientX - r.left) / r.width * state.out.width, 0, state.out.width), y: clamp((event.clientY - r.top) / r.height * state.out.height, 0, state.out.height)}; }
  $('stageCanvas').addEventListener('pointerdown', e => {
    if (!count() || locked() || !['crop', 'annotate'].includes(tool)) return;
    if (tool === 'annotate' && annoForm.kind === 'text') { const p = pointerPoint(e); annoForm.x = Math.round(p.x); annoForm.y = Math.round(p.y); if ($('annotationX')) $('annotationX').value = annoForm.x; if ($('annotationY')) $('annotationY').value = annoForm.y; renderCanvas(); return; }
    stopPlayback(); pointerDraft = {start: pointerPoint(e), last: null}; $('stageCanvas').setPointerCapture(e.pointerId); e.preventDefault();
  });
  $('stageCanvas').addEventListener('pointermove', e => {
    if (!pointerDraft) return;
    const p = pointerPoint(e), s = pointerDraft.start; pointerDraft.last = p;
    const rect = {x: Math.round(Math.min(s.x, p.x)), y: Math.round(Math.min(s.y, p.y)), w: Math.max(1, Math.round(Math.abs(p.x - s.x))), h: Math.max(1, Math.round(Math.abs(p.y - s.y)))};
    if (tool === 'crop') overlayDraft = {type: 'crop', crop: rect};
    else { const a = readAnnotation(annoForm.kind === 'arrow' ? {x: s.x, y: s.y, w: p.x - s.x, h: p.y - s.y} : rect, true); if (a) overlayDraft = {type: 'annotation', annotation: a}; }
    renderCanvas();
  });
  $('stageCanvas').addEventListener('pointerup', e => {
    if (!pointerDraft) return; pointerDraft = null; try { $('stageCanvas').releasePointerCapture(e.pointerId); } catch {}
    if (overlayDraft?.type === 'crop') { const r = overlayDraft.crop; for (const [id, value] of [['cropX', r.x], ['cropY', r.y], ['cropW', r.w], ['cropH', r.h]]) if ($(id)) $(id).value = value; toast('남길 곳을 골랐어요. 「자르기 적용」을 눌러 주세요.'); }
    else if (overlayDraft?.type === 'annotation') applyDraft();
  });
  $('stageCanvas').addEventListener('pointercancel', () => { pointerDraft = null; overlayDraft = null; renderCanvas(); });

  /* ── 화면 일부만 녹화 ─────────────────────────────────────────────── */
  function regionSourceSize() { const v = $('stageVideo'); return {width: v.videoWidth || recording?.width || captureState.sourceWidth || 0, height: v.videoHeight || recording?.height || captureState.sourceHeight || 0}; }
  function regionPixels(region = captureRegion, size = regionSourceSize()) {
    const {width: W, height: H} = size, x = Math.floor(region.x * W + 1e-7), y = Math.floor(region.y * H + 1e-7);
    return {x, y, w: Math.max(1, Math.min(W, Math.ceil((region.x + region.w) * W - 1e-7)) - x), h: Math.max(1, Math.min(H, Math.ceil((region.y + region.h) * H - 1e-7)) - y)};
  }
  const regionTool = () => tool === 'region' || tool === 'snapshot';
  const regionEditable = () => !busy && !direct && (tool === 'region' && captureState.state === 'ready' || tool === 'snapshot' && captureState.state === 'snapshot');
  const wholeRegion = () => captureRegion.x === 0 && captureRegion.y === 0 && captureRegion.w === 1 && captureRegion.h === 1;
  function regionSettingsHTML() {
    const snap = tool === 'snapshot';
    let html = snap ? '' : hint('고른 곳만 장면에 담아요. 녹화하는 동안에는 공유한 화면 전체가 이 기기에 잠깐 기록돼요.');
    const size = regionSourceSize();
    if (!size.width || captureState.state === 'selecting' || (!captureActive() && !recording?.region)) return html;
    const ready = regionEditable(), r = regionPixels(recording?.region || captureRegion, size), disabled = ready ? '' : 'disabled';
    const surface = ({monitor: '화면 전체', window: '프로그램 창', browser: '브라우저 탭'})[captureState.selectedSurface] || '고른 화면';
    html += divider() + `<p id="captureSourceInfo" class="ml-source">공유한 것: <strong>${surface}</strong> · ${size.width} × ${size.height} px</p>` + group(snap ? '찍을 곳' : '2. 녹화할 곳')
      + two(field('captureRegionX', '왼쪽 (px)', r.x, 'number', `min="0" max="${size.width - 1}" step="1" ${disabled}`), field('captureRegionY', '위 (px)', r.y, 'number', `min="0" max="${size.height - 1}" step="1" ${disabled}`))
      + two(field('captureRegionW', '너비 (px)', r.w, 'number', `min="${Math.min(16, size.width)}" max="${size.width}" step="1" ${disabled}`), field('captureRegionH', '높이 (px)', r.h, 'number', `min="${Math.min(16, size.height)}" max="${size.height}" step="1" ${disabled}`));
    if (snap) return html + btn('regionFull', '화면 전체로', !ready, 'ss-btn--block') + hint('미리보기에서 끌거나 숫자로 정해요. 한 번 정하면 다음 장도 같은 곳을 찍어요.');
    if (ready) html += two(btn('regionApply', '이곳으로 정하기', false, 'ml-key'), btn('regionFull', '화면 전체로')) + hint('끌어서 고르거나 숫자로 정한 뒤 「이곳으로 정하기」를 눌러 주세요. 가장 작게는 16 × 16 px이고, 바꾸면 다시 정해야 해요.');
    else html += hint('녹화를 시작할 때 정한 곳을 그대로 써요. 다시 정하려면 화면을 새로 골라 주세요.');
    return html + hint('녹화하는 동안 공유한 창의 크기를 바꾸면 담기는 곳이 달라질 수 있어요.');
  }
  function updateRegionFields() { const r = regionPixels(); for (const [key, value] of [['X', r.x], ['Y', r.y], ['W', r.w], ['H', r.h]]) if ($('captureRegion' + key)) $('captureRegion' + key).value = value; }
  function setRegionPixels(r) {
    const {width: W, height: H} = regionSourceSize(); if (!W || !H) return false;
    if (![r.x, r.y, r.w, r.h].every(Number.isFinite) || r.w <= 0 || r.h <= 0) { toast('너비와 높이는 0보다 큰 수로 넣어 주세요.'); return false; }
    const minW = Math.min(16, W), minH = Math.min(16, H), x = Math.round(clamp(r.x, 0, W - minW)), y = Math.round(clamp(r.y, 0, H - minH));
    const w = Math.round(clamp(r.w, minW, W - x)), h = Math.round(clamp(r.h, minH, H - y));
    captureRegion = {x: x / W, y: y / H, w: w / W, h: h / H}; invalidateRegionConfirmation(); updateRegionFields(); renderRegionOverlay(); return true;
  }
  function applyRegionInputs() {
    if (!regionEditable()) return false;
    const values = ['X', 'Y', 'W', 'H'].map(key => Number($('captureRegion' + key)?.value));
    return setRegionPixels({x: values[0], y: values[1], w: values[2], h: values[3]});
  }
  function captureStepsHTML() {
    const s = captureState.state;
    const step = recording?.region ? 4 : ['countdown', 'recording', 'paused', 'stopping'].includes(s) || s === 'ready' && regionConfirmed ? 3 : s === 'ready' ? 2 : 1;
    return ['화면 고르기', '곳 정하기', '녹화', '가져오기'].map((label, i) => `<li class="ml-step ${i + 1 < step ? 'is-done' : i + 1 === step ? 'is-active' : ''}" ${i + 1 === step ? 'aria-current="step"' : ''}><b>${i + 1}</b>${label}</li>`).join('');
  }
  function regionReadyText() { return regionConfirmed ? '3. 정한 곳을 녹화할 준비가 됐어요' : '2. 녹화할 곳을 고르고 정해 주세요'; }
  function updateRegionConfirmationUI() {
    if (tool === 'snapshot') { syncRegionPreview(); return; }
    if (tool !== 'region') return;
    const b = $('panel').querySelector('[data-action="startRecord"]'); if (b) b.disabled = busy || !regionConfirmed || !!regionPointer || !regionSourceSize().width;
    const status = $('settings').querySelector('.ml-status strong'); if (status && captureState.state === 'ready') status.textContent = regionReadyText();
    if ($('captureSteps')) $('captureSteps').innerHTML = captureStepsHTML();
    syncRegionPreview();
  }
  function invalidateRegionConfirmation() { regionConfirmed = false; confirmedRegion = null; confirmedSourceSize = null; updateRegionConfirmationUI(); }
  function confirmCaptureRegion() {
    if (regionPointer) { toast('끌기를 마친 뒤에 정해 주세요.'); return; }
    if (!applyRegionInputs()) return;
    confirmedRegion = clone(captureRegion); confirmedSourceSize = regionSourceSize(); regionConfirmed = true; updateRegionConfirmationUI(); toast('녹화할 곳을 정했어요. 이제 녹화를 시작할 수 있어요.');
  }
  const regionPreview = $('regionOutputPreview');
  function regionPreviewVisible() { const v = $('stageVideo'); return regionTool() && !v.hidden && v.videoWidth > 0 && v.videoHeight > 0 && (captureActive() || !!recording?.region) && captureState.state !== 'selecting'; }
  function cancelRegionPreview() { if (!regionPreviewRequest) return; const v = $('stageVideo'); if (regionPreviewRequest.kind === 'video') v.cancelVideoFrameCallback?.(regionPreviewRequest.id); else cancelAnimationFrame(regionPreviewRequest.id); regionPreviewRequest = null; }
  function drawRegionPreview() {
    if (!regionPreviewVisible()) return;
    const v = $('stageVideo'), p = regionPixels(recording?.region || captureRegion), canvas = $('regionPreviewCanvas'), scale = Math.min(360 / p.w, 180 / p.h), w = Math.max(1, Math.round(p.w * scale)), h = Math.max(1, Math.round(p.h * scale));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    if (v.readyState >= 2) { try { canvas.getContext('2d').drawImage(v, p.x, p.y, p.w, p.h, 0, 0, w, h); } catch {} }
    $('regionPreviewMeta').textContent = p.w + ' × ' + p.h + ' px';
    $('regionPreviewNote').textContent = tool === 'snapshot' ? (wholeRegion() ? '지금은 화면 전체를 찍어요. 끌어서 고르면 그곳만 담겨요.' : '고른 곳이에요. 이 부분만 찍어요.') : captureState.state === 'ready' ? (regionConfirmed ? '정한 곳이에요. 이 부분만 담겨요.' : '살펴본 뒤 「이곳으로 정하기」를 눌러 주세요.') : '녹화를 시작할 때 정한 곳만 담겨요.';
  }
  function scheduleRegionPreview() {
    const v = $('stageVideo'); if (regionPreviewRequest || !regionPreviewVisible() || v.paused || v.ended) return;
    const tick = () => { regionPreviewRequest = null; if (!regionPreviewVisible()) return; drawRegionPreview(); scheduleRegionPreview(); };
    regionPreviewRequest = typeof v.requestVideoFrameCallback === 'function' ? {kind: 'video', id: v.requestVideoFrameCallback(tick)} : {kind: 'raf', id: requestAnimationFrame(tick)};
  }
  function syncRegionPreview() { regionPreview.hidden = !regionPreviewVisible(); if (regionPreview.hidden) { cancelRegionPreview(); return; } drawRegionPreview(); scheduleRegionPreview(); }
  function renderRegionOverlay() {
    const overlay = $('captureRegionOverlay'), box = $('captureRegionBox'), v = $('stageVideo'), wrap = $('stageWrap');
    const show = regionTool() && !v.hidden && v.videoWidth && (captureActive() || recording?.region) && captureState.state !== 'selecting';
    overlay.hidden = !show; syncRegionPreview(); if (!show) return;
    const vr = v.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
    Object.assign(overlay.style, {left: vr.left - wr.left + wrap.scrollLeft + 'px', top: vr.top - wr.top + wrap.scrollTop + 'px', width: vr.width + 'px', height: vr.height + 'px'});
    const r = recording?.region || captureRegion;
    Object.assign(box.style, {left: r.x * vr.width + 'px', top: r.y * vr.height + 'px', width: r.w * vr.width + 'px', height: r.h * vr.height + 'px'});
    overlay.classList.toggle('passive', !regionEditable());
  }
  function regionPoint(e) { const r = $('captureRegionOverlay').getBoundingClientRect(); return {x: clamp((e.clientX - r.left) / r.width, 0, 1), y: clamp((e.clientY - r.top) / r.height, 0, 1)}; }
  $('captureRegionOverlay').addEventListener('pointerdown', e => {
    if (!regionEditable() || e.button !== 0) return;
    regionPointer = {start: regionPoint(e), previous: clone(captureRegion)}; invalidateRegionConfirmation(); e.currentTarget.setPointerCapture(e.pointerId); e.preventDefault();
  });
  $('captureRegionOverlay').addEventListener('pointermove', e => {
    if (!regionPointer) return; const p = regionPoint(e), s = regionPointer.start, size = regionSourceSize();
    setRegionPixels({x: Math.min(s.x, p.x) * size.width, y: Math.min(s.y, p.y) * size.height, w: Math.max(16, Math.abs(s.x - p.x) * size.width), h: Math.max(16, Math.abs(s.y - p.y) * size.height)});
  });
  $('captureRegionOverlay').addEventListener('pointerup', e => {
    if (!regionPointer) return; regionPointer = null; try { e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
    updateRegionConfirmationUI(); if (tool === 'region') toast('녹화할 곳을 골랐어요. 「이곳으로 정하기」를 눌러 주세요.');
  });
  $('captureRegionOverlay').addEventListener('pointercancel', () => { if (regionPointer) captureRegion = regionPointer.previous; regionPointer = null; updateRegionFields(); renderRegionOverlay(); });
  $('stageVideo').addEventListener('loadedmetadata', () => { if (regionTool()) { renderSettings(); renderRegionOverlay(); } });
  $('stageVideo').addEventListener('resize', () => {
    const size = regionSourceSize();
    if (confirmedSourceSize && (size.width !== confirmedSourceSize.width || size.height !== confirmedSourceSize.height) && captureState.state === 'ready') invalidateRegionConfirmation();
    renderRegionOverlay(); if (regionEditable()) renderSettings();
  });
  for (const event of ['play', 'seeked', 'timeupdate']) $('stageVideo').addEventListener(event, syncRegionPreview);
  $('stageVideo').addEventListener('pause', () => { cancelRegionPreview(); drawRegionPreview(); });
  $('stageWrap').addEventListener('scroll', renderRegionOverlay);

  /* 녹화 쪽에서 이미 알린 오류(reported)와 스스로 그만둔 것은 다시 띄우지 않는다. */
  const captureFail = e => { if (e && !e.reported && e.name !== 'AbortError' && e.message) toast(e.message, 'error'); };

  /* ── 녹화 ─────────────────────────────────────────────────────────── */
  async function startRecording() {
    if (tool === 'region') {
      if (regionPointer) { toast('끌기를 마친 뒤 녹화를 시작해 주세요.'); return; }
      const size = regionSourceSize();
      if (!regionConfirmed || !confirmedRegion) { toast('녹화할 곳을 고르고 「이곳으로 정하기」를 먼저 눌러 주세요.'); return; }
      if (size.width !== confirmedSourceSize?.width || size.height !== confirmedSourceSize?.height) { invalidateRegionConfirmation(); toast('공유한 화면의 크기가 바뀌었어요. 녹화할 곳을 다시 정해 주세요.'); return; }
      recordingRegion = clone(confirmedRegion);
    } else recordingRegion = null;
    try { await capture.start(recordSettings); } catch (e) { captureFail(e); }
  }
  const timerEl = () => $('settings').querySelector('.ml-status__time');
  const capture = new window.GifCapture({
    onState: info => {
      const changed = info.state !== captureState.state || info.remaining !== captureState.remaining; captureState = info; tellDirect(info);
      if (info.result) {
        clearRecording();
        recording = {...info.result, region: info.mode === 'region' ? clone(recordingRegion || captureRegion) : null, fromFile: false, name: '녹화', url: URL.createObjectURL(info.result.blob)};
        extractSettings = {start: 0, end: Math.round(Math.max(.02, Math.min(info.result.duration, info.maxSeconds || 60)) * 100) / 100};
        toast('녹화를 마쳤어요. 쓸 구간을 고른 뒤 「장면으로 가져오기」를 눌러 주세요.');
      }
      renderStatus(); if (changed && ['record', 'tab', 'region', 'snapshot'].includes(tool)) renderSettings();
      const timer = timerEl(); if (timer) timer.textContent = time((info.elapsed || 0) * 1000);
      if (changed || info.result) renderCanvas();
    },
    onPreview: stream => {
      const v = $('stageVideo'); v.removeAttribute('src'); v.srcObject = stream; v.hidden = !stream;
      if (stream) { v.controls = false; v.play().then(renderRegionOverlay).catch(() => {}); } else { v.pause(); $('captureRegionOverlay').hidden = true; syncRegionPreview(); }
    },
    onProgress: info => { captureState = {...captureState, ...info}; const el = timerEl(); if (el) el.textContent = time((info.elapsed || 0) * 1000); if (info.message) toast(info.message); },
    onError: error => toast(error.message || String(error), 'error')
  });
  async function selectCapture(mode) {
    if (busy || captureActive()) { toast('지금 공유를 끝낸 뒤 새 화면을 골라 주세요.'); return; }
    if (!TOOLS.includes(mode) || !['record', 'tab', 'region', 'snapshot'].includes(mode)) mode = 'record';
    if (recording) clearRecording();
    captureRegion = {x: 0, y: 0, w: 1, h: 1}; recordingRegion = null; regionPointer = null; invalidateRegionConfirmation(); setTool(mode);
    try { await capture.select(mode); } catch (e) { captureFail(e); }
  }
  /* ── 화면에서 바로 고르기(설치판) ── 이 창을 숨기고 컴퓨터 화면 위에서 끌어 고른다. 고른 뒤의 녹화 · 찍기는 웹판과 같은 길이다.
     direct: null | 'pick'(고르는 중) | 'record' | 'shot' */
  function endDirect() { if (!direct) return; direct = null; host.capture.regionEnd().catch(() => {}); renderSettings(); renderRegionOverlay(); }
  function tellDirect(info) {
    if (direct !== 'record') return;
    if (info.state === 'ready') { queueMicrotask(() => { if (direct === 'record') { capture.close(); endDirect(); } }); return; }   // 시작 전에 그만둠
    if (['recorded', 'idle'].includes(info.state)) { endDirect(); return; }
    host.capture.regionStatus({state: info.state, remaining: info.remaining || 0, elapsed: info.elapsed || 0, max: info.maxSeconds || 0}).catch(() => {});
  }
  async function nearCaptureStart(mode) {
    if (!nearCapture() || busy || direct) return;
    if (captureActive()) { toast('지금 공유를 끝낸 뒤 새로 골라 주세요.'); return; }
    if (mode === 'snapshot' && count() >= LIMIT.frames) { toast(`장면은 ${LIMIT.frames}장까지 넣을 수 있어요.`); return; }
    setTool(mode); direct = 'pick';
    try {
      const r = await host.capture.region({purpose: mode === 'snapshot' ? 'shot' : 'record'});
      if (!r.ok) { if (r.error !== 'cancelled') toast(r.message || '화면에서 고르지 못했어요.', 'error'); return; }
      if (recording) clearRecording();
      await capture.select(mode, {picked: true});
      const {width: W, height: H} = regionSourceSize(), {rect, display} = r.value;
      captureRegion = {x: rect.x, y: rect.y, w: rect.w, h: rect.h};
      if (!W || !H || Math.abs(W / H / (display.width / display.height) - 1) > .02) {      // 받은 화면의 모양이 다르면 엉뚱한 곳이 담길 수 있다
        endDirect(); invalidateRegionConfirmation(); renderSettings(); toast('화면 크기가 달라서 바로 시작하지 않았어요. 미리보기에서 담을 곳을 확인해 주세요.'); return;
      }
      if (mode === 'snapshot') { direct = 'shot'; await takeSnapshot(); capture.close(); return; }
      confirmedRegion = clone(captureRegion); confirmedSourceSize = {width: W, height: H}; regionConfirmed = true; direct = 'record';
      await startRecording();
    } catch (e) { captureFail(e); }
    finally { if (direct !== 'record' || !captureActive()) endDirect(); }
  }
  link.on('ss:region', payload => {
    if (direct !== 'record' || !payload) return;
    if (payload.action === 'stop') capture.stop().catch(captureFail);
    else if (payload.action === 'pause') { if (!capture.pause()) capture.resume(); }
  });
  async function importRecording() {
    if (!recording || busy || captureActive()) return;
    const start = Number($('extractStart')?.value ?? extractSettings.start), end = Number($('extractEnd')?.value ?? extractSettings.end), fromFile = !!recording.fromFile;
    if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end <= start || end > recording.duration + .15) { toast('영상 길이 안에서, 시작보다 큰 끝 시간을 넣어 주세요.'); return; }
    if (Math.ceil((end - start) * state.out.fps) > LIMIT.frames - count()) { toast(`장면은 모두 ${LIMIT.frames}장까지예요. 구간을 줄이거나 1초에 꺼내는 장 수를 낮춰 주세요.`); return; }
    const signal = beginTask('영상에서 장면을 꺼내고 있어요'), prepared = [];
    try {
      const extracted = await window.extractGifFrames(recording.blob, {start, end, fps: state.out.fps, width: state.out.width, region: recording.region || undefined, maxFrames: LIMIT.frames - count(), signal,
        onProgress: p => progress(p.message || `${p.current || p.done || 0} / ${p.total || 0} 장면을 꺼내고 있어요.`, p.current || p.done || 0, p.total || 0)});
      for (const [i, f] of extracted.frames.entries()) {
        if (signal.aborted) throw abortError();
        const id = await prepareSource(f.blob, `${fromFile ? '영상' : '녹화'} 장면 ${String(i + 1).padStart(3, '0')}.png`); prepared.push(frameFromSource(id, f.delay));
        progress(`${i + 1} / ${extracted.frames.length} 장면을 준비하고 있어요.`, i + 1, extracted.frames.length);
      }
      if (signal.aborted) throw abortError();
      addPrepared(prepared, `장면 ${prepared.length}장을 가져왔어요.`); clearRecording(); setTool(fromFile ? 'frames' : 'crop', true);
    } catch (e) { dropPrepared(prepared); toast(e.name === 'AbortError' ? '장면 꺼내기를 그만뒀어요. 영상은 그대로 다시 쓸 수 있어요.' : e.message, e.name === 'AbortError' ? '' : 'error'); }
    finally { finishTask(); }
  }
  async function takeSnapshot() {
    if (busy) return; if (count() >= LIMIT.frames) { toast(`장면은 ${LIMIT.frames}장까지 넣을 수 있어요.`); return; }
    const signal = beginTask('지금 화면을 한 장 담고 있어요');
    try {
      const f = await capture.snapshot(tool === 'snapshot' ? captureRegion : undefined); if (signal.aborted) throw abortError();
      const id = await prepareSource(f.blob, `화면 ${String(count() + 1).padStart(3, '0')}.png`);
      if (signal.aborted || count() >= LIMIT.frames) { collectSources(); throw abortError(); }
      addPrepared([frameFromSource(id)], '지금 화면을 한 장 담았어요.');
    } catch (e) { if (e.name === 'AbortError') toast('한 장 찍기를 그만뒀어요.'); else captureFail(e); }
    finally { finishTask(); }
  }

  /* ── 만들기 · 저장 ────────────────────────────────────────────────── */
  function safeTitle() { return state.title.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').trim().slice(0, 80) || '송쌤과학_모션랩'; }
  function stamp() { const now = new Date(); return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-'); }
  function fileName(ext = result?.ext || FORMAT[state.out.format].ext) { return `${safeTitle()}_${stamp()}.${ext}`; }
  async function encodeOnce(sequence, eff, signal, label) {
    const c = cropPixels(), format = eff.format, mp4 = format === 'mp4';
    let w = Math.max(16, Math.round(c.w * eff.scale)), h = Math.max(16, Math.round(c.h * eff.scale));
    if (mp4) { w -= w & 1; h -= h & 1; }
    const scaled = w !== c.w || h !== c.h, total = sequence.length, loop = state.out.repeat;
    let sink = null, pad = null;
    const say = (i, word) => progress(`${label}${word} ${i} / ${total}`, i, total);
    try {
      if (format === 'gif') {
        exporter = new window.GifExport({onProgress: p => { if (p.phase === 'encoding') say(p.done, '색을 고르고 있어요'); }});
        await exporter.start({width: w, height: h, colors: eff.colors, repeat: loop === 'once' ? -1 : loop === 'infinite' ? 0 : Math.max(1, state.out.count - 1), dedupe: state.out.dedupe,
          dither: eff.dither, diff: eff.diff !== 'off', fuzz: eff.diff === 'near' ? 8 : 0, total, signal});
      } else if (format === 'webp') sink = new Media.WebPAnim({width: w, height: h, loop: loop === 'once' ? 1 : loop === 'infinite' ? 0 : state.out.count, quality: eff.quality});
      else {
        const average = sequence.reduce((sum, f) => sum + f.delay, 0) / total;
        sink = await Media.Mp4Video.create({width: w, height: h, quality: eff.quality, fps: clamp(Math.round(1000 / average), 2, 30), bitrate: eff.bitrate});
      }
      for (const [i, frame] of sequence.entries()) {
        if (signal.aborted) throw abortError();
        say(i, '장면을 그리고 있어요');
        let rendered = await compose(frame);
        if (scaled) {
          if (!pad) { pad = document.createElement('canvas'); pad.width = w; pad.height = h; }
          const px = pad.getContext('2d', {willReadFrequently: true}); px.imageSmoothingQuality = 'high'; px.drawImage(rendered, 0, 0, rendered.width, rendered.height, 0, 0, w, h);
          rendered.width = 0; rendered.height = 0; rendered = pad;
        }
        if (format === 'gif') await exporter.addFrame(rendered.getContext('2d', {willReadFrequently: true}).getImageData(0, 0, w, h).data, frame.delay);
        else await sink.add(rendered, frame.delay);
        if (rendered !== pad) { rendered.width = 0; rendered.height = 0; }
        if (format !== 'gif' && i % 8 === 7) await sleep(0);
      }
      progress(`${label}파일로 묶고 있어요.`, total, total);
      const encoded = format === 'gif' ? await exporter.finish() : await sink.finish();
      if (signal.aborted) throw abortError();
      return {...encoded, format, ext: FORMAT[format].ext, eff: {...eff}};
    } finally {
      if (format === 'gif') { exporter?.cancel(); exporter = null; } else sink?.close?.();
      if (pad) { pad.width = 0; pad.height = 0; }
    }
  }
  /* 용량이 목표를 넘으면: 화질에 영향이 적은 것부터 줄인다(바뀐 곳만 담기 → 크기 → 색 수). */
  function shrink(eff, ratio, baseWidth) {
    const next = {...eff};
    if (eff.format === 'mp4') { next.bitrate = Math.max(120000, Math.round((eff.bitrate || 2000000) / ratio * .92)); if (next.bitrate <= 150000) next.scale = eff.scale * .8; }
    else if (eff.format === 'webp') {
      const q = typeof eff.quality === 'number' ? eff.quality : ({low: .68, mid: .82, high: .93})[eff.quality] || .82;
      if (q > .55) { next.quality = Math.max(.5, q - .14); next.scale = eff.scale * clamp(Math.sqrt(1 / ratio) * 1.08, .3, 1); }
      else next.scale = eff.scale * clamp(Math.sqrt(1 / ratio) * .95, .3, .95);
    } else {
      const loosened = eff.diff === 'off' || eff.dither;
      if (eff.diff === 'off') next.diff = 'exact';
      next.dither = false;
      if (ratio > 1.25 && next.diff !== 'near') next.diff = 'near';
      if (ratio > 2 && eff.colors > 64) next.colors = eff.colors > 128 ? 128 : 64;
      next.scale = eff.scale * clamp(Math.sqrt(1 / ratio) * (loosened || next.diff !== eff.diff ? 1.06 : .95), .3, loosened ? 1 : .95);
    }
    if (baseWidth * next.scale < 120) return null;
    return next;
  }
  function effNote(eff, built) {
    const o = state.out, parts = [];
    if (eff.scale < .999) parts.push(`${built.width} × ${built.height} px`);
    if (eff.format === 'gif') { if (eff.colors !== o.colors) parts.push(`${eff.colors}색`); if (eff.diff !== o.diff) parts.push('바뀐 곳만 담기'); if (eff.dither !== o.dither) parts.push('색 띠 줄이기 끔'); }
    else if (eff.format === 'webp' && eff.quality !== o.vq) parts.push('화질 낮춤');
    else if (eff.format === 'mp4' && eff.bitrate) parts.push('화질 낮춤');
    return parts.length ? `용량을 맞추려고 바꾼 것: ${parts.join(' · ')}` : '';
  }
  async function build(sequence, signal) {
    const o = state.out, c = cropPixels(), targetBytes = o.target > 0 ? Math.round(o.target * 1048576) : 0, duration = sequence.reduce((sum, f) => sum + f.delay, 0) / 1000;
    let eff = {format: o.format, scale: 1, colors: o.colors, dither: o.dither, diff: o.diff, quality: o.vq, bitrate: 0};
    if (targetBytes && o.format === 'mp4') {
      const fps = clamp(Math.round(sequence.length / Math.max(.05, duration)), 2, 30), w = c.w - (c.w & 1), h = c.h - (c.h & 1);
      const wanted = w * h * fps * ({low: .07, mid: .13, high: .24})[o.vq];
      const cap = Math.round(targetBytes * 8 / Math.max(.5, duration) * .9);
      if (cap < wanted) eff.bitrate = Math.max(120000, cap);
    }
    let best = null;
    for (let attempt = 1; attempt <= 6; attempt++) {
      const built = await encodeOnce(sequence, eff, signal, targetBytes && attempt > 1 ? `용량 맞추기 ${attempt}번째 · ` : '');
      if (!best || built.blob.size < best.blob.size) best = built;
      if (!targetBytes || built.blob.size <= targetBytes) { best = built; break; }
      const next = shrink(eff, built.blob.size / targetBytes, c.w); if (!next) break; eff = next;
    }
    best.note = targetBytes ? (best.blob.size > targetBytes ? `목표 ${o.target} MB보다 커요. 장면을 솎거나 길이를 줄여 보세요.` : effNote(best.eff, best)) : '';
    best.over = !!targetBytes && best.blob.size > targetBytes;
    return best;
  }
  async function makeAndSave() {
    if (locked() || !count() || captureActive()) return false;
    if (overlayDraft) applyDraft();
    const sequence = frameSequence(), format = state.out.format, label = FORMAT[format].label;
    if (sequence.length > LIMIT.frames) { toast(`갔다가 돌아오는 장면까지 모두 ${LIMIT.frames}장을 넘지 않게 줄여 주세요.`); return false; }
    if (format === 'mp4' && !Media.Mp4Video.supported()) { toast('이 브라우저는 MP4로 저장하지 못해요. GIF나 WebP로 저장해 주세요.'); return false; }
    const signal = beginTask(`${label} 파일을 만들고 있어요`), started = performance.now();
    try {
      if (state.frames.some(f => f.annotations.some(a => a.type === 'text'))) await Promise.race([document.fonts?.load(`700 24px Paperlogy`), sleep(1500)]).catch(() => {});
      const built = await build(sequence, signal);
      releaseResult();
      result = {...built, url: URL.createObjectURL(built.blob), seconds: (performance.now() - started) / 1000};
      result.name = fileName(result.ext); dirty = false;
      finishTask(); showResult();
      await saveResult(true);
      if (result?.over) toast(result.note, 'error');
      return true;
    } catch (e) {
      if (busy) finishTask();
      if (e.name === 'AbortError' || signal.aborted) toast('만들기를 그만뒀어요. 장면은 그대로예요.');
      else toast(`${label} 파일을 만들지 못했어요. ${e.message || ''} 크기나 장면 수를 줄여 다시 해 보세요.`, 'error');
      return false;
    } finally { if (busy) finishTask(); }
  }
  function downloadBlob(url, name) { const a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); }
  async function saveResult(first) {
    if (!result) { toast('먼저 저장 단추로 파일을 만들어 주세요.'); return false; }
    const name = result.name || fileName(result.ext);
    if (host?.files?.save) {
      const saved = await host.files.save({name, data: await result.blob.arrayBuffer()});
      if (!saved.ok) { if (saved.error !== 'cancelled') UI.toast(saved.message || '저장하지 못했어요. 다시 해 보세요.', {type: 'error'}); return false; }
      try { host.recent?.add?.({tool: 'gif', name: saved.value.name}); } catch {}
      toast(`「${saved.value.folderName}」 폴더에 ${saved.value.name} 파일로 저장했어요.`); return true;
    }
    downloadBlob(result.url, name);
    toast(first ? `${name} 파일로 저장했어요.` : `${name} 파일로 다시 저장했어요.`); return true;
  }
  function showResult() {
    const panel = $('resultPanel'); panel.replaceChildren(); panel.hidden = false; stageMode('result');
    const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
    const view = document.createElement('div'); view.className = 'ml-result__view';
    let media, toggle = null;
    if (result.format === 'mp4') { media = document.createElement('video'); media.src = result.url; media.controls = true; media.loop = true; media.muted = true; media.playsInline = true; media.autoplay = !reduced; }
    else {
      media = document.createElement('img'); media.alt = '만든 결과 미리보기';
      if (reduced) {
        media.hidden = true; toggle = document.createElement('button'); toggle.type = 'button'; toggle.className = 'ss-btn'; toggle.id = 'resultPreviewToggle'; toggle.textContent = '미리 보기 재생'; toggle.setAttribute('aria-pressed', 'false');
        const url = result.url;
        toggle.addEventListener('click', () => { const start = media.hidden; if (start) { media.src = url; media.hidden = false; } else { media.removeAttribute('src'); media.hidden = true; } toggle.textContent = start ? '미리 보기 멈춤' : '미리 보기 재생'; toggle.setAttribute('aria-pressed', String(start)); });
      } else media.src = result.url;
    }
    media.id = 'resultPreview'; view.append(media); if (toggle) view.append(toggle);
    const info = document.createElement('div'); info.className = 'ml-result__info';
    const [value, unit] = sizeParts(result.blob.size);
    const text = document.createElement('div'); text.className = 'ml-result__text';
    text.innerHTML = `<p class="ss-figure ss-figure--value">${value}<small>${unit}</small></p><p class="ml-desc ss-num" id="resultMeta">${FORMAT[result.format].label} · ${result.width} × ${result.height} px · 장면 ${result.frameCount}장 · ${time(result.duration)}</p>`;
    const name = document.createElement('p'); name.className = 'ml-result__name'; name.id = 'resultName'; name.textContent = result.name; text.append(name);
    if (result.note) { const note = document.createElement('p'); note.className = 'ss-help' + (result.over ? ' ss-help--error' : ''); note.textContent = result.note; text.append(note); }
    const actions = document.createElement('div'); actions.className = 'ss-cluster';
    actions.innerHTML = btn('download', UI.icon('save') + '다시 저장') + btn('closeResult', '닫고 계속 고치기');
    info.append(text, actions); panel.append(view, info);
    if (narrow()) panel.scrollIntoView({behavior: reduced ? 'auto' : 'smooth', block: 'nearest'});
  }
  async function savePng() {
    const f = activeFrame(); if (!f || locked()) return;
    try { const canvas = await compose(f), blob = await canvasBlob(canvas), name = `${safeTitle()}_장면${String(cursor + 1).padStart(3, '0')}.png`; canvas.width = 0;
      if (host?.files?.save) { const saved = await host.files.save({name, data: await blob.arrayBuffer()}); if (!saved.ok) { if (saved.error !== 'cancelled') UI.toast(saved.message, {type: 'error'}); return; } toast(`「${saved.value.folderName}」 폴더에 ${saved.value.name} 파일로 저장했어요.`); return; }
      const url = URL.createObjectURL(blob); downloadBlob(url, name); setTimeout(() => URL.revokeObjectURL(url), 4000); toast(`${name} 파일로 저장했어요.`);
    } catch (e) { toast(e.message || '장면을 저장하지 못했어요. 다시 해 보세요.', 'error'); }
  }

  /* ── 보내기 · 받기(다른 도구와) ───────────────────────────────────── */
  function sendDialog() {
    if (!count() || locked()) return;
    const peer = UI.tool('image');
    showModal('지금 장면 보내기', `<p>${cursor + 1}번째 장면을 PNG 사진 한 장으로 보내요. 넣은 글자와 표시도 함께 담겨요.</p>
      <div class="ml-sendlist"><button type="button" class="ss-send" data-action="sendTo" data-value="image"><span class="ss-mark" data-ss-tool="gif">${UI.icon('gif')}</span><span class="ss-send__arrow">→</span><span class="ss-mark" data-ss-tool="image">${UI.icon('image')}</span>${esc(peer ? peer.name.replace('송쌤과학 ', '') : '포토랩')}에서 고치기</button>
      ${btn('savePng', UI.icon('save') + 'PNG 파일로 저장')}</div>
      <p class="ss-help">${UI.env.mode === 'alone' ? '보내면 새 탭이 열려요. 파일은 이 브라우저 안에서만 옮겨요.' : '보낸 뒤 왼쪽에서 그 도구를 누르면 이어서 고칠 수 있어요.'}</p>`);
  }
  async function sendTo(to) {
    const f = activeFrame(); if (!f || locked()) return;
    try {
      const canvas = await compose(f), blob = await canvasBlob(canvas), name = `${safeTitle()}_장면${String(cursor + 1).padStart(3, '0')}.png`; canvas.width = 0;
      const sent = await link.handoff(to, [{name, type: 'image/png', size: blob.size, blob}], {intent: 'open', meta: {title: state.title, frame: cursor + 1}});
      const label = (UI.tool(to)?.name || '').replace('송쌤과학 ', '') || '다른 도구';
      if (sent.ok) { closeModal(); toast(sent.value?.delivered === 'tab' ? `${label}을 새 탭으로 열었어요.` : `${label}으로 보냈어요.`); }
      else UI.toast(sent.message || '보내지 못했어요. PNG로 저장한 뒤 그 도구에서 열어 주세요.', {type: 'error', action: {label: 'PNG 저장', run: savePng}});
    } catch (e) { toast(e.message || '보내지 못했어요. 다시 해 보세요.', 'error'); }
  }
  async function handoffFile(item) {
    if (item.blob instanceof Blob) return new File([item.blob], item.name || '받은 파일', {type: item.type || item.blob.type});
    if (item.token && host?.files?.read) {
      const got = await host.files.read({token: item.token, name: item.name, size: item.size || 0, type: item.type || '', modified: 0});
      if (!got.ok) throw new Error(got.message || '파일을 읽지 못했어요.');
      return new File([got.value], item.name || '받은 파일', {type: item.type || ''});
    }
    throw new Error('받은 파일이 비어 있어요. 다시 보내 주세요.');
  }
  link.on('ss:handoff', async payload => {
    if (!payload || payload.to && payload.to !== 'gif') return;
    const ack = (ok, message) => link.send('ss:handoff:ack', {handoffId: payload.handoffId, ok, ...(message ? {message} : {})}, payload.from || 'shell');
    if (payload.handoffId) { if (seenHandoffs.has(payload.handoffId)) return; seenHandoffs.add(payload.handoffId); }
    if (!Array.isArray(payload.files) || !payload.files.length) { ack(false, '받은 파일이 없어요.'); return; }
    if (locked() || captureActive()) { toast('다른 도구가 보낸 파일이 왔지만, 하던 일이 끝나지 않아 받지 못했어요. 끝난 뒤 다시 보내 주세요.'); ack(false, '모션랩이 다른 일을 하고 있어요. 끝난 뒤 다시 보내 주세요.'); return; }
    try {
      const files = []; for (const item of payload.files) files.push(await handoffFile(item));
      const usable = files.filter(f => isVideoFile(f) || isImageFile(f));
      if (!usable.length) { ack(false, '모션랩은 사진과 영상만 받을 수 있어요.'); toast('받은 파일은 모션랩에서 쓸 수 없는 형식이에요. 사진이나 영상을 보내 주세요.'); return; }
      const range = payload.meta && Number.isFinite(Number(payload.meta.start)) ? {start: Number(payload.meta.start), end: Number(payload.meta.end)} : null;
      const ok = await importFiles(usable, {range});
      ack(!!ok, ok ? '' : '받은 파일을 열지 못했어요.');
    } catch (e) { ack(false, e.message || '파일을 받지 못했어요. 다시 보내 주세요.'); toast(e.message || '파일을 받지 못했어요. 다시 보내 주세요.', 'error'); }
  });
  link.on('ss:handoff:ack', payload => { if (payload && payload.ok === false) UI.toast(payload.message || '받는 쪽에서 파일을 열지 못했어요.', {type: 'error'}); });

  /* ── 설치판에서만 되는 것(웹에서는 「설치판」 배지가 붙고 까닭을 알려 준다) ── */
  const hotkeyButton = () => btn('hotkey', `${tool === 'snapshot' ? '찍기' : '녹화'} 단축키 ${hotkeyOn() ? '끄기' : '켜기'}`, false, 'ss-btn--block', 'data-ss-desktop="capture.hotkey" data-ss-why="다른 창에서도 듣는 녹화 단축키는 설치판에서 쓸 수 있어요."');
  const nearCapture = () => !!(host?.has?.('capture.region') && host.capture?.region);
  const hotkeyOn = () => { try { return localStorage.getItem('gif.hotkey') === '1'; } catch { return false; } };
  async function toggleHotkey(force) {
    if (!host?.capture?.hotkey || !host.has?.('capture.hotkey')) return;
    const on = force ?? !hotkeyOn(), done = await host.capture.hotkey('motion-record', on ? 'CommandOrControl+Shift+G' : null);
    if (!done.ok) { UI.toast(done.message || '단축키를 정하지 못했어요.', {type: 'error'}); return; }
    try { localStorage.setItem('gif.hotkey', on ? '1' : '0'); } catch {}
    if (force === undefined) { renderSettings(); toast(on ? tool === 'snapshot' ? `어느 창에서나 ${MOD}+Shift+G로 찍을 곳을 골라요.` : `어느 창에서나 ${MOD}+Shift+G로 녹화를 시작하고 멈춰요.` : '녹화 단축키를 껐어요.'); }
  }
  link.on('ss:hotkey', payload => {
    if (!payload || payload.name !== 'motion-record' || busy) return;
    const s = captureState.state;
    if (['recording', 'paused', 'countdown'].includes(s)) capture.stop().catch(() => {});
    else if (direct) return;
    else if (s === 'ready') startRecording();
    else if (s === 'snapshot') takeSnapshot();
    else if (nearCapture() && regionTool()) nearCaptureStart(tool);
    else if (!captureActive()) selectCapture('record');
  });
  function runHostJob(job, signal, label) {
    return new Promise((resolve, reject) => {
      host.media.run(job).then(started => {
        if (!started.ok) { reject(new Error(started.message || '만들기를 시작하지 못했어요.')); return; }
        const id = started.value.jobId;
        const off = link.on('ss:job', p => {
          if (!p || p.jobId !== id) return;
          if (p.phase === 'run') progress(label, clamp(p.progress, 0, 1), 1);
          else { off(); if (p.phase === 'done') resolve(p.result); else reject(p.phase === 'cancelled' ? abortError() : new Error(p.message || '만들지 못했어요.')); }
        });
        signal.addEventListener('abort', () => { host.media.cancel(id); }, {once: true});
      }, reject);
    });
  }
  /* 설치판: 브라우저가 만든 고화질 MP4를 재료로, 컴퓨터의 ffmpeg가 색을 두 번 훑어 고른 GIF와 WebP를 함께 만든다. */
  async function hostFineSave() {
    if (!host?.has?.('media.ffmpeg') || !host.media?.run) { toast('더 고운 GIF는 설치판에서 쓸 수 있어요.'); return; }
    if (locked() || !count() || captureActive()) return;
    if (overlayDraft) applyDraft();
    const sequence = frameSequence(), o = state.out, signal = beginTask('더 고운 GIF를 만들고 있어요');
    try {
      const video = await encodeOnce(sequence, {format: 'mp4', scale: 1, quality: 'high', bitrate: 0}, signal, '재료 영상 · ');
      const saved = await host.files.save({name: `${safeTitle()}_${stamp()}.mp4`, data: await video.blob.arrayBuffer()});
      if (!saved.ok) throw new Error(saved.message || '재료 영상을 저장하지 못했어요.');
      const input = {token: saved.value.token, name: saved.value.name, size: saved.value.size, type: 'video/mp4', modified: Date.now()};
      const loop = o.repeat === 'once' ? -1 : o.repeat === 'infinite' ? 0 : Math.max(1, o.count - 1);
      const jobs = [
        {name: `${safeTitle()}_${stamp()}.gif`, args: ['-vf', `split[a][b];[a]palettegen=max_colors=${o.colors}:stats_mode=diff[p];[b][p]paletteuse=dither=${o.dither ? 'sierra2_4a' : 'none'}:diff_mode=rectangle`, '-loop', String(loop), '{out}']},
        {name: `${safeTitle()}_${stamp()}.webp`, args: ['-c:v', 'libwebp', '-q:v', '82', '-loop', String(loop < 0 ? 1 : loop === 0 ? 0 : loop + 1), '{out}']}
      ];
      for (const job of jobs) await runHostJob({inputs: [input], args: job.args, output: {name: job.name}, durationMs: video.duration}, signal, `${job.name} 파일을 만들고 있어요.`);
      dirty = false; toast(`「${saved.value.folderName}」 폴더에 GIF · MP4 · WebP 세 파일로 저장했어요.`);
    } catch (e) { toast(e.name === 'AbortError' ? '만들기를 그만뒀어요.' : (e.message || '만들지 못했어요.') + ' 위의 저장 단추로 다시 해 보세요.', e.name === 'AbortError' ? '' : 'error'); }
    finally { finishTask(); }
  }

  /* ── 창 ───────────────────────────────────────────────────────────── */
  function showModal(title, html) { const d = $('modalOverlay'); $('modalTitle').textContent = title; $('modalBody').innerHTML = html; UI.mount(d); d.hidden = false; if (!d.open) d.showModal(); $('modalBody').scrollTop = 0; }
  function closeModal() { const d = $('modalOverlay'); if (d.open) d.close(); d.hidden = true; }
  function newProject() {
    if (locked()) return;
    const reset = () => {
      capture.close(); captureRegion = {x: 0, y: 0, w: 1, h: 1}; recordingRegion = null; regionPointer = null; invalidateRegionConfirmation();
      stopPlayback(); clearRecording(); releaseResult();
      state = {frames: [], out: loadOptions(), crop: null, title: TITLE0}; undo = []; redo = []; selected.clear(); cursor = 0; dirty = false; overlayDraft = null;
      Object.assign(annoForm, {text: '', x: null, y: null, w: null, h: null}); collectSources(); tool = 'images'; closeModal(); render(); setTool('images');
    };
    if (count() || recording) showModal('새 작업을 시작할까요?', `<p>지금 넣은 사진과 녹화는 지워져요. 필요한 것은 먼저 저장해 주세요.</p><div class="ml-two">${btn('dismissModal', '계속 고치기')}${btn('confirmNew', '새 작업 시작', false, 'ss-btn--danger')}</div>`);
    else reset();
    newProject.reset = reset;
  }
  function help() {
    const name = (UI.tool('gif')?.name || '송쌤과학 모션랩');
    showModal(`${name.replace('송쌤과학 ', '')} 도움말`, `<h3>파일은 어디로 가나요?</h3>
<p>사진·화면 녹화·글자는 모두 이 브라우저 안에서만 처리해요. 서버로 보내지 않고 로그인도 없어요. 바깥에서 받는 것은 글꼴(Paperlogy)뿐이고, 글꼴을 받지 못해도 그대로 쓸 수 있어요.</p>
<h3>세 걸음이면 돼요</h3>
<ol><li>사진·영상을 넣거나 화면을 녹화해요.</li><li>장면의 순서·시간·크기를 다듬고 글자를 넣어요.</li><li>위의 저장 단추를 누르면 만들고 바로 저장해요.</li></ol>
<h3>넣을 수 있는 것</h3>
<p>사진(PNG · JPEG · WebP), 움직이는 그림(GIF · WebP · PNG), 영상(MP4 · WebM · MOV). 영상은 쓸 구간을 골라 장면으로 꺼내요. 장면은 모두 ${LIMIT.frames}장, 긴 쪽 ${LIMIT.side} px, 사진 한 장 50 MB, 영상 500 MB까지예요.</p>
<h3>화면 녹화</h3>
<p>PC의 Chrome · Edge에서 돼요. 브라우저가 띄우는 창에서 화면·창·탭을 직접 골라요. 맥에서는 처음에 화면 기록 허용을 물어볼 수 있어요. 한 번에 15 · 30 · 60초까지 녹화하고, 소리는 담기지 않아요. 「화면 일부만 녹화」와 「한 장씩 찍기」는 공유한 화면에서 네모로 고른 곳만 담아요.</p>
<h3>저장 형식</h3>
<table><tbody><tr><th>GIF</th><td>어디에나 넣을 수 있어요. 「바뀐 곳만 담기」로 용량을 줄이고, 「색 띠 줄이기」로 사진을 부드럽게 해요.</td></tr><tr><th>MP4</th><td>가장 작고 색이 고와요. 소리는 없어요.</td></tr><tr><th>WebP</th><td>GIF보다 작고 고와요. 오래된 프로그램에서는 안 열릴 수 있어요.</td></tr></tbody></table>
<p>「용량 맞추기」를 켜면 정한 크기 아래가 되도록 크기·색 수·화질을 스스로 줄여 다시 만들어요.</p>
<h3>웹판과 설치판</h3>
<table><thead><tr><th>할 일</th><th>웹판</th><th>설치판</th></tr></thead><tbody>
<tr><td>화면·창 녹화</td><td>브라우저가 띄우는 창에서 고르기</td><td>앱 안에서 바로 고르기</td></tr>
<tr><td>담을 곳 고르기</td><td>화면을 공유한 뒤 미리보기에서 끌기</td><td>컴퓨터 화면 위에서 바로 끌기</td></tr>
<tr><td>녹화 단축키</td><td>이 탭이 앞에 있을 때만</td><td>다른 창에서도 ${MOD}+Shift+G</td></tr>
<tr><td>더 고운 GIF</td><td>한 번 훑어 색 고르기</td><td>두 번 훑어 색 고르기 + MP4 · WebP 함께 저장</td></tr></tbody></table>
<h3>단축키</h3>
<table><tbody><tr><td>파일 고르기</td><td>${MOD}+O</td></tr><tr><td>실행 취소 · 다시 실행</td><td>${MOD}+Z · ${MOD}+Shift+Z / ${MOD}+Y</td></tr><tr><td>만들고 저장 · 다시 저장</td><td>${MOD}+Enter · ${MOD}+S</td></tr><tr><td>재생 · 장면 옮겨 가기</td><td>Space · ← →</td></tr><tr><td>고른 장면 지우기</td><td>Delete</td></tr><tr><td>도구 고르기</td><td>1~9 · 화면 일부만 녹화는 0</td></tr><tr><td>도움말 · 도구 목록 접기 · 화면 밝기</td><td>F1 · [ · D</td></tr></tbody></table>
<p>사진과 녹화는 저장되지 않아요. 창을 닫기 전에 결과를 저장해 주세요.</p>
<p class="ss-help">${esc(name)} V${VERSION} · GIF 만들기에 gifenc(MIT)를 써요.</p>`);
  }

  /* ── 누름 · 입력 ──────────────────────────────────────────────────── */
  async function action(name, el) {
    const value = el?.dataset?.value;
    const actions = {
      pick: () => $('imageInput').click(), images: () => { setTool('images'); $('imageInput').click(); }, demo: loadDemo,
      record: () => selectCapture('record'), tab: () => selectCapture('tab'), region: () => selectCapture('region'), snapshot: () => selectCapture('snapshot'),
      regionApply: confirmCaptureRegion,
      regionFull: () => { if (regionEditable()) { captureRegion = {x: 0, y: 0, w: 1, h: 1}; invalidateRegionConfirmation(); updateRegionFields(); renderRegionOverlay(); } },
      nearCapture: () => nearCaptureStart(tool), selectCapture: () => selectCapture(tool), startRecord: startRecording, pauseRecord: () => capture.pause(), resumeRecord: () => capture.resume(),
      stopRecord: () => capture.stop().catch(captureFail), closeCapture: () => { capture.close(); invalidateRegionConfirmation(); renderCanvas(); },
      takeSnapshot, extract: importRecording,
      markStart: () => { extractSettings.start = Math.round(clamp($('stageVideo').currentTime, 0, recording?.duration || 0) * 100) / 100; if (extractSettings.end <= extractSettings.start) extractSettings.end = Math.round(Math.min(recording?.duration || 0, extractSettings.start + 1) * 100) / 100; renderSettings(); },
      markEnd: () => { extractSettings.end = Math.round(clamp($('stageVideo').currentTime, 0, recording?.duration || 0) * 100) / 100; if (extractSettings.end <= extractSettings.start) extractSettings.start = Math.max(0, Math.round((extractSettings.end - 1) * 100) / 100); renderSettings(); },
      sort: () => commit(() => { state.frames.sort((a, b) => a.name.localeCompare(b.name, 'ko', {numeric: true})); cursor = 0; }, '이름순으로 정렬했어요.'),
      selectAll: () => { selected = new Set(state.frames.map(f => f.id)); renderTimeline(); renderSettings(); },
      duplicate: () => { if (count() + selected.size > LIMIT.frames) { toast(`장면은 ${LIMIT.frames}장까지 넣을 수 있어요.`); return; } commit(() => { state.frames = state.frames.flatMap(f => selected.has(f.id) ? [f, {...clone(f), id: uid(), name: f.name + ' 복제'}] : [f]); }, '고른 장면을 복제했어요.'); },
      delete: deleteSelected, moveEarlier: () => moveSelected(-1), moveLater: () => moveSelected(1),
      trimBefore: () => commit(() => { state.frames = state.frames.slice(cursor); cursor = 0; }, '이 장면의 앞을 지웠어요.'),
      trimAfter: () => commit(() => { state.frames = state.frames.slice(0, cursor + 1); }, '이 장면의 뒤를 지웠어요.'),
      thin: () => thinFrames(Number(value)), savePng, send: sendDialog, sendTo: () => sendTo(value || 'image'),
      delaySelected: () => changeDelay('selected'), delayAll: () => changeDelay('all'),
      speed: () => changeSpeed(Number(value)), faster: () => changeSpeed(2), slower: () => changeSpeed(.5), fitDuration,
      applyCrop: () => applyCrop(readCrop()), resetCrop: () => commit(() => { state.crop = null; overlayDraft = null; }, '자르기를 풀었어요.'),
      annoKind: () => { syncAnnoForm(); annoForm.kind = ['text', 'arrow', 'rect', 'mask'].includes(value) ? value : 'text'; Object.assign(annoForm, {x: null, y: null, w: null, h: null}); overlayDraft = null; renderSettings(); renderCanvas(); },
      addAnnotation: () => { syncAnnoForm(); addAnnotation(readAnnotation()); },
      removeAnnotation: () => commit(() => { activeFrame()?.annotations.splice(Number(value), 1); }, '지웠어요.'),
      clearAnnotations: () => commit(() => { if (activeFrame()) activeFrame().annotations = []; }, '이 장면에 넣은 것을 모두 지웠어요.'),
      clearAllAnnotations: () => commit(() => { for (const f of state.frames) f.annotations = []; }, '모든 장면에서 지웠어요.'),
      preset: () => setPreset(value), presetSmall: () => setPreset('small'), presetBalanced: () => setPreset('balanced'), presetClear: () => setPreset('clear'),
      format: () => { if (FORMAT[value] && value !== state.out.format) commit(() => { state.out.format = value; }); },
      vq: () => { if (['low', 'mid', 'high'].includes(value)) commit(() => { state.out.vq = value; }); },
      make: makeAndSave, download: () => saveResult(false), closeResult: () => { $('resultPanel').hidden = true; setTool('export'); renderCanvas(); },
      hotkey: () => toggleHotkey(), hostFine: hostFineSave,
      dismissModal: closeModal, confirmNew: () => newProject.reset?.()
    };
    try { if (actions[name]) await actions[name](); } catch (e) { toast(e.message || '일을 마치지 못했어요. 다시 해 보세요.', 'error'); }
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-action]'); if (b && !b.disabled) { action(b.dataset.action, b); return; }
    const p = e.target.closest('[data-proxy]'); if (p && !p.disabled) { document.documentElement.removeAttribute('data-ss-open'); $(p.dataset.proxy).click(); }
  });
  $('stageEmpty').addEventListener('click', e => { if (!e.target.closest('button,a') && !locked() && !captureActive()) $('imageInput').click(); });
  document.querySelectorAll('#rail [data-tool]').forEach(b => b.addEventListener('click', () => setTool(b.dataset.tool, false, true)));
  $('panel').addEventListener('input', e => {
    const id = e.target.id;
    if (/^captureRegion[XYWH]$/.test(id) && captureState.state === 'ready') invalidateRegionConfirmation();
    if (/^(captionText|annotation(Color|Size|X|Y|W|H))$/.test(id)) { syncAnnoForm(); renderCanvas(); }
    if (id === 'extractStart' || id === 'extractEnd') {
      extractSettings[id === 'extractStart' ? 'start' : 'end'] = Number(e.target.value) || 0;
      if ($('clipEstimate')) $('clipEstimate').textContent = `약 ${Math.max(1, Math.ceil(Math.max(0, extractSettings.end - extractSettings.start) * state.out.fps))}장`;
    }
  });
  $('panel').addEventListener('change', e => {
    const el = e.target, id = el.id; if (locked()) return;
    if (['direction', 'repeat', 'diff'].includes(id)) commit(() => { state.out[id] = el.value; });
    if (id === 'colors') commit(() => { state.out.colors = Number(el.value); });
    if (id === 'dedupe' || id === 'dither') commit(() => { state.out[id] = el.checked; });
    if (id === 'repeatCount') commit(() => { state.out.count = Math.round(clamp(el.value, 2, 100)); });
    if (['captureFPS', 'exportFPS', 'clipFPS'].includes(id)) commit(() => { state.out.fps = Number(el.value); });
    if (id === 'target') { targetCustom = el.value === 'custom'; commit(() => { state.out.target = targetCustom ? (state.out.target || 3) : clamp(el.value, 0, 200); }); }
    if (id === 'targetCustom') commit(() => { state.out.target = Math.round(clamp(el.value, .1, 200) * 10) / 10; });
    if (id === 'projectName') commit(() => { state.title = el.value.trim().slice(0, 80) || TITLE0; });
    if (['captureRegionX', 'captureRegionY', 'captureRegionW', 'captureRegionH'].includes(id)) { applyRegionInputs(); return; }
    if (id === 'maxSeconds') recordSettings.maxSeconds = Number(el.value);
    if (id === 'countdown') recordSettings.countdown = Number(el.value);
    if (id === 'extractStart') extractSettings.start = Number(el.value);
    if (id === 'extractEnd') extractSettings.end = Number(el.value);
    if (id === 'fitMode') commit(() => { state.out.fit = el.value; });
    if (id === 'matte') commit(() => { state.out.matte = el.value; });
    if (id === 'sizeLock') sizeLock = el.checked;
    if (id === 'outputWidth' || id === 'outputHeight') {
      let w = Number($('outputWidth').value), h = Number($('outputHeight').value);
      if (sizeLock) {
        if (id === 'outputWidth') { w = clamp(w, 16, LIMIT.side); h = Math.round(state.out.height * w / state.out.width); } else { h = clamp(h, 16, LIMIT.side); w = Math.round(state.out.width * h / state.out.height); }
        const m = Math.max(w, h); if (m > LIMIT.side) { w = Math.round(w * LIMIT.side / m); h = Math.round(h * LIMIT.side / m); }
      }
      updateSize(w, h);
    }
    if (id === 'sizePreset') { let w = Number(el.value), h = Math.round(state.out.height * w / state.out.width); if (h > LIMIT.side) { w = Math.round(w * LIMIT.side / h); h = LIMIT.side; } updateSize(w, h); }
    if (/^(captionText|annotation(Color|Size|X|Y|W|H|Scope))$/.test(id)) { syncAnnoForm(); renderCanvas(); }
    if (['cropX', 'cropY', 'cropW', 'cropH'].includes(id)) { overlayDraft = {type: 'crop', crop: readCrop()}; renderCanvas(); }
  });
  $('imageInput').addEventListener('change', e => importFiles(e.target.files));
  $('newProject').onclick = newProject; $('undo').onclick = () => restore('undo'); $('redo').onclick = () => restore('redo');
  $('makeGif').onclick = makeAndSave; $('sendButton').onclick = sendDialog; $('demoButton').onclick = loadDemo;
  $('helpButton').onclick = help; $('privacyButton').onclick = help; $('modalClose').onclick = closeModal;
  $('prevFrame').onclick = () => setCurrent((cursor - 1 + count()) % count()); $('nextFrame').onclick = () => setCurrent((cursor + 1) % count()); $('play').onclick = playToggle;
  $('zoomOut').onclick = () => { viewFit = false; zoom = clamp(zoom * .8, .1, 3); fitCanvas(); };
  $('zoomIn').onclick = () => { viewFit = false; zoom = clamp(zoom * 1.25, .1, 3); fitCanvas(); };
  $('fitView').onclick = () => { viewFit = true; fitCanvas(); };
  $('cancelTask').onclick = () => { $('cancelTask').disabled = true; aborter?.abort(); exporter?.cancel(); };
  $('progressOverlay').addEventListener('cancel', e => { e.preventDefault(); $('cancelTask').click(); });
  $('modalOverlay').addEventListener('click', e => { if (e.target === $('modalOverlay')) closeModal(); });
  $('modalOverlay').addEventListener('close', () => { $('modalOverlay').hidden = true; });
  $('timeline').addEventListener('click', e => { const f = e.target.closest('[data-index]'); if (f && !locked()) setCurrent(Number(f.dataset.index), e.ctrlKey || e.metaKey, e.shiftKey); });
  let dragId = null;
  $('timeline').addEventListener('dragstart', e => { const b = e.target.closest('[data-id]'); if (!b || locked()) return; dragId = b.dataset.id; e.dataTransfer.setData('text/plain', dragId); e.dataTransfer.effectAllowed = 'move'; });
  $('timeline').addEventListener('dragover', e => { if (dragId) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; } });
  $('timeline').addEventListener('drop', e => {
    if (!dragId) return; e.preventDefault(); e.stopPropagation();
    const b = e.target.closest('[data-id]'), id = dragId; dragId = null; if (!b || b.dataset.id === id) return;
    const target = b.dataset.id;
    commit(() => { const from = state.frames.findIndex(f => f.id === id), to = state.frames.findIndex(f => f.id === target); const [moving] = state.frames.splice(from, 1); state.frames.splice(to, 0, moving); cursor = to; selected = new Set([moving.id]); }, '장면 순서를 바꿨어요.');
  });
  $('timeline').addEventListener('dragend', () => { dragId = null; });
  const dropMark = on => { $('stageWrap').classList.toggle('is-over', on); if (on) $('stageEmpty').setAttribute('data-ss-over', ''); else $('stageEmpty').removeAttribute('data-ss-over'); };
  document.addEventListener('dragover', e => { if (e.dataTransfer?.types.includes('Files')) { e.preventDefault(); dropMark(true); } });
  document.addEventListener('dragleave', e => { if (!e.relatedTarget) dropMark(false); });
  document.addEventListener('drop', e => { if (e.dataTransfer?.files.length) { e.preventDefault(); dropMark(false); importFiles(e.dataTransfer.files); } });
  document.addEventListener('paste', e => {
    if (e.target.closest?.('input,textarea,[contenteditable]')) return;
    const files = [...(e.clipboardData?.items || [])].filter(x => x.kind === 'file' && (x.type.startsWith('image/') || x.type.startsWith('video/'))).map(x => x.getAsFile()).filter(Boolean);
    if (files.length) { e.preventDefault(); importFiles(files); }
  });
  function toggleRail() {
    const root = document.documentElement;
    if (narrow()) { if (root.getAttribute('data-ss-open') === 'rail') root.removeAttribute('data-ss-open'); else root.setAttribute('data-ss-open', 'rail'); return; }
    root.removeAttribute('data-ss-open'); const off = root.classList.toggle('ml-norail');
    try { localStorage.setItem('ss.rail', off ? 'collapsed' : 'expanded'); } catch {}
    $('railToggle').title = off ? '도구 목록 열기' : '도구 고르기'; setTimeout(fitCanvas, 60);
  }
  document.addEventListener('keydown', e => {
    if ($('modalOverlay').open || $('progressOverlay').open) return;
    const typing = e.target.closest?.('input,textarea,select,[contenteditable]'), mod = e.ctrlKey || e.metaKey, key = e.key.toLowerCase();
    if (mod && key === 'o') { e.preventDefault(); if (!locked() && !captureActive()) $('imageInput').click(); return; }
    if (mod && key === 's') { e.preventDefault(); if (result) saveResult(false); else makeAndSave(); return; }
    if (mod && key === 'enter') { e.preventDefault(); makeAndSave(); return; }
    if (typing || e.altKey) return;
    if (mod && key === 'z') { e.preventDefault(); restore(e.shiftKey ? 'redo' : 'undo'); }
    else if (mod && key === 'y') { e.preventDefault(); restore('redo'); }
    else if (mod) return;
    else if (key === ' ') { if (e.target.closest?.('button,a,summary') && !e.target.closest('#timeline')) return; e.preventDefault(); playToggle(); }
    else if (key === 'delete' || key === 'backspace') { e.preventDefault(); if (!locked()) deleteSelected(); }
    else if (key === 'arrowleft') { e.preventDefault(); if (!locked()) setCurrent(Math.max(0, cursor - 1), false, e.shiftKey); }
    else if (key === 'arrowright') { e.preventDefault(); if (!locked()) setCurrent(Math.min(count() - 1, cursor + 1), false, e.shiftKey); }
    else if (key === 'f1') { e.preventDefault(); help(); }
    else if (key === '[') { e.preventDefault(); toggleRail(); }
    else if (key === 'escape') { overlayDraft = null; pointerDraft = null; if (regionPointer) { captureRegion = regionPointer.previous; regionPointer = null; updateRegionFields(); updateRegionConfirmationUI(); } stopPlayback(); renderCanvas(); }
    else if (key === 'enter' && overlayDraft) { e.preventDefault(); applyDraft(); }
    else if (/^[0-9]$/.test(key)) setTool(TOOLS[key === '0' ? 9 : Number(key) - 1], false, true);
  });
  addEventListener('beforeunload', e => { if ((dirty && count()) || captureActive() || recording) { e.preventDefault(); e.returnValue = ''; } });
  addEventListener('pagehide', () => { cancelRegionPreview(); capture.close(); exporter?.cancel(); });
  const layoutChanged = () => { fitCanvas(); renderRegionOverlay(); };
  addEventListener('resize', layoutChanged); new ResizeObserver(layoutChanged).observe($('stageWrap'));

  /* ── 시작 ─────────────────────────────────────────────────────────── */
  const shortName = (UI.tool('gif')?.name || '송쌤과학 모션랩').replace('송쌤과학 ', '');
  document.querySelectorAll('[data-ml-name]').forEach(el => { el.textContent = shortName; });
  $('stageEmpty').querySelector('.ss-kbd').textContent = MOD;
  $('undo').title = `실행 취소 (${MOD}+Z)`; $('redo').title = `다시 실행 (${MOD}+Y)`;
  try { if (localStorage.getItem('ss.rail') === 'collapsed' && !narrow()) document.documentElement.classList.add('ml-norail'); } catch {}
  if (!UI.urls.image && /(^|\.)github\.io$/.test(location.hostname)) UI.urls.image = new URL('../image-editor/', location.href).href;
  render(); setTool('images');
  document.fonts?.load?.('700 24px Paperlogy').then(() => { if (count()) renderCanvas(); }).catch(() => {});
  window.GifStudio = window.MotionLab = {
    version: VERSION,
    getState: () => clone(state),
    getCaptureRegion: () => clone(recording?.region || captureRegion),
    getResult: () => result ? {width: result.width, height: result.height, frameCount: result.frameCount, duration: result.duration, size: result.blob.size, format: result.format, name: result.name, note: result.note || '', over: !!result.over} : null,
    getResultBlob: () => result ? result.blob : null,
    getClip: () => recording ? {duration: recording.duration, width: recording.width, height: recording.height, fromFile: !!recording.fromFile, start: extractSettings.start, end: extractSettings.end} : null,
    isBusy: () => busy, tool: () => tool,
    importFiles: files => importFiles(files)
  };
  link.ready({tool: 'gif', version: VERSION, accepts: ['image/', 'video/']});
  linkReady = true; renderStatus();
  if (hotkeyOn()) toggleHotkey(true);
})();
