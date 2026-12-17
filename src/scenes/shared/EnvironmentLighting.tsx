import React, { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import type { GraphicsQuality } from '../../store/useAppStore';
import type { WorldEnvironment } from '../../data/worlds';

export interface EraAtmosphereConfig {
  zenithColor: string;
  horizonColor: string;
  groundBounceColor: string;
  sunColor: string;
  sunDirection: [number, number, number];
  sunSize: number;
  cloudTint: string;
  cloudDensity: number;
  starIntensity: number;
  nebulaIntensity: number;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  envIntensity: number;
  bloomStrength: number;
  bloomThreshold: number;
}

export const ERA_ATMOSPHERE: Record<WorldEnvironment, EraAtmosphereConfig> = {
  ancient: {
    zenithColor: '#264366',
    horizonColor: '#d9a45f',
    groundBounceColor: '#755635',
    sunColor: '#ffe09c',
    sunDirection: [0.35, 0.42, -0.84],
    sunSize: 0.045,
    cloudTint: '#f7d9a3',
    cloudDensity: 0.34,
    starIntensity: 0.06,
    nebulaIntensity: 0.0,
    fogColor: '#b78951',
    fogNear: 26,
    fogFar: 120,
    envIntensity: 0.82,
    bloomStrength: 0.16,
    bloomThreshold: 0.99,
  },
  medieval: {
    zenithColor: '#2d4766',
    horizonColor: '#aeb9be',
    groundBounceColor: '#3f4732',
    sunColor: '#fff0c9',
    sunDirection: [-0.45, 0.48, -0.75],
    sunSize: 0.036,
    cloudTint: '#dde4ea',
    cloudDensity: 0.56,
    starIntensity: 0.0,
    nebulaIntensity: 0.0,
    fogColor: '#8d99a0',
    fogNear: 24,
    fogFar: 118,
    envIntensity: 0.8,
    bloomStrength: 0.16,
    bloomThreshold: 0.98,
  },
  modern: {
    zenithColor: '#161e2b',
    horizonColor: '#694e3f',
    groundBounceColor: '#26201c',
    sunColor: '#f3a458',
    sunDirection: [-0.55, 0.24, -0.8],
    sunSize: 0.04,
    cloudTint: '#856c5b',
    cloudDensity: 0.62,
    starIntensity: 0.14,
    nebulaIntensity: 0.0,
    fogColor: '#39322f',
    fogNear: 18,
    fogFar: 92,
    envIntensity: 0.82,
    bloomStrength: 0.22,
    bloomThreshold: 0.95,
  },
  future: {
    zenithColor: '#133a5c',
    horizonColor: '#8cd3d6',
    groundBounceColor: '#264252',
    sunColor: '#fff4d6',
    sunDirection: [0.28, 0.55, -0.78],
    sunSize: 0.034,
    cloudTint: '#d8f4f7',
    cloudDensity: 0.36,
    starIntensity: 0.05,
    nebulaIntensity: 0.0,
    fogColor: '#6aa9b3',
    fogNear: 28,
    fogFar: 135,
    envIntensity: 0.92,
    bloomStrength: 0.18,
    bloomThreshold: 0.98,
  },
  unknown: {
    zenithColor: '#0c081c',
    horizonColor: '#3b2460',
    groundBounceColor: '#181129',
    sunColor: '#cfa3ff',
    sunDirection: [0.18, 0.44, -0.88],
    sunSize: 0.052,
    cloudTint: '#8e62c7',
    cloudDensity: 0.22,
    starIntensity: 0.95,
    nebulaIntensity: 0.85,
    fogColor: '#211638',
    fogNear: 20,
    fogFar: 112,
    envIntensity: 0.88,
    bloomStrength: 0.26,
    bloomThreshold: 0.94,
  },
};

export const EraEnvironmentMap: React.FC<{
  environment: WorldEnvironment;
  customConfig?: Partial<EraAtmosphereConfig>;
}> = ({ environment, customConfig }) => {
  const { gl, scene } = useThree();
  const cfg = useMemo(
    () => ({ ...ERA_ATMOSPHERE[environment], ...customConfig }),
    [environment, customConfig]
  );

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();

    // Gradient sky sphere inside PMREM probe
    const domeGeo = new THREE.SphereGeometry(24, 24, 16);
    const domeMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {
        uZenith: { value: new THREE.Color(cfg.zenithColor) },
        uHorizon: { value: new THREE.Color(cfg.horizonColor) },
        uGround: { value: new THREE.Color(cfg.groundBounceColor) },
        uSunColor: { value: new THREE.Color(cfg.sunColor) },
        uSunDir: { value: new THREE.Vector3(...cfg.sunDirection).normalize() },
      },
      vertexShader: `
        varying vec3 vPos;
        void main() {
          vPos = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uZenith;
        uniform vec3 uHorizon;
        uniform vec3 uGround;
        uniform vec3 uSunColor;
        uniform vec3 uSunDir;
        varying vec3 vPos;
        void main() {
          float y = vPos.y;
          vec3 col = y >= 0.0
            ? mix(uHorizon, uZenith, pow(y, 0.55))
            : mix(uHorizon, uGround, pow(-y, 0.6));
          float sunDot = max(0.0, dot(vPos, uSunDir));
          col += uSunColor * (pow(sunDot, 24.0) * 1.8 + pow(sunDot, 4.0) * 0.35);
          gl_FragColor = vec4(col * 1.4, 1.0);
        }
      `,
    });
    const domeMesh = new THREE.Mesh(domeGeo, domeMat);
    envScene.add(domeMesh);

    // Bright specular key strip & secondary bounce card for convincing metallic highlights
    const keyPanelGeo = new THREE.PlaneGeometry(12, 8);
    const keyPanelMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(cfg.sunColor).multiplyScalar(2.6),
      side: THREE.DoubleSide,
    });
    const keyPanel = new THREE.Mesh(keyPanelGeo, keyPanelMat);
    keyPanel.position.set(
      cfg.sunDirection[0] * 14,
      Math.max(4, cfg.sunDirection[1] * 14),
      cfg.sunDirection[2] * 14
    );
    keyPanel.lookAt(0, 0, 0);
    envScene.add(keyPanel);

    const fillPanelGeo = new THREE.PlaneGeometry(16, 10);
    const fillPanelMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(cfg.horizonColor).multiplyScalar(1.35),
      side: THREE.DoubleSide,
    });
    const fillPanel = new THREE.Mesh(fillPanelGeo, fillPanelMat);
    fillPanel.position.set(-cfg.sunDirection[0] * 12, 6, -cfg.sunDirection[2] * 12);
    fillPanel.lookAt(0, 0, 0);
    envScene.add(fillPanel);

    const envRT = pmrem.fromScene(envScene, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = cfg.envIntensity;

    return () => {
      if (scene.environment === envRT.texture) {
        scene.environment = null;
      }
      envRT.dispose();
      pmrem.dispose();
      domeGeo.dispose();
      domeMat.dispose();
      keyPanelGeo.dispose();
      keyPanelMat.dispose();
      fillPanelGeo.dispose();
      fillPanelMat.dispose();
    };
  }, [gl, scene, cfg]);

  return null;
};

