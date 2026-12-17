import { Howl } from 'howler';

/**
 * Ambient audio engine:
 * - Tries /audio/ambient.mp3 via Howler if present.
 * - Also provides a zero-network procedural Web Audio rain + warm lo-fi pad
 *   fallback so rain intensity ("light" | "heavy" | "off") and radio lo-fi
 *   always work immediately out of the box.
 */
export function createDeskAudio() {
  let enabled = false;
  let rainMode = 'light'; // 'light' | 'heavy' | 'off'
  let ctx = null;
  let masterGain = null;
  let rainGain = null;
  let lofiGain = null;
  let chordTimer = null;
  let howl = null;
  let howlLoaded = false;

  // Attempt to probe optional local track in /public/audio/ambient.mp3
  howl = new Howl({
    src: ['/audio/ambient.mp3'],
    loop: true,
    volume: 0.35,
    preload: true,
    onload: () => {
      howlLoaded = true;
    },
    onloaderror: () => {
      howlLoaded = false;
    },
  });

  function ensureWebAudio() {
    if (ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.value = 0.0001;
    masterGain.connect(ctx.destination);

    // Filtered pink-ish noise for rain
    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      data[i] = (last + 0.03 * w) / 1.03;
      last = data[i];
      data[i] *= 2.2;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 620;
    filter.Q.value = 0.7;

    rainGain = ctx.createGain();
    rainGain.gain.value = 0.14;

    noise.connect(filter);
    filter.connect(rainGain);
    rainGain.connect(masterGain);
    noise.start();

    lofiGain = ctx.createGain();
    lofiGain.gain.value = 0.12;
    lofiGain.connect(masterGain);
  }

  function syncRainGain() {
    if (!ctx || !rainGain) return;
    const target = rainMode === 'heavy' ? 0.28 : rainMode === 'light' ? 0.12 : 0.0001;
    rainGain.gain.setTargetAtTime(target, ctx.currentTime, 0.25);
  }

  function playWarmChord() {
    if (!enabled || !ctx || !lofiGain || howlLoaded) return;
    // Cozy lo-fi maj7 voicings
    const chords = [
      [220.0, 261.63, 329.63, 392.0], // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 349.23], // G7
      [164.81, 196.0, 246.94, 293.66], // Em7
    ];
    const chord = chords[Math.floor(Math.random() * chords.length)];
    const now = ctx.currentTime;

    for (const freq of chord) {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.06, now + 0.6);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 4.2);
      osc.connect(env);
      env.connect(lofiGain);
      osc.start(now);
      osc.stop(now + 4.3);
    }
  }

  function start() {
    if (enabled) return;
    enabled = true;
    ensureWebAudio();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume();
    }
    if (howlLoaded && howl) {
      howl.play();
    }
    if (ctx && masterGain) {
      masterGain.gain.cancelScheduledValues(ctx.currentTime);
      masterGain.gain.setTargetAtTime(0.6, ctx.currentTime, 0.35);
      syncRainGain();
      playWarmChord();
      chordTimer = window.setInterval(playWarmChord, 4600);
    }
  }

  function stop() {
    if (!enabled) return;
    enabled = false;
    if (chordTimer) {
      window.clearInterval(chordTimer);
      chordTimer = null;
    }
    if (howl && howl.playing()) {
      howl.pause();
    }
    if (ctx && masterGain) {
      masterGain.gain.cancelScheduledValues(ctx.currentTime);
      masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.25);
    }
  }

  function playKeyClick() {
    if (!enabled || !ctx || !masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(680 + Math.random() * 240, now);
    env.gain.setValueAtTime(0.028, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);
    osc.connect(env);
    env.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  function playChairCreak() {
    if (!enabled || !ctx || !masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(88, now + 0.28);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.035, now + 0.06);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
    osc.connect(env);
    env.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  function playCatPurr() {
    if (!enabled || !ctx || !masterGain) return;
    const now = ctx.currentTime;
    // Soft chirpy meow + warm purr rumble
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.24);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.06, now + 0.04);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    osc.connect(env);
    env.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  return {
    toggle() {
      if (enabled) stop();
      else start();
      return enabled;
    },
    setRainMode(mode) {
      rainMode = mode;
      syncRainGain();
    },
    playKeyClick,
    playChairCreak,
    playCatPurr,
    isEnabled: () => enabled,
  };
}
