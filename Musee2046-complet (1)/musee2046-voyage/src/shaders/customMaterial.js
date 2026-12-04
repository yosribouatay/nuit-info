import { shaderMaterial } from '@react-three/drei';
import { extend } from '@react-three/fiber';
import * as THREE from 'three';

const vertexShader = /* glsl */ `
varying vec2 vUv;
varying vec3 vPos;
void main(){
  vUv = uv;
  vPos = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

// Tunnel temporel : traînées de lumière, spirales et anneaux qui défilent.
const tunnelFragment = /* glsl */ `
uniform float uTime, uTravel, uSpeed, uBass, uVoice, uShock;
uniform vec3 uColor, uGlow;
varying vec2 vUv;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float x = mod(i.x, 24.0), x1 = mod(i.x + 1.0, 24.0); // sans couture autour du tube
  return mix(mix(hash(vec2(x, i.y)), hash(vec2(x1, i.y)), f.x),
             mix(hash(vec2(x, i.y + 1.0)), hash(vec2(x1, i.y + 1.0)), f.x), f.y);
}

void main(){
  float angle = vUv.x;
  float depth = vUv.y * 60.0 + uTravel * 0.12 + uTime * 0.25;
  float swirl = angle * 24.0 + depth * 0.35;

  float lane = floor(angle * 96.0);
  float streak = smoothstep(0.82 - uSpeed * 0.25, 1.0, noise(vec2(lane * 0.25, depth * (1.6 - uSpeed) + hash(vec2(lane, 1.0)) * 40.0)));
  streak *= step(0.45, hash(vec2(lane, 7.0)));
  float cloud = pow(noise(vec2(swirl, depth * 0.45)), 2.5);
  float spiral = pow(0.5 + 0.5 * sin(swirl * 6.28318 / 8.0 + depth), 8.0);
  float ring = pow(0.5 + 0.5 * sin(depth * 3.14159), 40.0);

  vec3 color = vec3(0.018, 0.008, 0.06);
  color += mix(uColor, uGlow, noise(vec2(swirl * 0.5, depth * 0.2))) * cloud * 0.55;
  color += uColor * spiral * 0.1;
  color += uGlow * ring * (0.18 + uBass * 0.5);
  color += mix(uGlow, vec3(1.0), 0.35) * streak * (0.5 + uSpeed * 1.8 + uVoice * 0.5);

  float far = smoothstep(0.55, 1.0, vUv.y);   // lumière au bout du tunnel
  color = mix(color, uGlow * 0.55 + 0.1, far * far * 0.75);
  color *= smoothstep(0.0, 0.18, vUv.y);
  color += uColor * (1.0 - uShock) * step(uShock, 1.0) * smoothstep(0.12, 0.0, abs(vUv.y - uShock));
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}
`;

// Flamme du réacteur.
const flameFragment = /* glsl */ `
uniform float uTime, uSpeed;
varying vec2 vUv;
varying vec3 vPos;
void main(){
  float t = vUv.y;
  float flicker = 0.75 + 0.25 * sin(uTime * 38.0 + vPos.x * 30.0 + vPos.y * 18.0);
  vec3 color = mix(vec3(1.0, 0.95, 0.75), vec3(1.0, 0.33, 0.12), smoothstep(0.0, 0.45, t));
  color = mix(color, vec3(0.45, 0.2, 1.0), smoothstep(0.45, 1.0, t));
  gl_FragColor = vec4(color * (1.6 + uSpeed), (1.0 - t) * flicker);
  #include <colorspace_fragment>
}
`;

const TunnelMaterial = shaderMaterial(
  { uTime: 0, uTravel: 0, uSpeed: 0, uBass: 0, uVoice: 0, uShock: 2, uColor: new THREE.Color('#ffc857'), uGlow: new THREE.Color('#ff7a45') },
  vertexShader,
  tunnelFragment,
);
const FlameMaterial = shaderMaterial({ uTime: 0, uSpeed: 0 }, vertexShader, flameFragment);

extend({ TunnelMaterial, FlameMaterial });
