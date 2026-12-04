import { useCallback, useEffect, useRef, useState } from 'react';
import { audio } from '../audio/SpatialAudioEngine.js';
import { FALLBACK_REPLY, FIELDS, LINES, MUSEE_URL, REPLIES, STATIONS, statusOf } from '../content.js';
import { interaction } from '../store.js';

const Recognition = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);

function Cursor() {
  const ring = useRef();
  const [mode, setMode] = useState({ label: '', active: false });

  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return undefined;
    document.documentElement.classList.add('custom-cursor');
    const mouse = { x: -100, y: -100 };
    const pos = { x: -100, y: -100 };
    let target = null;
    let frame;
    let last = '';

    const move = (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      target = e.target.closest?.('[data-cursor]') ?? null;
    };
    const loop = () => {
      let { x, y } = mouse;
      if (target?.isConnected) {
        // Aimantation vers le centre de l'élément survolé.
        const r = target.getBoundingClientRect();
        x += (r.left + r.width / 2 - x) * 0.35;
        y += (r.top + r.height / 2 - y) * 0.35;
      }
      pos.x += (x - pos.x) * 0.28;
      pos.y += (y - pos.y) * 0.28;
      if (ring.current) ring.current.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;

      let label = target?.dataset.cursor ?? '';
      if (!label && interaction.hold) label = 'RELÂCHER';
      else if (!label && interaction.hover) label = 'EXPLORER';
      const next = `${label}|${Boolean(label)}`;
      if (next !== last) {
        last = next;
        setMode({ label, active: Boolean(label) });
      }
      frame = requestAnimationFrame(loop);
    };
    window.addEventListener('pointermove', move);
    loop();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', move);
      document.documentElement.classList.remove('custom-cursor');
    };
  }, []);

  return (
    <div ref={ring} className={`cursor ${mode.active ? 'is-active' : ''}`} aria-hidden="true">
      <span className="cursor-ring" />
      <span className="cursor-label">{mode.label}</span>
    </div>
  );
}

function Telemetry({ voice }) {
  const year = useRef();
  const hz = useRef();
  const bar = useRef();
  useEffect(() => {
    const timer = setInterval(() => {
      const last = STATIONS.length - 1;
      const i = Math.min(Math.floor(interaction.position), last - 1);
      const k = interaction.position - i;
      const value = STATIONS[i].year + (STATIONS[i + 1].year - STATIONS[i].year) * k;
      if (year.current) year.current.textContent = Math.round(value);
      if (hz.current) hz.current.textContent = `${audio.levels.hz} Hz`;
      if (bar.current) bar.current.style.transform = `scaleX(${interaction.position / last})`;
    }, 60);
    return () => clearInterval(timer);
  }, []);
  const state = voice.listening ? 'à l’écoute' : voice.speaking ? 'narration' : 'silence';

  return (
    <>
      <p className="odometer" aria-hidden="true"><span ref={year}>2006</span></p>
      <p className="corner corner-tl">Musée 2046<br />Vaisseau temporel</p>
      <p className="corner corner-tr">Fréquence <span ref={hz}>0 Hz</span><br />Voix : {state}</p>
      <div className="timeline" aria-hidden="true"><span ref={bar} /></div>
    </>
  );
}

function Captions({ voice }) {
  if (!voice.caption) return null;
  const spoken = voice.speaking ? voice.charIndex : voice.caption.length;
  return (
    <p className="captions" aria-live="polite">
      <span>{voice.caption.slice(0, spoken)}</span>
      <span className="captions-next">{voice.caption.slice(spoken)}</span>
    </p>
  );
}

