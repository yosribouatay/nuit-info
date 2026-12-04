import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';
import { FIELDS, STATIONS } from '../content.js';
import { interaction, reducedMotion } from '../store.js';

export const SPACING = 46;
const { clamp, smoothstep } = THREE.MathUtils;
const extrude = { depth: 0.5, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 5, curveSegments: 24 };

/* ---------- Formes principales ---------- */

function crossGeometry() {
  const a = 0.38;
  const b = 1.15;
  const s = new THREE.Shape();
  [[-a, b], [a, b], [a, a], [b, a], [b, -a], [a, -a], [a, -b], [-a, -b], [-a, -a], [-b, -a], [-b, a], [-a, a]]
    .forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return new THREE.ExtrudeGeometry(s, extrude).center();
}

function dropGeometry() {
  const points = [];
  for (let i = 0; i <= 40; i++) {
    const t = (i / 40) * Math.PI;
    points.push(new THREE.Vector2(Math.sin(t) * Math.sin(t / 2) ** 1.5 * 1.12, Math.cos(t) * 1.35));
  }
  return new THREE.LatheGeometry(points.reverse(), 48).center();
}

function gearGeometry() {
  const s = new THREE.Shape();
  const teeth = 10;
  for (let i = 0; i < teeth * 4; i++) {
    const r = i % 4 < 2 ? 1.28 : 1;
    const a = (i / (teeth * 4)) * Math.PI * 2;
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0, 0.55, 0, Math.PI * 2, true);
  s.holes.push(hole);
  return new THREE.ExtrudeGeometry(s, extrude).center();
}

function ringGeometry() {
  return new THREE.TorusGeometry(1.5, 0.13, 24, 96);
}

const BUILD = { sante: crossGeometry, environnement: dropGeometry, technologie: gearGeometry, seuil: ringGeometry, depart: ringGeometry };

const glossy = (color, extra = {}) => (
  <meshPhysicalMaterial color={color} metalness={0.35} roughness={0.18} clearcoat={1} emissive={color} emissiveIntensity={0.28} {...extra} />
);

/* ---------- Décor propre à chaque filière ---------- */

function Health({ field }) {
  // Hélice d'ADN et ligne de battement cardiaque.
  const heartbeat = useMemo(() => {
    const pts = [[-2.1, 0], [-1.2, 0], [-0.95, 0.18], [-0.7, 0], [-0.4, 0], [-0.2, -0.35], [0.05, 0.95], [0.3, -0.7], [0.5, 0], [0.9, 0], [1.15, 0.3], [1.4, 0], [2.1, 0]];
    const path = new THREE.CurvePath();
    for (let i = 1; i < pts.length; i++) path.add(new THREE.LineCurve3(new THREE.Vector3(...pts[i - 1], 0), new THREE.Vector3(...pts[i], 0)));
    return new THREE.TubeGeometry(path, 240, 0.035, 8);
  }, []);
  const helix = useRef();
  useFrame((_, dt) => {
    if (!reducedMotion) helix.current.rotation.y += dt * 1.2;
  });
  return (
    <>
      <mesh geometry={heartbeat} position-z={0.55}>
        <meshBasicMaterial color="#fff4f7" />
      </mesh>
      <group ref={helix} position={[1.85, 0, 0]}>
        {Array.from({ length: 18 }, (_, i) => {
          const a = i * 0.55;
          const y = (i - 8.5) * 0.17;
          return (
            <group key={i} position-y={y} rotation-y={a}>
              {[-0.32, 0.32].map((x) => (
                <mesh key={x} position-x={x}>
                  <sphereGeometry args={[0.075, 16, 16]} />
                  {glossy(x < 0 ? field.color : field.glow)}
                </mesh>
              ))}
              <mesh rotation-z={Math.PI / 2}>
                <cylinderGeometry args={[0.015, 0.015, 0.64, 6]} />
                <meshBasicMaterial color="#ffd7e1" />
              </mesh>
            </group>
          );
        })}
      </group>
    </>
  );
}

function Nature({ field }) {
  // Feuilles en orbite et gouttes.
  const orbit = useRef();
  const leaf = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, -0.32);
    s.quadraticCurveTo(0.3, 0, 0, 0.36);
    s.quadraticCurveTo(-0.3, 0, 0, -0.32);
    return new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
  }, []);
  useFrame((_, dt) => {
    if (!reducedMotion) orbit.current.rotation.y += dt * 0.8;
  });
  return (
    <group rotation-z={0.3}>
      <group ref={orbit}>
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i / 8) * Math.PI * 2;
          return (
            <mesh key={i} geometry={leaf} position={[Math.cos(a) * 1.75, Math.sin(a * 2) * 0.25, Math.sin(a) * 1.75]} rotation={[0.6, -a, 0.9]}>
              {glossy(i % 2 ? '#a6ff4d' : field.color)}
            </mesh>
          );
        })}
      </group>
      <mesh rotation-x={Math.PI / 2}>
        <torusGeometry args={[1.75, 0.018, 8, 96]} />
        <meshBasicMaterial color={field.glow} />
      </mesh>
    </group>
  );
}

