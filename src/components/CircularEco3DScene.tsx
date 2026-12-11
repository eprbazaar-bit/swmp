import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Layers,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  EcoStageKey,
  STATION_RING_RADIUS,
  SWM_8D_SEQUENCE_KEYS,
  SWM_8D_STAGES,
} from '../data/swm8dEcosystemData';
import { useLanguage } from '../context/LanguageContext';
import { EcoMaterialPalette, buildAll8EcoStations } from './eco3dBuilders';

export type { EcoStageKey };

// Reusable math objects at module scope (zero per-frame GC allocations)
const _dummy = new THREE.Object3D();
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _pointer = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
_raycaster.layers.set(1);

const BCP47_FALLBACK_MAP: Record<string, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  bn: 'bn-IN',
  mr: 'mr-IN',
  te: 'te-IN',
  ta: 'ta-IN',
  gu: 'gu-IN',
  ur: 'ur-IN',
  kn: 'kn-IN',
  or: 'or-IN',
  ml: 'ml-IN',
  pa: 'pa-IN',
  as: 'as-IN',
  ne: 'ne-NP',
  sa: 'sa-IN',
};

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function base64ToAudioBlobUrl(base64: string, mimeType: string): string {
  const binary = window.atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType || 'audio/wav' });
  return URL.createObjectURL(blob);
}

interface ClientAudioEntry {
  url: string;
  scriptText: string;
}

