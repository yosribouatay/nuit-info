import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { audio } from '../audio/SpatialAudioEngine.js';
import { interaction, reducedMotion } from '../store.js';

const { damp } = THREE.MathUtils;

/** La fusée temporelle. Son nez pointe vers le fond du tunnel (-z). */
export default function Rocket() {
  const rig = useRef();
  const spin = useRef();
  const flame = useRef();
  const flameMaterial = useRef();
  const sparks = useRef();
  const narrow = useThree((s) => s.size.width < 768);

  const profile = useMemo(
    () => [[0, -1], [0.3, -1], [0.38, -0.65], [0.42, -0.1], [0.38, 0.45], [0.25, 0.9], [0.1, 1.18], [0, 1.3]].map(([r, y]) => new THREE.Vector2(r, y)),
    [],
  );
  const fin = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0.3, -0.35);
    shape.quadraticCurveTo(0.85, -0.75, 0.9, -1.35);
    shape.lineTo(0.32, -0.95);
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, { depth: 0.06, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
  }, []);
  const trail = useMemo(() => {
    const positions = new Float32Array(160 * 3);
    for (let i = 0; i < 160; i++) {
      positions.set([(Math.random() - 0.5) * 0.35, (Math.random() - 0.5) * 0.35, Math.random() * 4], i * 3);
    }
    return positions;
  }, []);

  useFrame(({ camera, clock, size }, dt) => {
    const t = reducedMotion ? 0 : clock.elapsedTime;
    const speed = Math.min(1, interaction.speed + interaction.charge);
    // Sur grand écran, la fusée vole sous l'emblème ; sur mobile, au centre.
    const atStop = 1 - Math.min(1, speed * 3);
    const homeX = narrow ? 0.55 : 0.2 + (size.width > 1100 ? 0.5 : 0) * atStop;
    const homeY = narrow ? 0.05 : -1.35;
    const g = rig.current;
    g.position.x = damp(g.position.x, homeX + interaction.pointer.x * 0.8, 3, dt);
    g.position.y = damp(g.position.y, homeY + interaction.pointer.y * 0.35 + Math.sin(t * 2.2) * 0.06, 3, dt);
    g.position.z = camera.position.z - 7.5 - speed * 1.8;
    g.rotation.z = damp(g.rotation.z, -interaction.pointer.x * 0.45, 4, dt);
    g.rotation.x = damp(g.rotation.x, interaction.pointer.y * 0.18 + 0.12 + 0.12 * atStop, 4, dt);
    g.rotation.y = damp(g.rotation.y, -interaction.pointer.x * 0.2 - 0.38 * atStop, 3, dt);
    g.scale.setScalar(narrow ? 0.42 : 0.72);
    spin.current.rotation.y += dt * (0.5 + speed * 7) * (reducedMotion ? 0 : 1);

    flame.current.scale.set(1, 0.7 + speed * 1.8 + audio.levels.sub * 0.5 + Math.sin(t * 31) * 0.06, 1);
    flameMaterial.current.uTime = t;
    flameMaterial.current.uSpeed = speed;

    const p = sparks.current.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let z = p.getZ(i) + dt * (2 + speed * 16 + (i % 5) * 0.4);
      if (z > 4) z = 0;
      p.setZ(i, z);
    }
    p.needsUpdate = true;
  });

  return (
    <group ref={rig}>
      <group rotation-x={-Math.PI / 2}>
        <group ref={spin}>
          <mesh>
            <latheGeometry args={[profile, 40]} />
            <meshStandardMaterial color="#f6f3ff" metalness={0.55} roughness={0.22} />
          </mesh>
          <mesh position-y={0.88}>
            <coneGeometry args={[0.27, 0.46, 40]} />
            <meshStandardMaterial color="#ff4f81" metalness={0.5} roughness={0.25} emissive="#ff4f81" emissiveIntensity={0.25} />
          </mesh>
          {[-0.45, 0.45].map((y) => (
            <mesh key={y} position-y={y} rotation-x={Math.PI / 2}>
              <torusGeometry args={[0.41, 0.035, 12, 48]} />
              <meshStandardMaterial color="#ffc857" metalness={0.9} roughness={0.2} emissive="#ffc857" emissiveIntensity={0.5} />
            </mesh>
          ))}
          {[0, 1, 2].map((i) => (
            <group key={i} rotation-y={(i * Math.PI * 2) / 3}>
              <mesh geometry={fin}>
                <meshStandardMaterial color="#7c6bff" metalness={0.6} roughness={0.25} emissive="#7c6bff" emissiveIntensity={0.3} />
              </mesh>
              <group position={[0, 0.08, 0.4]}>
                <mesh>
                  <torusGeometry args={[0.13, 0.035, 12, 32]} />
                  <meshStandardMaterial color="#ffc857" metalness={0.9} roughness={0.2} />
                </mesh>
                <mesh>
                  <circleGeometry args={[0.12, 32]} />
                  <meshBasicMaterial color="#5ff2ff" />
                </mesh>
              </group>
            </group>
          ))}
          <mesh position-y={-1.07}>
            <cylinderGeometry args={[0.22, 0.3, 0.18, 32]} />
            <meshStandardMaterial color="#2a2250" metalness={0.9} roughness={0.35} />
          </mesh>
        </group>
        <group ref={flame} position-y={-1.15}>
          <mesh position-y={-0.65} rotation-x={Math.PI}>
            <coneGeometry args={[0.26, 1.3, 28, 12, true]} />
            <flameMaterial ref={flameMaterial} transparent depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
          </mesh>
        </group>
      </group>
      <points ref={sparks} position-z={1.5} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[trail, 3]} />
        </bufferGeometry>
        <pointsMaterial color="#ffb36b" size={0.045} transparent opacity={0.8} depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
    </group>
  );
}