export const ProceduralSkyDome: React.FC<{
  environment: WorldEnvironment;
  reduceMotion?: boolean;
  customConfig?: Partial<EraAtmosphereConfig>;
}> = ({ environment, reduceMotion = false, customConfig }) => {
  const cfg = useMemo(
    () => ({ ...ERA_ATMOSPHERE[environment], ...customConfig }),
    [environment, customConfig]
  );

  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uZenith: { value: new THREE.Color(cfg.zenithColor) },
        uHorizon: { value: new THREE.Color(cfg.horizonColor) },
        uGround: { value: new THREE.Color(cfg.groundBounceColor) },
        uSunColor: { value: new THREE.Color(cfg.sunColor) },
        uSunDir: { value: new THREE.Vector3(...cfg.sunDirection).normalize() },
        uSunSize: { value: cfg.sunSize },
        uCloudTint: { value: new THREE.Color(cfg.cloudTint) },
        uCloudDensity: { value: cfg.cloudDensity },
        uStarIntensity: { value: cfg.starIntensity },
        uNebulaIntensity: { value: cfg.nebulaIntensity },
      },
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uZenith;
        uniform vec3 uHorizon;
        uniform vec3 uGround;
        uniform vec3 uSunColor;
        uniform vec3 uSunDir;
        uniform float uSunSize;
        uniform vec3 uCloudTint;
        uniform float uCloudDensity;
        uniform float uStarIntensity;
        uniform float uNebulaIntensity;
        varying vec3 vWorldDir;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        float fbm(vec2 p) {
          float s = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            s += noise(p) * a;
            p *= 2.04;
            a *= 0.5;
          }
          return s;
        }

        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = dir.y;

          vec3 col = h >= 0.0
            ? mix(uHorizon, uZenith, pow(clamp(h, 0.0, 1.0), 0.52))
            : mix(uHorizon, uGround, pow(clamp(-h, 0.0, 1.0), 0.7));

          // Sun/celestial disc & atmospheric scattering halo
          float sunCos = max(0.0, dot(dir, normalize(uSunDir)));
          float disc = smoothstep(1.0 - uSunSize * 0.14, 1.0 - uSunSize * 0.02, sunCos);
          float glow = pow(sunCos, 16.0) * 0.65 + pow(sunCos, 4.0) * 0.22;
          col += uSunColor * (disc * 2.2 + glow);

          // Procedural drifting clouds above horizon
          if (h > 0.02 && uCloudDensity > 0.01) {
            vec2 skyUv = dir.xz / (h + 0.18);
            vec2 drift = skyUv * 0.9 + vec2(uTime * 0.012, uTime * 0.005);
            float n = fbm(drift);
            float cloud = smoothstep(0.45, 0.82, n) * uCloudDensity * smoothstep(0.02, 0.22, h);
            vec3 litCloud = mix(uCloudTint * 0.82, uSunColor * 0.95 + uCloudTint * 0.35, pow(sunCos, 2.0));
            col = mix(col, litCloud, clamp(cloud, 0.0, 0.85));
          }

          // Twinkling circular pinpoint stars
          if (uStarIntensity > 0.01 && h > 0.0) {
            vec2 starCoord = vec2(atan(dir.z, dir.x) * 95.0, dir.y * 165.0);
            vec2 starCell = floor(starCoord);
            vec2 starFract = fract(starCoord) - 0.5;
            float sv = hash(starCell);
            float jitterX = (hash(starCell + 17.0) - 0.5) * 0.4;
            float jitterY = (hash(starCell + 53.0) - 0.5) * 0.4;
            float dStar = length(starFract - vec2(jitterX, jitterY));
            float star = step(0.978, sv) * smoothstep(0.18, 0.02, dStar) * smoothstep(0.0, 0.25, h);
            float twinkle = 0.65 + 0.35 * sin(uTime * 1.8 + sv * 30.0);
            col += vec3(0.92, 0.88, 1.0) * star * twinkle * uStarIntensity;
          }

          // Cosmic aurora / nebula ribbons for Unknown Rift
          if (uNebulaIntensity > 0.01 && h > -0.1) {
            vec2 nebUv = vec2(atan(dir.z, dir.x) * 2.2, dir.y * 3.5);
            float neb1 = fbm(nebUv + vec2(uTime * 0.008, 0.0));
            float neb2 = fbm(nebUv * 1.6 - vec2(0.0, uTime * 0.006));
            float band = smoothstep(0.42, 0.78, neb1 * 0.7 + neb2 * 0.4);
            vec3 nebCol = mix(vec3(0.28, 0.14, 0.56), vec3(0.55, 0.32, 0.85), neb2);
            col += nebCol * band * uNebulaIntensity * smoothstep(-0.1, 0.3, h);
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }, [cfg]);

  useFrame(({ clock }) => {
    if (!reduceMotion) {
      material.uniforms.uTime.value = clock.getElapsedTime();
    }
  });

  useEffect(() => {
    return () => material.dispose();
  }, [material]);

  return (
    <mesh material={material} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[170, 32, 20]} />
    </mesh>
  );
};