export const CircularEco3DScene: React.FC = () => {
  const { languageCode, currentLanguage } = useLanguage();
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Auto-start on Stage D1 (Start) with guided 8D tour + voice audio enabled
  const [activeStage, setActiveStage] = useState<EcoStageKey>('d1');
  const [autoTour, setAutoTour] = useState<boolean>(true);
  const [audioEnabled, setAudioEnabled] = useState<boolean>(true);
  const [audioState, setAudioState] = useState<'idle' | 'loading' | 'playing' | 'blocked'>('idle');
  const [replayTick, setReplayTick] = useState<number>(0);
  const [fullGuideOpen, setFullGuideOpen] = useState<boolean>(false);
  const [webglFailed, setWebglFailed] = useState(false);

  const stageRef = useRef<EcoStageKey>('d1');
  const transitionActiveRef = useRef<boolean>(true);
  const autoTourRef = useRef<boolean>(true);
  autoTourRef.current = autoTour;

  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const audioCacheRef = useRef<Map<string, ClientAudioEntry>>(new Map());
  const audioAbortRef = useRef<AbortController | null>(null);
  const autoAdvanceTimerRef = useRef<number | null>(null);
  const narrationGenRef = useRef<number>(0);

  const selectStageRef = useRef<(key: EcoStageKey, stopTour?: boolean) => void>(() => {});

  const clearAutoAdvanceTimer = useCallback(() => {
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
  }, []);

  const stopAllAudio = useCallback(() => {
    audioAbortRef.current?.abort();
    audioAbortRef.current = null;

    if (audioElementRef.current) {
      audioElementRef.current.onended = null;
      audioElementRef.current.onerror = null;
      audioElementRef.current.pause();
      audioElementRef.current.currentTime = 0;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser speech cancel quirks
      }
    }
  }, []);

  const selectStage = useCallback(
    (key: EcoStageKey, stopTour = true) => {
      clearAutoAdvanceTimer();
      stageRef.current = key;
      transitionActiveRef.current = true;
      setActiveStage(key);
      if (stopTour) {
        setAutoTour(false);
      }
    },
    [clearAutoAdvanceTimer]
  );

  selectStageRef.current = selectStage;

  const advanceToNextStage = useCallback(() => {
    const currentIdx = SWM_8D_SEQUENCE_KEYS.indexOf(stageRef.current);
    const nextIdx = (currentIdx + 1) % SWM_8D_SEQUENCE_KEYS.length;
    selectStage(SWM_8D_SEQUENCE_KEYS[nextIdx], false);
  }, [selectStage]);

  // Step Prev / Next through D1 -> D8 Start-to-End sequence
  const stepSequence = useCallback(
    (direction: -1 | 1) => {
      const idx = SWM_8D_SEQUENCE_KEYS.indexOf(activeStage);
      if (idx === -1) {
        selectStage(direction === 1 ? 'd1' : 'd8', true);
        return;
      }
      const nextIdx = (idx + direction + SWM_8D_SEQUENCE_KEYS.length) % SWM_8D_SEQUENCE_KEYS.length;
      selectStage(SWM_8D_SEQUENCE_KEYS[nextIdx], true);
    },
    [activeStage, selectStage]
  );

  // Fetch & cache WAV narration audio for any (stageKey, langCode) pair
  const loadStageAudio = useCallback(
    async (
      stageKey: EcoStageKey,
      langCode: string,
      signal?: AbortSignal
    ): Promise<ClientAudioEntry | null> => {
      const cacheKey = `${langCode}::${stageKey}`;
      const cached = audioCacheRef.current.get(cacheKey);
      if (cached) return cached;

      const resp = await fetch('/api/swm-stage-audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stageKey, languageCode: langCode }),
        signal,
      });

      if (!resp.ok) {
        return null;
      }

      const contentType = resp.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        return null;
      }

      const data = (await resp.json()) as {
        audioBase64?: string;
        mimeType?: string;
        scriptText?: string;
      };

      if (!data.audioBase64) return null;

      const url = base64ToAudioBlobUrl(data.audioBase64, data.mimeType || 'audio/wav');
      const entry: ClientAudioEntry = {
        url,
        scriptText: data.scriptText || '',
      };
      audioCacheRef.current.set(cacheKey, entry);
      return entry;
    },
    []
  );

  // Synchronized Auto-Tour + 23-Language Audio Narration Engine
  useEffect(() => {
    narrationGenRef.current += 1;
    const myGen = narrationGenRef.current;

    clearAutoAdvanceTimer();
    stopAllAudio();

    const scheduleTimerAdvance = (delayMs: number) => {
      clearAutoAdvanceTimer();
      if (!autoTourRef.current) return;
      autoAdvanceTimerRef.current = window.setTimeout(() => {
        if (narrationGenRef.current !== myGen || !autoTourRef.current) return;
        advanceToNextStage();
      }, delayMs);
    };

    // If audio is muted, simply advance on clean 6.2s interval when Auto Tour is ON
    if (!audioEnabled) {
      setAudioState('idle');
      if (autoTour) {
        scheduleTimerAdvance(6200);
      }
      return () => {
        clearAutoAdvanceTimer();
        stopAllAudio();
      };
    }

    const controller = new AbortController();
    audioAbortRef.current = controller;

    const speakBrowserFallback = () => {
      if (narrationGenRef.current !== myGen) return;
      const cfg = SWM_8D_STAGES.find((s) => s.key === activeStage) || SWM_8D_STAGES[0];
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          const utter = new SpeechSynthesisUtterance(`${cfg.title}. ${cfg.caption}`);
          utter.lang = BCP47_FALLBACK_MAP[languageCode] || 'en-IN';
          utter.rate = 0.98;
          utter.onstart = () => {
            if (narrationGenRef.current === myGen) setAudioState('playing');
          };
          utter.onend = () => {
            if (narrationGenRef.current !== myGen) return;
            setAudioState('idle');
            if (autoTourRef.current) scheduleTimerAdvance(1100);
          };
          utter.onerror = () => {
            if (narrationGenRef.current !== myGen) return;
            setAudioState('idle');
            if (autoTourRef.current) scheduleTimerAdvance(5500);
          };
          window.speechSynthesis.cancel();
          window.speechSynthesis.speak(utter);
          return;
        } catch {
          // Fall through to silent timed advance
        }
      }
      setAudioState('idle');
      if (autoTourRef.current) scheduleTimerAdvance(6200);
    };

    const runNarration = async () => {
      setAudioState('loading');
      try {
        const entry = await loadStageAudio(activeStage, languageCode, controller.signal);
        if (narrationGenRef.current !== myGen || controller.signal.aborted) return;

        if (!entry) {
          speakBrowserFallback();
          return;
        }

        if (!audioElementRef.current) {
          audioElementRef.current = new Audio();
        }
        const audio = audioElementRef.current;
        audio.src = entry.url;
        audio.preload = 'auto';

        audio.onended = () => {
          if (narrationGenRef.current !== myGen) return;
          setAudioState('idle');
          if (autoTourRef.current) {
            scheduleTimerAdvance(1100);
          }
        };

        audio.onerror = () => {
          if (narrationGenRef.current !== myGen) return;
          speakBrowserFallback();
        };

        try {
          await audio.play();
          if (narrationGenRef.current !== myGen) return;
          setAudioState('playing');

          // Quietly prefetch the next stage in the 8D sequence so transitions have zero gap
          if (autoTourRef.current) {
            const idx = SWM_8D_SEQUENCE_KEYS.indexOf(activeStage);
            if (idx !== -1) {
              const nextKey = SWM_8D_SEQUENCE_KEYS[(idx + 1) % SWM_8D_SEQUENCE_KEYS.length];
              void loadStageAudio(nextKey, languageCode).catch(() => {});
            }
          }
        } catch (playErr) {
          if (narrationGenRef.current !== myGen) return;
          if (playErr instanceof DOMException && playErr.name === 'NotAllowedError') {
            // Browser requires first user gesture for audio — keep 3D auto-tour moving & show 1-tap unlock
            setAudioState('blocked');
            if (autoTourRef.current) {
              scheduleTimerAdvance(6500);
            }
          } else {
            speakBrowserFallback();
          }
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (narrationGenRef.current !== myGen) return;
        speakBrowserFallback();
      }
    };

    void runNarration();

    return () => {
      clearAutoAdvanceTimer();
      stopAllAudio();
    };
  }, [
    activeStage,
    languageCode,
    audioEnabled,
    autoTour,
    replayTick,
    advanceToNextStage,
    clearAutoAdvanceTimer,
    loadStageAudio,
    stopAllAudio,
  ]);

  // Automatically unlock audio on the user's very first tap/click/key anywhere if browser blocked autoplay
  useEffect(() => {
    if (audioState !== 'blocked' || !audioEnabled) return;

    const unlock = () => {
      setReplayTick((t) => t + 1);
    };

    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [audioState, audioEnabled]);

  // Revoke all cached audio object URLs cleanly on unmount
  useEffect(() => {
    const cache = audioCacheRef.current;
    return () => {
      clearAutoAdvanceTimer();
      stopAllAudio();
      cache.forEach((item) => URL.revokeObjectURL(item.url));
      cache.clear();
    };
  }, [clearAutoAdvanceTimer, stopAllAudio]);

  // Close Full 8D Guide on Escape
  useEffect(() => {
    if (!fullGuideOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullGuideOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [fullGuideOpen]);

  // Three.js 8D Interactive WebGL Scene Lifecycle
  useEffect(() => {
    const mount = containerRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareGl();
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const isMobileViewport = window.innerWidth < 768;
    const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
    const width = mount.clientWidth || (isMobileViewport ? 340 : 640);
    const height = mount.clientHeight || (isMobileViewport ? 280 : 450);

    renderer.setSize(width, height);
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, isMobileViewport ? 1.5 : 2)
    );
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    // Scene & horizon-matched navy atmosphere
    const scene = new THREE.Scene();
    const bgHex = 0x07172e;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.023);

    // Studio environment reflections (RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // Camera starts sweeping smoothly from Overview into D1 Start
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(10.6, 7.8, 11.0);

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableZoom = !isCoarsePointer;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 4.8;
    controls.maxDistance = 19.0;
    controls.maxPolarAngle = Math.PI / 2.15;
    controls.minPolarAngle = 0.25;
    controls.target.set(0, 0.35, 0);
    controls.update();

    if (isCoarsePointer) {
      renderer.domElement.style.touchAction = 'pan-y';
    }

    const handleControlStart = () => {
      transitionActiveRef.current = false;
      setAutoTour(false);
    };
    controls.addEventListener('start', handleControlStart);

    // Warm/cool 3-point lighting rig
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x0b2922, 0.88);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff6e5, 2.15);
    keyLight.position.set(10, 15, 8);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 38;
      keyLight.shadow.camera.left = -9.5;
      keyLight.shadow.camera.right = 9.5;
      keyLight.shadow.camera.top = 9.5;
      keyLight.shadow.camera.bottom = -9.5;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x34d399, 0.95);
    rimLight.position.set(-11, 6.5, -9);
    scene.add(rimLight);

    // Shared PBR Material Library
    const mats: EcoMaterialPalette = {
      navyArch: new THREE.MeshStandardMaterial({ color: 0x102a4c, roughness: 0.42, metalness: 0.35 }),
      navyDark: new THREE.MeshStandardMaterial({ color: 0x091b33, roughness: 0.65, metalness: 0.15 }),
      whiteConcrete: new THREE.MeshStandardMaterial({
        color: 0xeef4f2,
        roughness: 0.78,
        metalness: 0.04,
      }),
      brushedSteel: new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        roughness: 0.22,
        metalness: 0.88,
      }),
      emerald: new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.32, metalness: 0.2 }),
      emeraldGlow: new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x059669,
        emissiveIntensity: 0.55,
        roughness: 0.25,
        metalness: 0.1,
      }),
      solar: new THREE.MeshStandardMaterial({ color: 0x0f3b6c, roughness: 0.18, metalness: 0.75 }),
      glass: new THREE.MeshPhysicalMaterial({
        color: 0xd1fae5,
        roughness: 0.12,
        metalness: 0.05,
        transmission: isSoftwareGl ? 0 : 0.65,
        transparent: true,
        opacity: isSoftwareGl ? 0.38 : 0.9,
        ior: 1.48,
        thickness: 0.4,
        depthWrite: false,
      }),
      foliage: new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.82, metalness: 0.02 }),
      warmBale: new THREE.MeshStandardMaterial({ color: 0xd6b485, roughness: 0.88, metalness: 0.0 }),
      blueBin: new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.42, metalness: 0.18 }),
      amberFuel: new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.38, metalness: 0.24 }),
      hazardRed: new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45, metalness: 0.12 }),
      compostEarth: new THREE.MeshStandardMaterial({
        color: 0x6b4f35,
        roughness: 0.94,
        metalness: 0.0,
      }),
      purpleVerify: new THREE.MeshStandardMaterial({
        color: 0xa855f7,
        emissive: 0x7e22ce,
        emissiveIntensity: 0.55,
        roughness: 0.26,
        metalness: 0.25,
      }),
    };

    const disposables: Array<{ dispose: () => void }> = Object.values(mats);
    const trackDisposable = (d: { dispose: () => void }) => {
      disposables.push(d);
    };
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposables.push(g);
      return g;
    };

    const setShadows = (obj: THREE.Object3D) => {
      if (isSoftwareGl) return;
      obj.traverse((child) => {
        if (child instanceof THREE.Mesh && child.material !== mats.glass) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });
    };

    // Extended architectural horizon floor + grounded circular terrace plinth
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x061428,
      roughness: 0.9,
      metalness: 0.05,
    });
    trackDisposable(floorMat);
    const floorMesh = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(28, 64)), floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -0.32;
    floorMesh.receiveShadow = !isSoftwareGl;
    worldGroup.add(floorMesh);

    const plinthBase = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(5.65, 5.95, 0.28, 64)),
      mats.navyDark
    );
    plinthBase.position.y = -0.18;
    worldGroup.add(plinthBase);

    const plinthDeck = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(5.4, 5.5, 0.08, 64)),
      mats.navyArch
    );
    plinthDeck.position.y = -0.02;
    worldGroup.add(plinthDeck);

    // Concentric rings (offset in Y to prevent z-fighting)
    const outerRing = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(5.1, 5.22, 64)),
      mats.emeraldGlow
    );
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.03;
    worldGroup.add(outerRing);

    const trackRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(STATION_RING_RADIUS, 0.055, 12, 96)),
      mats.brushedSteel
    );
    trackRing.rotation.x = Math.PI / 2;
    trackRing.position.y = 0.09;
    worldGroup.add(trackRing);

    const innerFlowRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(1.68, 0.035, 10, 64)),
      mats.emeraldGlow
    );
    innerFlowRing.rotation.x = Math.PI / 2;
    innerFlowRing.position.y = 0.12;
    worldGroup.add(innerFlowRing);

    // Central Circular Recovery Hub (7-part composite)
    const centralHub = new THREE.Group();
    const hubPodium = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.18, 1.32, 0.26, 32)),
      mats.whiteConcrete
    );
    hubPodium.position.y = 0.15;
    centralHub.add(hubPodium);

    const hubCore = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.42, 0.52, 1.48, 24)),
      mats.navyArch
    );
    hubCore.position.y = 0.96;
    centralHub.add(hubCore);

    const hubDome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.98, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.52)),
      mats.glass
    );
    hubDome.position.y = 0.28;
    hubDome.renderOrder = 3;
    centralHub.add(hubDome);

    const hubRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.98, 0.05, 12, 48)),
      mats.emerald
    );
    hubRing.rotation.x = Math.PI / 2;
    hubRing.position.y = 0.3;
    centralHub.add(hubRing);

    const rotorGroup = new THREE.Group();
    rotorGroup.position.y = 1.75;
    const rotorSpindle = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 0.45, 16)),
      mats.brushedSteel
    );
    rotorGroup.add(rotorSpindle);

    const bladeGeo = trackGeo(new THREE.BoxGeometry(0.96, 0.05, 0.16));
    for (let i = 0; i < 3; i++) {
      const bladePivot = new THREE.Group();
      bladePivot.rotation.y = (i * Math.PI * 2) / 3;
      const blade = new THREE.Mesh(bladeGeo, mats.emeraldGlow);
      blade.position.set(0.52, 0.14, 0);
      blade.rotation.x = 0.22;
      bladePivot.add(blade);
      rotorGroup.add(bladePivot);
    }
    centralHub.add(rotorGroup);
    worldGroup.add(centralHub);

    // 8 Radial conduits connecting D1..D8 stations into the central hub
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      const pipe = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 2.45, 10)),
        mats.brushedSteel
      );
      pipe.rotation.z = Math.PI / 2;
      pipe.rotation.y = -angle;
      pipe.position.set(Math.cos(angle) * 2.38, 0.13, Math.sin(angle) * 2.38);
      worldGroup.add(pipe);
    }

    // Build all 8 composite D1..D8 stations
    const { clickProxies, stationCoords, dryerDrum, beaconRingD8 } = buildAll8EcoStations(
      worldGroup,
      mats,
      maxAnisotropy,
      trackGeo,
      trackDisposable
    );

    // Active station spotlight halo ring on deck
    const activeHaloMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.2,
    });
    trackDisposable(activeHaloMat);
    const activeHaloRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.96, 0.045, 12, 40)),
      activeHaloMat
    );
    activeHaloRing.rotation.x = Math.PI / 2;
    activeHaloRing.position.set(STATION_RING_RADIUS, 0.05, 0);
    activeHaloRing.visible = true;
    worldGroup.add(activeHaloRing);

    // Instanced multi-stream circular waste packets flowing D1 -> D8
    const PACKET_COUNT = 24;
    const packetGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.12, 0.22));
    const packetMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.3,
      metalness: 0.25,
    });
    trackDisposable(packetMat);

    const packetMesh = new THREE.InstancedMesh(packetGeo, packetMat, PACKET_COUNT);
    packetMesh.frustumCulled = false;
    const palette = [
      new THREE.Color(0x10b981),
      new THREE.Color(0x38bdf8),
      new THREE.Color(0xf59e0b),
      new THREE.Color(0xe2e8f0),
    ];
    for (let i = 0; i < PACKET_COUNT; i++) {
      packetMesh.setColorAt(i, palette[i % palette.length]);
    }
    if (packetMesh.instanceColor) packetMesh.instanceColor.needsUpdate = true;
    worldGroup.add(packetMesh);

    setShadows(worldGroup);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycasting: click directly on any D1..D8 3D station
    let pointerDownX = 0;
    let pointerDownY = 0;
    let lastHoverCheck = 0;

    const updatePointerNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (isCoarsePointer) return;
      const now = performance.now();
      if (now - lastHoverCheck < 50) return;
      lastHoverCheck = now;

      updatePointerNdc(e.clientX, e.clientY);
      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster.intersectObjects(clickProxies, false);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
      if (dist > 6) return;

      updatePointerNdc(e.clientX, e.clientY);
      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster.intersectObjects(clickProxies, false);
      if (hits.length > 0) {
        const key = hits[0].object.userData.stageKey as EcoStageKey | undefined;
        if (key) {
          selectStageRef.current(key, true);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 200);
        const h = Math.max(entry.contentRect.height, 200);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(mount);

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();
    let elapsedTotal = 0;

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 6);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 6);
      } else {
        frameId = window.setTimeout(cb, 90);
      }
    }

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.08);
      if (!prefersReducedMotion) {
        elapsedTotal += dt;
      }

      rotorGroup.rotation.y = elapsedTotal * 0.85;
      innerFlowRing.rotation.z = elapsedTotal * 0.35;
      dryerDrum.rotation.x = elapsedTotal * 1.1;
      beaconRingD8.rotation.z = elapsedTotal * 0.9;

      for (let i = 0; i < PACKET_COUNT; i++) {
        const angle = (i / PACKET_COUNT) * Math.PI * 2 + elapsedTotal * 0.2;
        const x = Math.cos(angle) * STATION_RING_RADIUS;
        const z = Math.sin(angle) * STATION_RING_RADIUS;
        const bob = Math.sin(elapsedTotal * 2.2 + i) * 0.022;
        _dummy.position.set(x, 0.19 + bob, z);
        _dummy.rotation.set(0, -angle, 0);
        _dummy.scale.setScalar(1);
        _dummy.updateMatrix();
        packetMesh.setMatrixAt(i, _dummy.matrix);
      }
      packetMesh.instanceMatrix.needsUpdate = true;

      const selectedCoord = stationCoords[stageRef.current];
      if (selectedCoord) {
        activeHaloRing.visible = true;
        const lambdaHalo = 6.5;
        activeHaloRing.position.x = THREE.MathUtils.damp(
          activeHaloRing.position.x,
          selectedCoord.x,
          lambdaHalo,
          dt
        );
        activeHaloRing.position.z = THREE.MathUtils.damp(
          activeHaloRing.position.z,
          selectedCoord.z,
          lambdaHalo,
          dt
        );
        activeHaloRing.rotation.z = elapsedTotal * 0.6;
      } else {
        activeHaloRing.visible = false;
      }

      if (transitionActiveRef.current) {
        const activeCfg = SWM_8D_STAGES.find((s) => s.key === stageRef.current) || SWM_8D_STAGES[0];
        _targetPos.set(...activeCfg.camPos);
        _targetLook.set(...activeCfg.target);

        const lambda = 4.2;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, lambda, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, lambda, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, lambda, dt);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, lambda, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, lambda, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, lambda, dt);

        if (
          camera.position.distanceTo(_targetPos) < 0.05 &&
          controls.target.distanceTo(_targetLook) < 0.05
        ) {
          transitionActiveRef.current = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.removeEventListener('start', handleControlStart);
      controls.dispose();
      envTarget.dispose();
      disposables.forEach((item) => item.dispose());
      renderer.dispose();
    };
  }, []);

  const currentConfig = SWM_8D_STAGES.find((s) => s.key === activeStage) || SWM_8D_STAGES[0];
  const progressPercent = currentConfig.stepNumber ? (currentConfig.stepNumber / 8) * 100 : 100;

  return (
    <>
      <div className="flex flex-col h-full rounded-2xl overflow-hidden bg-[#07172E] border border-white/12 shadow-xl">
        {/* Unobstructed 3D Interactive Canvas Viewport */}
        <div className="relative flex-1 min-h-[280px] sm:min-h-[370px] lg:min-h-[420px] w-full">
          {webglFailed ? (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 sm:p-8 text-center text-white bg-gradient-to-br from-[#07172E] via-[#0F2747] to-[#064E3B]">
              <p className="font-display text-lg font-semibold mb-2">
                8D Circular SWM Ecosystem (Start to End)
              </p>
              <p className="text-sm text-slate-300 max-w-sm">
                Your browser does not currently have WebGL active. Use the D1–D8 controls below to
                walk through the complete start-to-end Solid Waste Management process with audio.
              </p>
            </div>
          ) : (
            <div
              ref={containerRef}
              className="w-full h-full cursor-grab active:cursor-grabbing"
              aria-label="Interactive 3D 8D Solid Waste Management Ecosystem from D1 Source Segregation to D8 Sanitary Landfill and Annual Returns"
            />
          )}

          {/* Minimal static top-left title badge (solid dark surface, zero backdrop-filter over WebGL) */}
          <div className="pointer-events-none absolute top-3 left-3 sm:top-3.5 sm:left-3.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#061326]/92 border border-white/15 max-w-[calc(100%-218px)]">
            <p className="text-[11px] font-medium text-emerald-300 tracking-wide truncate">
              <span className="sm:hidden">3D 8D Auto · Audio</span>
              <span className="hidden sm:inline">
                Interactive 3D SWM Ecosystem · 8D Auto Audio Tour
              </span>
            </p>
          </div>

          {/* Compact top-right utility cluster: Audio Mute/Unmute, Auto Tour Play/Pause, Reset */}
          <div className="absolute top-3 right-3 sm:top-3.5 sm:right-3.5 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (!audioEnabled) {
                  setAudioEnabled(true);
                  setReplayTick((t) => t + 1);
                } else if (audioState === 'blocked') {
                  setReplayTick((t) => t + 1);
                } else {
                  setAudioEnabled(false);
                }
              }}
              aria-pressed={audioEnabled && audioState !== 'blocked'}
              aria-label={audioEnabled ? 'Mute 8D audio explanation' : 'Enable 8D audio explanation'}
              className={`inline-flex items-center gap-1 px-2.5 min-h-[34px] sm:min-h-0 sm:py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                audioEnabled && audioState !== 'blocked'
                  ? 'bg-emerald-600 border-emerald-500 text-white'
                  : 'bg-[#061326]/92 hover:bg-[#0F2747] border-white/15 text-emerald-300'
              }`}
            >
              {audioState === 'loading' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : audioEnabled && audioState !== 'blocked' ? (
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {audioState === 'blocked' ? 'Play Audio' : audioEnabled ? 'Audio' : 'Muted'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setAutoTour((prev) => !prev)}
              aria-pressed={autoTour}
              aria-label={autoTour ? 'Pause 8D auto tour' : 'Resume 8D auto tour'}
              className={`inline-flex items-center gap-1 px-2.5 min-h-[34px] sm:min-h-0 sm:py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                autoTour
                  ? 'bg-[#122E53] border-emerald-400/50 text-emerald-300'
                  : 'bg-[#061326]/92 hover:bg-[#0F2747] border-white/15 text-slate-200'
              }`}
            >
              {autoTour ? (
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{autoTour ? 'Auto' : 'Tour'}</span>
            </button>

            <button
              type="button"
              onClick={() => selectStage('overview', true)}
              aria-label="Reset 3D camera to full 8D ecosystem overview"
              className="inline-flex items-center justify-center w-[34px] h-[34px] sm:w-auto sm:h-auto sm:px-2 sm:py-1.5 rounded-lg bg-[#061326]/92 hover:bg-[#0F2747] border border-white/15 text-[11px] font-medium text-slate-200 transition-colors cursor-pointer"
              title="Full 8D Overview"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Below-Canvas 8D Start-to-End Interactive Control & Audio Narration Dock */}
        <div className="bg-[#0B1F3A] border-t border-white/10 p-3 sm:p-4 space-y-3">
          {/* Synchronized 23-Language Audio Narration Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#07172E] border border-emerald-500/25">
            <div className="flex items-center gap-2 min-w-0">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 shrink-0">
                {audioState === 'loading' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : audioEnabled && audioState !== 'blocked' ? (
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0">
                <p className="text-[11.5px] font-semibold text-white truncate">
                  {audioState === 'playing'
                    ? `Speaking ${currentConfig.code} Explanation`
                    : audioState === 'loading'
                      ? `Preparing ${currentConfig.code} Voice...`
                      : audioState === 'blocked'
                        ? 'Voice Guide Ready (Tap to Unmute)'
                        : audioEnabled
                          ? `Auto Voice Guide (${currentConfig.code})`
                          : 'Audio Guide Muted'}
                </p>
                <p
                  data-no-translate="true"
                  className="text-[10.5px] text-emerald-300 truncate font-medium"
                >
                  Voice Language: {currentLanguage.nativeName} ({currentLanguage.englishName})
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {audioState === 'blocked' ? (
                <button
                  type="button"
                  onClick={() => {
                    setAudioEnabled(true);
                    setReplayTick((t) => t + 1);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold transition-colors cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Play Voice Now</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setAudioEnabled(true);
                    setReplayTick((t) => t + 1);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] text-slate-100 text-[11px] font-semibold transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  <span>Replay</span>
                </button>
              )}
            </div>
          </div>

          {/* 8D Stage Selector Tabs + Step Controls */}
          <div className="flex items-center justify-between gap-2">
            <div
              role="tablist"
              aria-label="Inspect 8D start-to-end SWM stages"
              className="flex overflow-x-auto no-scrollbar items-center gap-1.5 py-0.5 flex-1 min-w-0"
            >
              {SWM_8D_STAGES.map((stage) => {
                const isSelected = stage.key === activeStage;
                return (
                  <button
                    key={stage.key}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => selectStage(stage.key, true)}
                    className={`px-2.5 min-h-[34px] sm:min-h-0 sm:py-1.5 text-[11.5px] font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-white/[0.06] text-slate-300 hover:bg-white/[0.13] hover:text-white'
                    }`}
                  >
                    {stage.shortLabel}
                  </button>
                );
              })}
            </div>

            {/* Prev / Next Step Buttons */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => stepSequence(-1)}
                aria-label="Previous 8D process stage"
                className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-white/[0.07] hover:bg-white/[0.15] text-slate-200 border border-white/10 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => stepSequence(1)}
                aria-label="Next 8D process stage"
                className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Start-to-End Visual Progress Bar */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10.5px] font-medium text-slate-400">
              <span className="text-emerald-300 font-semibold">
                {currentConfig.stepNumber
                  ? `Stage ${currentConfig.stepNumber} of 8 · ${currentConfig.phaseTag}`
                  : 'Complete 8D Lifecycle · D1 Start to D8 End'}
              </span>
              <button
                type="button"
                onClick={() => setFullGuideOpen(true)}
                className="inline-flex items-center gap-1 text-emerald-300 hover:text-white font-semibold transition-colors cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Full 8D Process Guide</span>
              </button>
            </div>
            <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Active Stage Explanation Card */}
          <div className="rounded-xl bg-[#07172E]/85 border border-white/10 p-3 space-y-2.5">
            <div className="space-y-1">
              <h3 className="font-display text-sm font-bold text-white leading-snug">
                {currentConfig.title}
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">{currentConfig.caption}</p>
            </div>

            <ul className="space-y-1 pt-0.5">
              {currentConfig.detailedSteps.map((step, idx) => (
                <li
                  key={step}
                  className="flex items-start gap-2 text-[11.5px] text-slate-200 leading-snug"
                >
                  <span className="font-mono-tabular text-[10px] font-bold text-emerald-300 mt-0.5 shrink-0">
                    0{idx + 1}.
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ul>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1.5 border-t border-white/10">
              <div className="rounded-lg bg-white/[0.04] px-2.5 py-2">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Input
                </p>
                <p className="text-[11px] font-medium text-white mt-0.5 leading-snug">
                  {currentConfig.inputStream}
                </p>
              </div>
              <div className="rounded-lg bg-white/[0.04] px-2.5 py-2">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                  Output / Next
                </p>
                <p className="text-[11px] font-medium text-white mt-0.5 leading-snug">
                  {currentConfig.outputStream}
                </p>
              </div>
              <div className="rounded-lg bg-white/[0.04] px-2.5 py-2">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                  Compliance Gate
                </p>
                <p className="text-[11px] font-medium text-white mt-0.5 leading-snug">
                  {currentConfig.complianceCheckpoint}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Full 8D Start-to-End Process Walkthrough Modal */}
      {fullGuideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Complete 8D Start-to-End SWM Process Guide"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#061326]/80"
          onClick={() => setFullGuideOpen(false)}
        >
          <div
            className="w-full max-w-5xl max-h-[88dvh] flex flex-col rounded-2xl bg-[#07172E] border border-white/15 shadow-2xl overflow-hidden text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-[#0B1F3A] border-b border-white/10 flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                  Interactive 3D SWM Ecosystem · Complete Start-to-End Blueprint
                </p>
                <h2 className="font-display text-lg sm:text-xl font-bold text-white mt-0.5">
                  8D Solid Waste Management Full Process (D1 Start → D8 End)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setFullGuideOpen(false)}
                aria-label="Close 8D process guide"
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {SWM_8D_STAGES.filter((s) => s.stepNumber !== null).map((stage) => {
                  const isCurrent = stage.key === activeStage;
                  return (
                    <div
                      key={stage.key}
                      className={`rounded-xl p-4 border transition-colors flex flex-col justify-between gap-3 ${
                        isCurrent
                          ? 'bg-emerald-950/50 border-emerald-500/70'
                          : 'bg-[#0B1F3A]/85 border-white/10 hover:border-emerald-400/40'
                      }`}
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold text-white"
                            style={{ backgroundColor: stage.accentHex }}
                          >
                            <span>{stage.code}</span>
                            <span className="opacity-85">· {stage.phaseTag}</span>
                          </span>
                          <span className="font-mono-tabular text-[11px] text-slate-400">
                            Step {stage.stepNumber} / 8
                          </span>
                        </div>

                        <h3 className="font-display text-base font-bold text-white">
                          {stage.title}
                        </h3>
                        <p className="text-xs text-slate-300 leading-relaxed">{stage.caption}</p>

                        <ul className="space-y-1.5 pt-1">
                          {stage.detailedSteps.map((line) => (
                            <li
                              key={line}
                              className="flex items-start gap-2 text-xs text-slate-200 leading-snug"
                            >
                              <CheckCircle2
                                className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5"
                                aria-hidden="true"
                              />
                              <span>{line}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="pt-3 border-t border-white/10 space-y-2.5">
                        <div className="grid grid-cols-2 gap-2 text-[11px]">
                          <div className="rounded-lg bg-white/[0.04] p-2">
                            <span className="text-slate-400 block text-[10px] uppercase font-semibold">
                              Input
                            </span>
                            <span className="text-slate-100 font-medium">{stage.inputStream}</span>
                          </div>
                          <div className="rounded-lg bg-white/[0.04] p-2">
                            <span className="text-emerald-400 block text-[10px] uppercase font-semibold">
                              Output
                            </span>
                            <span className="text-slate-100 font-medium">{stage.outputStream}</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] text-sky-300 font-medium truncate">
                            {stage.complianceCheckpoint}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setAudioEnabled(true);
                              selectStage(stage.key, true);
                              setFullGuideOpen(false);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <span>Focus &amp; Listen</span>
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="px-5 py-3.5 bg-[#0B1F3A] border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs text-slate-300">
                Watch and listen to the full D1 → D8 sequence automatically in{' '}
                <strong data-no-translate="true" className="text-emerald-300">
                  {currentLanguage.nativeName}
                </strong>
                .
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setFullGuideOpen(false);
                    setAudioEnabled(true);
                    selectStage('d1', false);
                    setAutoTour(true);
                    setReplayTick((t) => t + 1);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Start 3D Auto Audio Tour (D1 → D8)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFullGuideOpen(false)}
                  className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/18 text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