function Tech({ field }) {
  // Puce électronique au centre et petit engrenage entraîné.
  const small = useRef();
  const chip = useRef();
  const gear = useMemo(gearGeometry, []);
  useFrame((_, dt) => {
    if (reducedMotion) return;
    small.current.rotation.z -= dt * 1.4;
    chip.current.rotation.x += dt * 0.9;
    chip.current.rotation.y += dt * 1.1;
  });
  return (
    <>
      <group ref={chip}>
        <mesh>
          <boxGeometry args={[0.55, 0.55, 0.55]} />
          {glossy(field.glow)}
        </mesh>
        <mesh>
          <boxGeometry args={[0.75, 0.75, 0.75]} />
          <meshBasicMaterial color="#e9e6ff" wireframe />
        </mesh>
      </group>
      <mesh ref={small} geometry={gear} position={[1.55, -1.1, 0.2]} scale={0.45}>
        {glossy(field.glow)}
      </mesh>
    </>
  );
}

function Portal({ field }) {
  const rings = useRef();
  useFrame((_, dt) => {
    if (reducedMotion) return;
    rings.current.children.forEach((r, i) => {
      r.rotation.x += dt * (0.3 + i * 0.2);
      r.rotation.y += dt * (0.2 + i * 0.15);
    });
  });
  return (
    <group ref={rings}>
      {[1.9, 2.25].map((r) => (
        <mesh key={r}>
          <torusGeometry args={[r, 0.03, 8, 128]} />
          <meshBasicMaterial color={field.glow} />
        </mesh>
      ))}
    </group>
  );
}

const DECOR = { sante: Health, environnement: Nature, technologie: Tech, seuil: Portal, depart: Portal };

/* ---------- Un arrêt : le problème (poussière éparse) devient la solution (emblème) ---------- */

const PARTICLES = 900;

function Station({ station, index }) {
  const group = useRef();
  const solid = useRef();
  const decor = useRef();
  const dust = useRef();
  const field = FIELDS[station.field];
  const size = useThree((s) => s.size);
  const Decor = DECOR[station.field];
  const geometry = useMemo(() => BUILD[station.field](), [station.field]);

  const { from, to } = useMemo(() => {
    const sampler = new MeshSurfaceSampler(new THREE.Mesh(geometry)).build();
    const to = new Float32Array(PARTICLES * 3);
    const from = new Float32Array(PARTICLES * 3);
    const v = new THREE.Vector3();
    for (let i = 0; i < PARTICLES; i++) {
      sampler.sample(v);
      to.set([v.x, v.y, v.z], i * 3);
      v.randomDirection().multiplyScalar(2 + Math.random() * 3);
      from.set([v.x, v.y, v.z], i * 3);
    }
    return { from, to };
  }, [geometry]);
  const live = useMemo(() => from.slice(), [from]);

  useFrame(({ clock }) => {
    const distance = interaction.position - index;
    group.current.visible = distance > -1.3 && distance < 0.45;
    if (!group.current.visible) return;

    // 0 : loin (problème) ; 1 : arrivé (solution).
    const built = smoothstep(1 - clamp(-distance, 0, 1), 0.35, 1);
    const attribute = dust.current.geometry.attributes.position;
    for (let i = 0; i < live.length; i++) attribute.array[i] = from[i] + (to[i] - from[i]) * built;
    attribute.needsUpdate = true;
    dust.current.material.opacity = 1 - built * 0.7;
    dust.current.material.color.set('#8f8aa8').lerp(new THREE.Color(field.glow), built);

    const t = reducedMotion ? 0 : clock.elapsedTime;
    solid.current.scale.setScalar(Math.max(0.001, smoothstep(built, 0.55, 1)));
    decor.current.scale.setScalar(Math.max(0.001, smoothstep(built, 0.75, 1)));
    solid.current.rotation.y = Math.sin(t * 0.8) * 0.55 + interaction.pointer.x * 0.4;
    solid.current.rotation.x = -interaction.pointer.y * 0.2;

    const narrow = size.width < 768;
    const centred = station.field === 'depart' || station.field === 'seuil';
    const aspect = size.width / size.height;
    group.current.position.set(
      narrow ? 0 : Math.min(2.9, aspect * 1.75) * (centred ? 0.85 : 1),
      (narrow ? 1.75 : 0.55) + Math.sin(t * 1.4 + index) * 0.08,
      -index * SPACING,
    );
    group.current.scale.setScalar(narrow ? 0.62 : 1);
  });

  const fictional = station.year > 2026;
  return (
    <group ref={group}>
      <points ref={dust} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[live, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.055} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
      <group ref={solid}>
        <mesh geometry={geometry}>{glossy(field.color)}</mesh>
        {/* Un maillage lumineux signale le futur imaginé. */}
        {fictional && (
          <mesh geometry={geometry} scale={1.07}>
            <meshBasicMaterial color="#ffffff" wireframe transparent opacity={0.14} />
          </mesh>
        )}
      </group>
      <group ref={decor}>
        <Decor field={field} />
      </group>
      <pointLight color={field.glow} intensity={18} distance={9} position={[-1.5, 1, 2.5]} />
    </group>
  );
}

export default function Emblems() {
  return STATIONS.map((station, index) => <Station key={station.id} station={station} index={index} />);
}
