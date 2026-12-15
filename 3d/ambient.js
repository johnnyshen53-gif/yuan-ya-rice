/* 原鴨米 — 田園清晨即時環境音（Web Audio API 合成，零版權、零音檔）
   溫暖五聲／大調九和弦鋪底 + 柔和稻田微風 + 偶爾如晨露般的木琴泛音。
   預設待機，待訪客首次互動或點按「音樂」鈕後柔滑淡入；播放影片時自動淡出。 */
(function () {
  const STORAGE_KEY = 'yuanya_3d_music';
  const VOL = 0.22;
  const CHORD_SEC = 9;
  const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // 溫暖明亮的台灣田園調式和弦（Fmaj9 → Cmaj9 → Dm9 → Bbmaj7）
  const CHORDS = [
    [53, 57, 60, 64, 67],
    [48, 55, 59, 62, 64],
    [50, 57, 60, 64, 69],
    [46, 53, 57, 62, 65],
  ];
  const PENTATONIC = [72, 74, 76, 79, 81, 84, 86];

  let ctx = null;
  let master = null;
  let duckGain = null;
  let windGain = null;
  let playing = false;
  let timer = null;
  let step = 0;
  let userMuted = false;

  try {
    userMuted = localStorage.getItem(STORAGE_KEY) === 'off';
  } catch (_) {}

  function createNoiseBuffer(audioCtx) {
    const len = audioCtx.sampleRate * 3;
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2) * 0.32;
    }
    return buf;
  }

  function ensureContext() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.0001;

    duckGain = ctx.createGain();
    duckGain.gain.value = 1.0;

    // 柔焦低通濾波器讓所有音色溫暖不刺耳
    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.value = 1800;

    lpf.connect(duckGain);
    duckGain.connect(master);
    master.connect(ctx.destination);
    ctx._out = lpf;

    // 稻田微風（柔和帶通濾波粉紅雜訊）
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = createNoiseBuffer(ctx);
    windSrc.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 380;
    windFilter.Q.value = 1.6;

    // 緩慢風浪起伏 LFO
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.11;
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain);
    lfoGain.connect(windFilter.frequency);
    lfo.start();

    windGain = ctx.createGain();
    windGain.gain.value = 0.07;

    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(lpf);
    windSrc.start();

    return true;
  }

  function playChord() {
    if (!ctx || !playing) return;
    const now = ctx.currentTime;
    const notes = CHORDS[step % CHORDS.length];
    step++;

    notes.forEach((n, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.value = midi(n);
      osc.detune.value = (idx - 2) * 3.5;

      const peak = idx === 0 ? 0.095 : 0.042;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(peak, now + 2.8);
      g.gain.exponentialRampToValueAtTime(peak * 0.75, now + CHORD_SEC - 1.5);
      g.gain.exponentialRampToValueAtTime(0.0001, now + CHORD_SEC + 1.8);

      osc.connect(g);
      g.connect(ctx._out);
      osc.start(now);
      osc.stop(now + CHORD_SEC + 2.0);
    });

    // 隨機 1~2 顆晨露般輕柔的泛音點綴
    const chimes = 1 + (step % 2);
    for (let i = 0; i < chimes; i++) {
      const delay = 1.6 + i * 3.2 + Math.random() * 1.4;
      const note = PENTATONIC[Math.floor(Math.random() * PENTATONIC.length)];
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = midi(note);

      g.gain.setValueAtTime(0.0001, now + delay);
      g.gain.exponentialRampToValueAtTime(0.036, now + delay + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, now + delay + 2.4);

      osc.connect(g);
      g.connect(ctx._out);
      osc.start(now + delay);
      osc.stop(now + delay + 2.5);
    }
  }

  function syncButton() {
    const btn = document.getElementById('musicBtn');
    if (!btn) return;
    btn.classList.toggle('on', playing);
    btn.setAttribute('aria-pressed', playing ? 'true' : 'false');
    const lbl = btn.querySelector('.lbl');
    if (lbl) lbl.textContent = playing ? '環境音 開' : '環境音 關';
  }

  function start(fromUser) {
    if (!ensureContext()) return;
    if (ctx.state === 'suspended') ctx.resume();
    playing = true;
    if (fromUser) {
      userMuted = false;
      try { localStorage.setItem(STORAGE_KEY, 'on'); } catch (_) {}
    }
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), now);
    master.gain.exponentialRampToValueAtTime(VOL, now + 1.4);

    if (!timer) {
      playChord();
      timer = setInterval(playChord, CHORD_SEC * 1000);
    }
    syncButton();
  }

  function stop(fromUser) {
    playing = false;
    if (fromUser) {
      userMuted = true;
      try { localStorage.setItem(STORAGE_KEY, 'off'); } catch (_) {}
    }
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    if (ctx && master) {
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), now);
      master.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
    }
    syncButton();
  }

  function toggle() {
    if (playing) stop(true);
    else start(true);
  }

  function duck(dim) {
    if (!ctx || !duckGain) return;
    const now = ctx.currentTime;
    duckGain.gain.cancelScheduledValues(now);
    duckGain.gain.setTargetAtTime(dim ? 0.12 : 1.0, now, 0.35);
  }

  window.YuanyaAmbient = { start, stop, toggle, duck, isPlaying: () => playing };

  document.addEventListener('DOMContentLoaded', () => {
    const btn = document.getElementById('musicBtn');
    if (btn) btn.addEventListener('click', toggle);
    syncButton();

    // 若訪客未主動關閉，首次點擊畫面時自動輕柔淡入環境音
    const unlock = (e) => {
      if (e.target && e.target.closest && e.target.closest('#musicBtn')) return;
      if (!userMuted && !playing) start(false);
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  });
})();
