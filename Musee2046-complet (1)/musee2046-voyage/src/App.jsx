import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import OverlayUI from './components/OverlayUI.jsx';
import { audio } from './audio/SpatialAudioEngine.js';
import { reducedMotion } from './store.js';

const loadScene = () => import('./components/Scene3D.jsx');
const Scene3D = lazy(loadScene);

/** Compteur 0 → 100 : il attend à 90 que les polices et la scène soient réellement chargées. */
function useProgress() {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    let ready = false;
    let value = 0;
    let frame;
    Promise.allSettled([loadScene(), document.fonts.ready]).then(() => {
      ready = true;
    });
    const step = () => {
      value = Math.min(ready ? 100 : 90, value + (reducedMotion ? 5 : 1.1));
      setProgress(Math.floor(value));
      if (value < 100) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, []);
  return progress;
}

function MagneticButton({ children, onClick }) {
  const button = useRef();
  useEffect(() => {
    const move = (e) => {
      const el = button.current;
      if (!el || reducedMotion) return;
      const r = el.parentElement.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const near = Math.hypot(dx, dy) < 220;
      el.style.transform = near ? `translate(${dx * 0.3}px, ${dy * 0.3}px)` : '';
    };
    window.addEventListener('pointermove', move);
    return () => window.removeEventListener('pointermove', move);
  }, []);
  return (
    <span className="magnet">
      <button ref={button} type="button" className="enter" onClick={onClick}>{children}</button>
    </span>
  );
}

export default function App() {
  const progress = useProgress();
  const [entered, setEntered] = useState(false);

  const enter = async () => {
    window.scrollTo(0, 0);
    // L'audio et la voix exigent un geste du visiteur.
    window.speechSynthesis?.getVoices();
    try {
      await audio.init();
    } catch (error) {
      console.warn('Audio indisponible', error);
    }
    setEntered(true);
  };

  if (!entered) {
    return (
      <main className="preloader">
        <h1>Musée 2046</h1>
        <p className="preloader-count" role="status" aria-label={`Chargement ${progress} %`}>{String(progress).padStart(3, '0')}</p>
        <div className="preloader-bar"><span style={{ transform: `scaleX(${progress / 100})` }} /></div>
        {progress === 100 ? (
          <MagneticButton onClick={enter}>Embarquer</MagneticButton>
        ) : (
          <p className="preloader-note">Préparation du décollage</p>
        )}
        <p className="preloader-note">Cette expérience produit du son et parle. Le micro n’est demandé que si vous maintenez « parler ».</p>
      </main>
    );
  }

  return (
    <>
      <Suspense fallback={null}>
        <Scene3D />
      </Suspense>
      <OverlayUI />
    </>
  );
}
