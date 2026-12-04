import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer, PerspectiveCamera } from '@react-three/drei';
import { Bloom, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';
import { BlendFunction, ChromaticAberrationEffect } from 'postprocessing';
import * as THREE from 'three';
import '../shaders/customMaterial.js';
import Rocket from './Rocket.jsx';
import Emblems, { SPACING } from './Emblems.jsx';
import { audio } from '../audio/SpatialAudioEngine.js';
import { FIELDS, STATIONS } from '../content.js';
import { interaction, reducedMotion } from '../store.js';

const { damp, clamp } = THREE.MathUtils;
const small = typeof window !== 'undefined' && window.innerWidth < 768;
const colorA = new THREE.Color();
const colorB = new THREE.Color();

/** Fait avancer la fusée vers l'arrêt demandé et mesure sa vitesse. */
function Pilot() {
  const camera = useRef();
  useFrame((_, dt) => {
    audio.update();
    const step = Math.min(dt, 0.05);
    const before = interaction.position;
    interaction.position = reducedMotion ? interaction.target : damp(before, interaction.target, 2.4, step);
    const velocity = Math.abs(interaction.position - before) / Math.max(step, 0.001);
    interaction.speed = damp(interaction.speed, reducedMotion ? 0 : clamp(velocity * 0.9, 0, 1), 5, step);
    interaction.charge = damp(interaction.charge, interaction.hold ? 1 : 0, interaction.hold ? 1.6 : 7, step);

    const c = camera.current;
    const shake = reducedMotion ? 0 : interaction.charge * 0.05;
    c.position.set(
      interaction.pointer.x * 0.35 + (Math.random() - 0.5) * shake,
      interaction.pointer.y * 0.2 + (Math.random() - 0.5) * shake,
      9 - interaction.position * SPACING,
    );
    c.fov = damp(c.fov, 52 + (reducedMotion ? 0 : interaction.speed * 24 + interaction.charge * 18), 5, step);
    c.updateProjectionMatrix();
    audio.setSourcePosition(interaction.pointer.x * 3, interaction.pointer.y, -3);
  });
  return <PerspectiveCamera ref={camera} makeDefault fov={52} near={0.1} far={160} position={[0, 0, 9]} />;
}

function Tunnel() {
  const mesh = useRef();
  const material = useRef();
  useFrame(({ camera, clock }, dt) => {
    mesh.current.position.z = camera.position.z - 60;
    mesh.current.rotation.y += dt * (reducedMotion ? 0 : 0.03 + interaction.speed * 0.25);
    const m = material.current;
    m.uTime = reducedMotion ? 0 : clock.elapsedTime;
    m.uTravel = interaction.position * SPACING;
    m.uSpeed = Math.min(1, interaction.speed + interaction.charge);
    m.uBass = audio.levels.sub;
    m.uVoice = Math.max(audio.levels.voice, audio.levels.mic);
    if (interaction.shockAt === 'now') interaction.shockAt = clock.elapsedTime;
    m.uShock = reducedMotion ? 2 : (clock.elapsedTime - interaction.shockAt) / 1.1;

    // Les couleurs du tunnel suivent la filière vers laquelle on vole.
    const i = Math.floor(clamp(interaction.position, 0, STATIONS.length - 1));
    const j = Math.min(i + 1, STATIONS.length - 1);
    const k = clamp(interaction.position - i, 0, 1);
    colorA.set(FIELDS[STATIONS[i].field].color).lerp(colorB.set(FIELDS[STATIONS[j].field].color), k);
    m.uColor.copy(colorA);
    colorA.set(FIELDS[STATIONS[i].field].glow).lerp(colorB.set(FIELDS[STATIONS[j].field].glow), k);
    m.uGlow.copy(colorA);
  });
  return (
    <mesh ref={mesh} rotation-x={-Math.PI / 2} frustumCulled={false}>
      <cylinderGeometry args={[9, 9, 150, 96, 1, true]} />
      <tunnelMaterial ref={material} side={THREE.BackSide} />
    </mesh>
  );
}

/** Portiques traversés entre deux arrêts : ils donnent la sensation de vitesse. */
function Gates() {
  const gates = useMemo(
    () =>
      Array.from({ length: (STATIONS.length - 1) * 4 }, (_, i) => {
        const from = Math.floor(i / 4);
        return { z: -(from + 0.2 + (i % 4) * 0.2) * SPACING, color: FIELDS[STATIONS[from + 1].field].color, turn: i * 0.4 };
      }),
    [],
  );
  return gates.map((g) => (
    <mesh key={g.z} position-z={g.z} rotation-z={g.turn}>
      <torusGeometry args={[6.2, 0.045, 8, 6]} />
      <meshBasicMaterial color={g.color} toneMapped={false} />
    </mesh>
  ));
}

function Effects() {
  const aberration = useMemo(
    () => new ChromaticAberrationEffect({ offset: new THREE.Vector2(0.0005, 0.0005), radialModulation: true, modulationOffset: 0.2 }),
    [],
  );
  useEffect(() => () => aberration.dispose(), [aberration]);
  useFrame((_, dt) => {
    const amount = reducedMotion ? 0 : 0.0005 + interaction.speed * 0.004 + interaction.charge * 0.006 + audio.levels.voice * 0.001;
    const next = damp(aberration.offset.x, amount, 6, dt);
    aberration.offset.set(next, next);
  });
  return (
    <EffectComposer multisampling={small ? 0 : 4}>
      <Bloom intensity={0.75} luminanceThreshold={0.6} luminanceSmoothing={0.25} mipmapBlur />
      <primitive object={aberration} />
      <Vignette darkness={0.65} offset={0.25} />
      <Noise opacity={0.16} blendFunction={BlendFunction.SOFT_LIGHT} />
    </EffectComposer>
  );
}

export default function Scene3D() {
  return (
    <div className="scene" aria-hidden="true">
      <Canvas
        dpr={[1, small ? 1.25 : 1.6]}
        gl={{ antialias: false, powerPreference: 'high-performance' }}
        eventSource={document.getElementById('root')}
        eventPrefix="client"
        fallback={<p className="no-webgl">Votre navigateur ne peut pas afficher la 3D. Le texte et les sons restent disponibles.</p>}
      >
        <color attach="background" args={['#070320']} />
        <Pilot />
        <ambientLight intensity={0.55} />
        <directionalLight position={[-4, 5, 6]} intensity={2.4} />
        <Tunnel />
        <Gates />
        <Emblems />
        <Rocket />
        {/* Reflets « studio » fabriqués sur place, sans téléchargement. */}
        <Environment resolution={128} frames={1}>
          <Lightformer intensity={3} position={[0, 4, 3]} scale={[8, 2, 1]} />
          <Lightformer intensity={2} color="#ff4f81" position={[-5, 0, 1]} scale={[2, 6, 1]} />
          <Lightformer intensity={2} color="#3fd8ff" position={[5, -1, 1]} scale={[2, 6, 1]} />
        </Environment>
        <Effects />
      </Canvas>
    </div>
  );
}