export default function OverlayUI() {
  const [chapter, setChapter] = useState(0);
  const [muted, setMuted] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [voice, setVoice] = useState(audio.voiceState);
  const [notice, setNotice] = useState('');
  const recognition = useRef(null);
  const talking = useRef(false);
  const firstChapter = useRef(true);
  const skipNarration = useRef(null);

  useEffect(() => audio.subscribe(setVoice), []);

  const narrate = useCallback((index) => {
    audio.speak(STATIONS[index].voice, STATIONS[index].id);
  }, []);

  const goTo = useCallback((index) => {
    document.getElementById(STATIONS[index].id)?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const raw = (max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0) * (STATIONS.length - 1);
      // La fusée s'attarde à chaque arrêt et file entre deux.
      const i = Math.floor(raw);
      const k = Math.min(1, Math.max(0, (raw - i - 0.15) / 0.7));
      interaction.target = i + k * k * (3 - 2 * k);
      setChapter(Math.round(raw));
    };
    const onMove = (e) => {
      interaction.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      interaction.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onMove);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  // Narration automatique à l'arrivée sur un chapitre.
  useEffect(() => {
    if (firstChapter.current) {
      firstChapter.current = false;
      narrate(0);
      return undefined;
    }
    // Quand la voix du visiteur provoque le déplacement, la réponse remplace la narration.
    audio.whoosh();
    if (skipNarration.current !== null) {
      if (skipNarration.current === chapter) skipNarration.current = null;
      return undefined;
    }
    const timer = setTimeout(() => narrate(chapter), 700);
    return () => clearTimeout(timer);
  }, [chapter, narrate]);

  // Clic maintenu sur la scène : implosion, puis onde de choc.
  useEffect(() => {
    let start = 0;
    let delay;
    const down = (e) => {
      if (e.button !== 0 || e.target.closest('button, a, .panel, .dock')) return;
      delay = setTimeout(() => {
        start = performance.now();
        interaction.hold = true;
        audio.startCharge();
      }, 160);
    };
    const finish = (shock) => {
      clearTimeout(delay);
      if (!interaction.hold) return;
      interaction.hold = false;
      const power = shock ? Math.min(1, (performance.now() - start) / 1500) : 0;
      audio.releaseCharge(power);
      if (power > 0.35) {
        interaction.shockAt = 'now';
        document.body.classList.remove('shock');
        requestAnimationFrame(() => document.body.classList.add('shock'));
        audio.speak(LINES.shock, 'shock');
      }
    };
    const up = () => finish(true);
    const cancel = () => finish(false);
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    window.addEventListener('blur', cancel);
    return () => {
      finish(false);
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      window.removeEventListener('blur', cancel);
    };
  }, []);

  const reply = useCallback(
    (heard) => {
      const text = heard.toLowerCase();
      const found = REPLIES.find((r) => r.keys.some((k) => new RegExp(`(^|[^\\p{L}])${k}`, 'u').test(text)));
      const current = Math.round(interaction.target);
      if (found?.station !== undefined && found.station !== current) {
        skipNarration.current = found.station;
        goTo(found.station);
      }
      interaction.shockAt = 'now';
      audio.speak(found?.text ?? FALLBACK_REPLY);
    },
    [goTo],
  );

  const stopTalking = useCallback(() => {
    if (!talking.current) return;
    talking.current = false;
    recognition.current?.stop();
    audio.stopMic();
    audio.emit({ listening: false });
  }, []);

  const startTalking = async () => {
    if (talking.current) return;
    talking.current = true;
    setNotice('');
    audio.stopSpeaking();
    audio.emit({ listening: true });

    if (Recognition) {
      const rec = new Recognition();
      rec.lang = 'fr-FR';
      rec.interimResults = false;
      rec.onresult = (e) => reply(Array.from(e.results, (r) => r[0].transcript).join(' '));
      rec.onerror = (e) => {
        if (e.error !== 'aborted') setNotice(`Reconnaissance vocale indisponible (${e.error}).`);
      };
      recognition.current = rec;
      try {
        rec.start();
      } catch {
        setNotice('La reconnaissance vocale n’a pas pu démarrer.');
      }
    } else {
      setNotice('Ce navigateur ne transcrit pas la parole : la sculpture réagit seulement au son de votre voix.');
    }

    try {
      await audio.startMic();
      if (!talking.current) audio.stopMic();
    } catch {
      setNotice('Micro refusé ou introuvable. Autorisez-le dans la barre d’adresse.');
    }
  };

  useEffect(() => () => stopTalking(), [stopTalking]);

  const [autopilot, setAutopilot] = useState(false);
  useEffect(() => {
    if (!autopilot) return undefined;
    if (chapter >= STATIONS.length - 1) {
      setAutopilot(false);
      return undefined;
    }
    const timer = setTimeout(() => goTo(chapter + 1), 6500);
    return () => clearTimeout(timer);
  }, [autopilot, chapter, goTo]);
  // Toute action de défilement du visiteur reprend les commandes.
  useEffect(() => {
    const stop = () => setAutopilot(false);
    window.addEventListener('wheel', stop, { passive: true });
    window.addEventListener('touchstart', stop, { passive: true });
    return () => {
      window.removeEventListener('wheel', stop);
      window.removeEventListener('touchstart', stop);
    };
  }, []);

  /** Saute au prochain arrêt de la filière (en boucle). */
  const nextOf = (field) => {
    const all = STATIONS.map((s, i) => (s.field === field ? i : -1)).filter((i) => i >= 0);
    goTo(all.find((i) => i > chapter) ?? all[0]);
  };

  const hoverSound = (e) => {
    const el = e.target.closest('button, a');
    if (el && !el.contains(e.relatedTarget)) audio.tick();
  };

  return (
    <div className="overlay" onPointerOver={hoverSound}>
      <Cursor />
      <Telemetry voice={voice} />

      <nav className="fields" aria-label="Filières">
        {['sante', 'environnement', 'technologie'].map((key) => (
          <button
            key={key}
            type="button"
            style={{ '--field': FIELDS[key].color }}
            aria-pressed={STATIONS[chapter].field === key}
            onClick={() => {
              setAutopilot(false);
              nextOf(key);
            }}
            data-cursor="EXPLORER"
          >
            {FIELDS[key].name}
          </button>
        ))}
      </nav>

      <main>
        {STATIONS.map((s, i) => (
          <section key={s.id} id={s.id} className="chapter">
            <article className={`panel ${i === chapter ? 'is-current' : ''}`} style={{ '--field': FIELDS[s.field].color }}>
              <p className="panel-meta">
                <strong>{s.year}</strong>
                {s.slug && <span>{FIELDS[s.field].name}</span>}
                {statusOf(s) && <span className={s.year > 2026 ? 'tag tag-imagined' : 'tag'}>{statusOf(s)}</span>}
              </p>
              <h2>{s.title}</h2>
              {s.intro ? (
                <p>{s.intro}</p>
              ) : (
                <dl>
                  <dt>Avant</dt>
                  <dd>{s.before}</dd>
                  <dt>{s.year > 2026 ? 'Après, dans notre scénario' : 'Après'}</dt>
                  <dd className="after">{s.after}</dd>
                </dl>
              )}
              <div className="panel-actions">
                {i === 0 && (
                  <button type="button" className="launch" onClick={() => { setAutopilot(true); goTo(1); }} data-cursor="EXPLORER">
                    Lancer le voyage
                  </button>
                )}
                <button type="button" onClick={() => narrate(i)} data-cursor="ÉCOUTER">Écouter</button>
                {s.slug && <a href={`${MUSEE_URL}/expositions/${s.slug}`} data-cursor="EXPLORER">Voir la fiche</a>}
                {i === STATIONS.length - 1 && <button type="button" onClick={() => goTo(0)} data-cursor="EXPLORER">Revenir en 2006</button>}
              </div>
            </article>
          </section>
        ))}
      </main>

      <Captions voice={voice} />

      <div className="dock">
        {notice && <p className="notice" role="status">{notice}</p>}
        <button type="button" aria-pressed={autopilot} onClick={() => setAutopilot(!autopilot)} data-cursor="EXPLORER">
          {autopilot ? 'Arrêter le pilote' : 'Pilote auto'}
        </button>
        <button
          type="button"
          aria-pressed={muted}
          data-cursor="ÉCOUTER"
          onClick={() => {
            audio.setMuted(!muted);
            setMuted(!muted);
          }}
        >
          {muted ? 'Son coupé' : 'Son actif'}
        </button>
        <button
          type="button"
          aria-pressed={!voiceOn}
          data-cursor="ÉCOUTER"
          onClick={() => {
            audio.setVoiceEnabled(!voiceOn);
            setVoiceOn(!voiceOn);
            if (!voiceOn) audio.speak(LINES.voiceOn, 'voice-on');
          }}
        >
          {voiceOn ? 'Voix activée' : 'Voix coupée'}
        </button>
        <button
          type="button"
          className="talk"
          disabled={!audio.canUseMic}
          aria-pressed={voice.listening}
          data-cursor="PARLER"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            startTalking();
          }}
          onPointerUp={stopTalking}
          onPointerCancel={stopTalking}
          onKeyDown={(e) => {
            if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
              e.preventDefault();
              startTalking();
            }
          }}
          onKeyUp={(e) => (e.key === ' ' || e.key === 'Enter') && stopTalking()}
          onBlur={stopTalking}
          onContextMenu={(e) => e.preventDefault()}
        >
          {!audio.canUseMic ? 'Micro indisponible' : voice.listening ? 'Je vous écoute' : 'Maintenir pour parler'}
        </button>
      </div>
    </div>
  );
}
