// ── Bingo Audio ────────────────────────────────────────────────────────────────
// Locução (voz) dos números e ganhadores + efeitos sonoros sintetizados.
// Usa apenas APIs nativas do navegador: Web Speech API (voz) e Web Audio API
// (efeitos). Não precisa de arquivos de áudio, chaves de API nem internet —
// funciona offline, ideal para a festa.
const BingoAudio = (() => {
  let ctx = null;          // AudioContext (criado de forma preguiçosa após um clique)
  let ptVoice = null;      // melhor voz em português encontrada
  let muted = false;

  const MUTE_KEY = "bingo-audio-muted-v1";
  const SETTINGS_KEY = "bingo-audio-settings-v2";
  const DEFAULT_SETTINGS = Object.freeze({
    draw: true,
    applause: true,
    wheel: true,
    coin: true,
    reveal: true,
    retry: true,
    numberNarrator: true,
    winnerNarrator: true,
  });
  let settings = { ...DEFAULT_SETTINGS };
  try { muted = localStorage.getItem(MUTE_KEY) === "1"; } catch (e) { /* ignore */ }
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "null");
    if (saved && typeof saved === "object") {
      Object.keys(DEFAULT_SETTINGS).forEach(key => {
        if (typeof saved[key] === "boolean") settings[key] = saved[key];
      });
    }
  } catch (e) { /* ignore invalid/blocked storage */ }

  // ── Mudo on/off ───────────────────────────────────────────────────────────
  function setMuted(m) {
    muted = !!m;
    try { localStorage.setItem(MUTE_KEY, muted ? "1" : "0"); } catch (e) { /* ignore */ }
    if (muted) cancelSpeech();
  }
  function isMuted() { return muted; }

  // Each sound can be controlled independently. Unknown keys stay disabled so
  // a typo in a caller can never unexpectedly play audio.
  function isEnabled(key) { return !muted && settings[key] === true; }
  function getSettings() { return { ...settings }; }
  function setEnabled(key, enabled) {
    if (!(key in DEFAULT_SETTINGS)) return;
    settings[key] = !!enabled;
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) { /* ignore */ }
    if (!settings.numberNarrator && !settings.winnerNarrator) cancelSpeech();
  }

  // ── Web Audio: contexto criado/retomado só após gesto do usuário ──────────
  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  // ── Web Speech: prefere voz de Portugal (pt-PT) → fallback qualquer pt ──
  function pickVoice() {
    const voices = (window.speechSynthesis && window.speechSynthesis.getVoices()) || [];
    if (!voices.length) return;
    const ptPT  = voices.filter(v => /pt[-_]?PT/i.test(v.lang));
    const ptAny = voices.filter(v => /^pt/i.test(v.lang) && !/pt[-_]?BR/i.test(v.lang));
    const ptBR  = voices.filter(v => /^pt/i.test(v.lang));
    ptVoice = ptPT[0] || ptAny[0] || ptBR[0] || null;
  }
  if (window.speechSynthesis) {
    pickVoice();
    // As vozes carregam de forma assíncrona em alguns navegadores.
    window.speechSynthesis.onvoiceschanged = pickVoice;
  }

  function cancelSpeech() {
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { /* ignore */ }
  }

  // Fala um texto em português. queue=false interrompe a fala anterior.
  function speak(text, { rate = 0.92, pitch = 1, queue = false, channel = "numberNarrator" } = {}) {
    if (!isEnabled(channel) || !window.speechSynthesis || !text) return;
    if (!queue) cancelSpeech();
    const u = new SpeechSynthesisUtterance(String(text));
    u.lang = "pt-PT";
    if (ptVoice) u.voice = ptVoice;
    u.rate = rate;
    u.pitch = pitch;
    window.speechSynthesis.speak(u);
  }

  // ── Efeito: sininho de "número novo" (duas notas ascendentes) ─────────────
  function playDraw() {
    if (!isEnabled("draw")) return;
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    [[784, 0], [1175, 0.11]].forEach(([freq, t]) => {   // sol → ré (uma 5ª acima)
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = "triangle";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, now + t);
      gain.gain.linearRampToValueAtTime(0.28, now + t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + t + 0.5);
      osc.connect(gain).connect(ac.destination);
      osc.start(now + t);
      osc.stop(now + t + 0.55);
    });
  }

  // ── Efeito: palmas/aplausos de uma pequena plateia ───────────────────────
  function playApplause(duration = 4.6) {
    if (!isEnabled("applause")) return;
    const ac = ensureCtx();
    if (!ac) return;
    duration = Math.max(2, Number(duration) || 4.6);
    const now = ac.currentTime;

    // Cada pessoa mantém um ritmo próprio e imperfeito. Ruído puramente
    // aleatório tende a soar como chuva, em vez de palmas.
    const compressor = ac.createDynamicsCompressor();
    compressor.threshold.value = -18;
    compressor.knee.value = 16;
    compressor.ratio.value = 3;
    compressor.attack.value = 0.004;
    compressor.release.value = 0.22;
    compressor.connect(ac.destination);

    const dry = ac.createGain();
    dry.gain.value = 0.9;
    dry.connect(compressor);

    // Uma cauda curta de sala une as palmas em uma única plateia.
    const roomSeconds = 0.75;
    const roomBuffer = ac.createBuffer(2, Math.ceil(ac.sampleRate * roomSeconds), ac.sampleRate);
    for (let ch = 0; ch < roomBuffer.numberOfChannels; ch++) {
      const roomData = roomBuffer.getChannelData(ch);
      for (let i = 0; i < roomData.length; i++) {
        const decay = Math.pow(1 - i / roomData.length, 2.8);
        roomData[i] = (Math.random() * 2 - 1) * decay * 0.34;
      }
    }
    const reverb = ac.createConvolver();
    reverb.buffer = roomBuffer;
    const wet = ac.createGain();
    wet.gain.value = 0.16;
    reverb.connect(wet).connect(compressor);

    const crowdBus = ac.createGain();
    crowdBus.connect(dry);
    crowdBus.connect(reverb);

    // Entrada animada, volume confortável sob o anúncio e saída suave.
    const master = ac.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.linearRampToValueAtTime(0.58, now + 0.22);
    master.gain.exponentialRampToValueAtTime(0.40, now + 1.05);
    master.gain.setValueAtTime(0.40, now + Math.max(1.06, duration - 1.15));
    master.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    master.connect(crowdBus);

    function scheduleClap(when, person) {
      // Uma palma tem vários impactos em cerca de 30 ms e uma cauda curta.
      const clapSeconds = 0.085;
      const frames = Math.ceil(ac.sampleRate * clapSeconds);
      const buf = ac.createBuffer(1, frames, ac.sampleRate);
      const data = buf.getChannelData(0);
      const impacts = [0, 0.010 + Math.random() * 0.005, 0.022 + Math.random() * 0.009];
      for (let i = 0; i < frames; i++) {
        const t = i / ac.sampleRate;
        let shape = 0;
        for (const impact of impacts) {
          if (t >= impact) shape += Math.exp(-(t - impact) * (72 + Math.random() * 10));
        }
        const tail = t > 0.028 ? Math.exp(-(t - 0.028) * 34) * 0.22 : 0;
        data[i] = (Math.random() * 2 - 1) * Math.min(1, shape * 0.52 + tail);
      }

      const src = ac.createBufferSource();
      src.buffer = buf;
      const body = ac.createBiquadFilter();
      body.type = "bandpass";
      body.frequency.value = person.tone * (0.92 + Math.random() * 0.16);
      body.Q.value = 0.65 + Math.random() * 0.28;
      const level = ac.createGain();
      level.gain.value = person.level * (0.78 + Math.random() * 0.34);

      src.connect(body).connect(level);
      if (typeof ac.createStereoPanner === "function") {
        const pan = ac.createStereoPanner();
        pan.pan.value = Math.max(-1, Math.min(1, person.pan + (Math.random() - 0.5) * 0.12));
        level.connect(pan).connect(master);
      } else {
        level.connect(master);
      }
      src.start(when);
    }

    // Quatorze pessoas dão sensação de festa e preservam pequenos grupos
    // rítmicos — a pista que faz o cérebro reconhecer palmas humanas.
    const people = Array.from({ length: 14 }, (_, i) => ({
      interval: 0.205 + Math.random() * 0.17,
      level: 0.12 + Math.random() * 0.10,
      tone: 1150 + Math.random() * 1700,
      pan: -0.88 + (i / 13) * 1.76,
    }));
    for (const person of people) {
      let t = Math.random() * 0.18;
      while (t < duration - 0.16) {
        scheduleClap(now + t + (Math.random() - 0.5) * 0.028, person);
        t += person.interval * (0.86 + Math.random() * 0.28);
      }
    }
  }

  // Um "tique" curto (rajada de ruído por bandpass) — a bola batendo num pino.
  function tick(ac, when, freq, gain) {
    const dur = 0.018;
    const frames = Math.max(1, Math.ceil(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, frames, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let j = 0; j < frames; j++) data[j] = (Math.random() * 2 - 1) * (1 - j / frames);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const bp = ac.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = freq;
    bp.Q.value = 1.4;
    const g = ac.createGain();
    g.gain.value = gain;
    src.connect(bp).connect(g).connect(ac.destination);
    src.start(when);
  }

  // ── Efeito: roleta — tiques desacelerando + "baque" da bola assentando ────
  function playWheelSpin(duration = 5) {
    if (!isEnabled("wheel")) return;
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    let t = 0, gap = 0.045;
    while (t < duration - 0.04) {
      // tiques ficam mais espaçados (desacelera) e mais agudos/fracos no fim
      const prog = t / duration;
      tick(ac, now + t, 2600 + Math.random() * 1400, 0.32 * (1 - prog * 0.55));
      t += gap;
      gap *= 1.045;
    }
    // baque grave: a bola caiu na casa
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(190, now + duration);
    osc.frequency.exponentialRampToValueAtTime(90, now + duration + 0.18);
    g.gain.setValueAtTime(0.0001, now + duration);
    g.gain.linearRampToValueAtTime(0.34, now + duration + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration + 0.32);
    osc.connect(g).connect(ac.destination);
    osc.start(now + duration);
    osc.stop(now + duration + 0.36);
  }

  // ── Efeito: moeda — zunido girando no ar + "cling" metálico ao cair ───────
  function playCoinFlip(duration = 3.3) {
    if (!isEnabled("coin")) return;
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;

    // zunido: tiques rápidos da borda da moeda girando (intervalo quase constante)
    let t = 0;
    while (t < duration - 0.12) {
      tick(ac, now + t, 1500 + Math.random() * 900, 0.12);
      t += 0.028 + Math.random() * 0.012;
    }

    // "whoosh" leve de fundo (ruído filtrado que sobe e desce)
    const wf = Math.ceil(ac.sampleRate * (duration - 0.1));
    const nbuf = ac.createBuffer(1, wf, ac.sampleRate);
    const nd = nbuf.getChannelData(0);
    for (let j = 0; j < wf; j++) nd[j] = (Math.random() * 2 - 1) * 0.5;
    const nsrc = ac.createBufferSource();
    nsrc.buffer = nbuf;
    const bp = ac.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(500, now);
    bp.frequency.linearRampToValueAtTime(1400, now + duration * 0.5);
    bp.frequency.linearRampToValueAtTime(600, now + duration);
    bp.Q.value = 0.8;
    const ng = ac.createGain();
    ng.gain.value = 0.05;
    nsrc.connect(bp).connect(ng).connect(ac.destination);
    nsrc.start(now);

    // "cling" metálico: dois parciais inarmônicos agudos com cauda ressonante
    const clingAt = now + duration;
    [2050, 3080].forEach((f, i) => {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = "triangle";
      osc.frequency.value = f;
      g.gain.setValueAtTime(0.0001, clingAt);
      g.gain.linearRampToValueAtTime(i === 0 ? 0.3 : 0.18, clingAt + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, clingAt + 0.7);
      osc.connect(g).connect(ac.destination);
      osc.start(clingAt);
      osc.stop(clingAt + 0.75);
    });
  }

  // ── Efeito: floreio de vitória (arpejo ascendente brilhante) ──────────────
  function playReveal() {
    if (!isEnabled("reveal")) return;
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    [784, 1047, 1319, 1568].forEach((f, i) => {   // G5 · C6 · E6 · G6
      const t = now + i * 0.1;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = "triangle";
      osc.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.26, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
      osc.connect(g).connect(ac.destination);
      osc.start(t);
      osc.stop(t + 0.46);
    });
  }

  // ── Efeito: "ó não" cômico para o Tente de novo (womp descendente) ────────
  function playRetry() {
    if (!isEnabled("retry")) return;
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    [[300, 230, 0], [230, 170, 0.22]].forEach(([f0, f1, t0]) => {
      const t = now + t0;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(f0, t);
      osc.frequency.exponentialRampToValueAtTime(f1, t + 0.2);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.2, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.connect(g).connect(ac.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  return {
    speak, playDraw, playApplause, playWheelSpin, playCoinFlip, playReveal, playRetry,
    setMuted, isMuted, isEnabled, getSettings, setEnabled, cancelSpeech, ensureCtx,
  };
})();
window.BingoAudio = BingoAudio;