export const CinematicPostProcessing: React.FC<{
  quality: GraphicsQuality;
  environment: WorldEnvironment;
  customConfig?: Partial<EraAtmosphereConfig>;
}> = ({ quality, environment, customConfig }) => {
  const { gl, scene, camera, size } = useThree();
  const cfg = useMemo(
    () => ({ ...ERA_ATMOSPHERE[environment], ...customConfig }),
    [environment, customConfig]
  );

  const composerBundle = useMemo(() => {
    if (quality === 'low') return null;

    const pixelRatio = gl.getPixelRatio();
    const width = Math.max(1, size.width);
    const height = Math.max(1, size.height);
    const samples = quality === 'ultra' ? 4 : quality === 'high' ? 2 : 0;

    let renderTarget: THREE.WebGLRenderTarget | undefined;
    try {
      renderTarget = new THREE.WebGLRenderTarget(
        Math.floor(width * pixelRatio),
        Math.floor(height * pixelRatio),
        {
          type: THREE.HalfFloatType,
          samples,
        }
      );
    } catch {
      renderTarget = undefined;
    }

    const composer = new EffectComposer(gl, renderTarget);
    composer.setPixelRatio(pixelRatio);
    composer.setSize(width, height);

    const renderPass = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      cfg.bloomStrength * (quality === 'medium' ? 0.78 : 1.0),
      0.42,
      cfg.bloomThreshold
    );
    const outputPass = new OutputPass();

    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);

    return { composer, renderTarget, renderPass, bloomPass, outputPass };
  }, [gl, scene, camera, quality, cfg.bloomStrength, cfg.bloomThreshold, size.width, size.height]);

  useEffect(() => {
    if (!composerBundle) return;
    composerBundle.composer.setPixelRatio(gl.getPixelRatio());
    composerBundle.composer.setSize(size.width, size.height);
  }, [composerBundle, gl, size.width, size.height]);

  useEffect(() => {
    return () => {
      if (!composerBundle) return;
      composerBundle.bloomPass.dispose();
      composerBundle.outputPass.dispose();
      composerBundle.composer.dispose();
      composerBundle.renderTarget?.dispose();
    };
  }, [composerBundle]);

  // Priority 1 hands final scene render to EffectComposer when active
  useFrame((_, delta) => {
    if (composerBundle) {
      composerBundle.composer.render(delta);
    }
  }, composerBundle ? 1 : 0);

  return null;
};
