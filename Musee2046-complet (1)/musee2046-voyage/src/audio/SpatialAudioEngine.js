const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/**
 * Moteur sonore du musée.
 *
 *   nappe -> filtre -> ducking -> panner 3D -+
 *   effets ------------------------> panner -+-> bus musique -> master -> sortie
 *   voix (fichier) -> analyseur voix ----------------------> master
 *   micro -> analyseur micro (jamais renvoyé vers les haut-parleurs)
 */
export class SpatialAudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.voiceEnabled = true;
    this.listeners = new Set();
    this.voiceState = { speaking: false, listening: false, caption: '', charIndex: 0 };
    this.token = 0;
    this.levels = { sub: 0, mid: 0, high: 0, voice: 0, mic: 0, hz: 0 };
    this.syllable = 0;
  }

  async init() {
    if (this.ctx) return this.ctx.resume();
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = (this.ctx = new Ctx());

    this.master = ctx.createGain();
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 2048;
    this.analyser.smoothingTimeConstant = 0.82;
    this.freq = new Uint8Array(this.analyser.frequencyBinCount);
    const limiter = ctx.createDynamicsCompressor();
    this.master.connect(limiter).connect(ctx.destination);

    this.music = ctx.createGain();
    this.music.connect(this.analyser);
    this.analyser.connect(this.master);

    this.panner = ctx.createPanner();
    this.panner.panningModel = 'HRTF';
    this.panner.distanceModel = 'inverse';
    this.panner.refDistance = 3;
    this.setSourcePosition(0, 0, -3);
    this.panner.connect(this.music);

    this.duck = ctx.createGain();
    this.duck.connect(this.panner);
    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = 900;
    this.filter.Q.value = 4;
    this.filter.connect(this.duck);

    this.voiceGain = ctx.createGain();
    this.voiceAnalyser = ctx.createAnalyser();
    this.voiceAnalyser.fftSize = 512;
    this.voiceGain.connect(this.voiceAnalyser).connect(this.master);

    this.noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    this.startDrone();
    await ctx.resume();
  }

  startDrone() {
    const { ctx } = this;
    const voices = [
      ['sine', 55, 0.22],
      ['sawtooth', 110.3, 0.04],
      ['sawtooth', 109.6, 0.04],
      ['triangle', 164.8, 0.07],
      ['sine', 440, 0.012],
    ];
    voices.forEach(([type, f, g], i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      osc.type = type;
      osc.frequency.value = f;
      gain.gain.value = g;
      lfo.frequency.value = 0.05 + i * 0.037;
      depth.gain.value = g * 0.6;
      lfo.connect(depth).connect(gain.gain);
      osc.connect(gain).connect(this.filter);
      osc.start();
      lfo.start();
    });

    const air = ctx.createBufferSource();
    air.buffer = this.noiseBuffer;
    air.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 6500;
    band.Q.value = 0.7;
    const airGain = ctx.createGain();
    airGain.gain.value = 0.012;
    air.connect(band).connect(airGain).connect(this.duck);
    air.start();

    const notes = [329.6, 392, 493.9, 587.3, 659.3];
    this.bellTimer = setInterval(() => {
      if (document.hidden) return;
      this.blip(notes[Math.floor(Math.random() * notes.length)], 2.4, 0.07, 'sine', this.duck);
    }, 3200);
  }

  blip(frequency, duration, volume, type = 'sine', output = this.panner) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain).connect(output);
    osc.start(t);
    osc.stop(t + duration + 0.05);
  }

  /** Micro-percussion aiguë au survol d'un lien ou d'un bouton. */
  tick() {
    this.blip(3200 + Math.random() * 900, 0.06, 0.09, 'triangle', this.music);
  }

  setHover(active) {
    if (!this.ctx) return;
    this.filter.frequency.setTargetAtTime(active ? 3800 : 900, this.ctx.currentTime, 0.25);
  }

  startCharge() {
    if (!this.ctx || this.charge) return;
    const { ctx } = this;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(55, t);
    osc.frequency.exponentialRampToValueAtTime(440, t + 2.5);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.18, t + 2.2);
    osc.connect(gain).connect(this.filter);
    osc.start();
    this.filter.frequency.setTargetAtTime(5000, t, 0.8);
    this.charge = { osc, gain };
  }

  releaseCharge(power = 0) {
    if (!this.ctx || !this.charge) return;
    const { ctx } = this;
    const t = ctx.currentTime;
    const { osc, gain } = this.charge;
    this.charge = null;
    gain.gain.cancelScheduledValues(t);
    gain.gain.setTargetAtTime(0.0001, t, 0.04);
    osc.stop(t + 0.3);
    this.setHover(false);
    if (power < 0.15) return;

    const boom = ctx.createOscillator();
    const boomGain = ctx.createGain();
    boom.frequency.setValueAtTime(140, t);
    boom.frequency.exponentialRampToValueAtTime(28, t + 0.9);
    boomGain.gain.setValueAtTime(0.55 * power, t);
    boomGain.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
    boom.connect(boomGain).connect(this.panner);
    boom.start(t);
    boom.stop(t + 1.2);

    const wave = ctx.createBufferSource();
    wave.buffer = this.noiseBuffer;
    const sweep = ctx.createBiquadFilter();
    sweep.type = 'bandpass';
    sweep.frequency.setValueAtTime(300, t);
    sweep.frequency.exponentialRampToValueAtTime(7000, t + 0.7);
    const waveGain = ctx.createGain();
    waveGain.gain.setValueAtTime(0.3 * power, t);
    waveGain.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
    wave.connect(sweep).connect(waveGain).connect(this.panner);
    wave.start(t);
    wave.stop(t + 1);
  }

  /** Souffle de passage entre deux époques. */
  whoosh() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const source = this.ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    const band = this.ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = 2;
    band.frequency.setValueAtTime(180, t);
    band.frequency.exponentialRampToValueAtTime(2600, t + 0.7);
    band.frequency.exponentialRampToValueAtTime(240, t + 1.5);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.22, t + 0.6);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
    source.connect(band).connect(gain).connect(this.panner);
    source.start(t);
    source.stop(t + 1.7);
  }

  setSourcePosition(x, y, z) {
    const p = this.panner;
    if (!p) return;
    if (p.positionX) {
      const t = this.ctx.currentTime;
      p.positionX.setTargetAtTime(x, t, 0.1);
      p.positionY.setTargetAtTime(y, t, 0.1);
      p.positionZ.setTargetAtTime(z, t, 0.1);
    } else {
      p.setPosition(x, y, z);
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.ctx) this.master.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.05);
    if (muted) this.stopSpeaking();
  }

  setVoiceEnabled(enabled) {
    this.voiceEnabled = enabled;
    if (!enabled) this.stopSpeaking();
  }

  subscribe(listener) {
    this.listeners.add(listener);
    listener(this.voiceState);
    return () => this.listeners.delete(listener);
  }

  emit(patch) {
    this.voiceState = { ...this.voiceState, ...patch };
    this.listeners.forEach((listener) => listener(this.voiceState));
  }

  setDucking(active) {
    if (this.ctx) this.duck.gain.setTargetAtTime(active ? 0.25 : 1, this.ctx.currentTime, active ? 0.08 : 0.5);
  }

  stopSpeaking() {
    this.token += 1;
    clearTimeout(this.speechTimeout);
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl = null;
    }
    window.speechSynthesis?.cancel();
    this.setDucking(false);
    this.emit({ speaking: false });
  }

  async findTrack(id) {
    for (const ext of ['mp3', 'wav']) {
      try {
        const url = `/voice/${id}.${ext}`;
        const res = await fetch(url, { method: 'HEAD' });
        // Le serveur de développement renvoie index.html pour un fichier absent.
        if (res.ok && res.headers.get('content-type')?.startsWith('audio')) return url;
      } catch {
        return null;
      }
    }
    return null;
  }

  /** Dit une phrase : fichier /voice/<id>.mp3|wav s'il existe, sinon synthèse du navigateur. */
  async speak(text, id) {
    this.stopSpeaking();
    // Les sous-titres restent affichés même quand la voix est coupée.
    this.emit({ caption: text, charIndex: text.length });
    if (!this.voiceEnabled || this.muted) return;

    const token = this.token;
    const url = id ? await this.findTrack(id) : null;
    if (token !== this.token) return;

    const done = () => {
      if (token !== this.token) return;
      clearTimeout(this.speechTimeout);
      this.setDucking(false);
      this.emit({ speaking: false, charIndex: text.length });
    };
    const begin = () => {
      if (token !== this.token) return;
      this.setDucking(true);
      this.emit({ speaking: true, charIndex: 0 });
    };

    if (url && this.ctx) {
      const el = new Audio(url);
      this.audioEl = el;
      this.ctx.createMediaElementSource(el).connect(this.voiceGain);
      el.onplaying = begin;
      el.ontimeupdate = () => {
        if (token === this.token && el.duration) {
          this.emit({ charIndex: Math.floor((el.currentTime / el.duration) * text.length) });
        }
      };
      el.onended = done;
      el.onerror = done;
      el.play().catch(done);
      return;
    }

    const synth = window.speechSynthesis;
    if (!synth || !window.SpeechSynthesisUtterance) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'fr-FR';
    utterance.rate = 0.95;
    utterance.pitch = 0.9;
    const voice = synth.getVoices().find((v) => v.lang.startsWith('fr'));
    if (voice) utterance.voice = voice;
    utterance.onstart = begin;
    utterance.onboundary = (e) => {
      if (token !== this.token) return;
      this.syllable = 1;
      this.emit({ charIndex: e.charIndex + (e.charLength || 6) });
    };
    utterance.onend = done;
    utterance.onerror = done;
    this.utterance = utterance; // évite la collecte mémoire avant la fin (Chrome)
    synth.speak(utterance);
    this.speechTimeout = setTimeout(done, 3000 + text.length * 90);
  }

  get canUseMic() {
    return Boolean(navigator.mediaDevices?.getUserMedia);
  }

  async startMic() {
    if (!this.ctx || !this.canUseMic || this.micStream) return Boolean(this.micStream);
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    this.micStream = stream;
    this.micSource = this.ctx.createMediaStreamSource(stream);
    this.micAnalyser = this.ctx.createAnalyser();
    this.micAnalyser.fftSize = 512;
    this.micSource.connect(this.micAnalyser);
    return true;
  }

  stopMic() {
    this.micSource?.disconnect();
    this.micStream?.getTracks().forEach((track) => track.stop());
    this.micStream = null;
    this.micSource = null;
    this.micAnalyser = null;
  }

  rms(analyser) {
    if (!analyser) return 0;
    const data = new Uint8Array(analyser.fftSize);
    analyser.getByteTimeDomainData(data);
    let sum = 0;
    for (const v of data) sum += ((v - 128) / 128) ** 2;
    return clamp(Math.sqrt(sum / data.length) * 4);
  }

  band(from, to) {
    const step = this.ctx.sampleRate / this.analyser.fftSize;
    const a = Math.floor(from / step);
    const b = Math.ceil(to / step);
    let sum = 0;
    for (let i = a; i <= b; i++) sum += this.freq[i];
    return sum / ((b - a + 1) * 255);
  }

  /** À appeler une fois par image. */
  update() {
    const levels = this.levels;
    if (!this.ctx) return levels;
    this.analyser.getByteFrequencyData(this.freq);
    levels.sub = this.band(20, 140);
    levels.mid = this.band(250, 2000);
    levels.high = this.band(4000, 12000);
    let peak = 0;
    for (let i = 1; i < this.freq.length; i++) if (this.freq[i] > this.freq[peak]) peak = i;
    levels.hz = Math.round((peak * this.ctx.sampleRate) / this.analyser.fftSize);

    let voice = this.audioEl ? this.rms(this.voiceAnalyser) : 0;
    if (!this.audioEl && this.voiceState.speaking) {
      // speechSynthesis ne peut pas être analysé : on simule le rythme des syllabes.
      const t = performance.now() / 1000;
      this.syllable *= 0.9;
      voice = clamp(Math.abs(Math.sin(t * 11) * Math.sin(t * 3.7)) * 0.6 + this.syllable * 0.4);
    }
    levels.voice += (voice - levels.voice) * 0.35;
    levels.mic += (this.rms(this.micAnalyser) - levels.mic) * 0.35;
    return levels;
  }
}

export const audio = new SpatialAudioEngine();
