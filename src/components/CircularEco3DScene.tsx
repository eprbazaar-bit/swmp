import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RotateCcw } from 'lucide-react';

export type EcoStageKey = 'overview' | 'bwg' | 'mrf' | 'cbg' | 'wte';

interface StageConfig {
  key: EcoStageKey;
  label: string;
  caption: string;
  camPos: [number, number, number];
  target: [number, number, number];
}

const ECO_STAGES: StageConfig[] = [
  {
    key: 'overview',
    label: 'Full Ecosystem',
    caption: 'Integrated circular Solid Waste Management workflow from source segregation to resource recovery.',
    camPos: [9.8, 7.2, 10.2],
    target: [0, 0.4, 0],
  },
  {
    key: 'bwg',
    label: 'BWG Segregation',
    caption: 'Bulk Waste Generator smart campus station sorting biodegradable, dry recyclable, and inert streams.',
    camPos: [5.4, 3.6, 5.2],
    target: [3.2, 0.5, 0],
  },
  {
    key: 'mrf',
    label: 'MRF Sorting',
    caption: 'Material Recovery Facility baling clean dry recyclables linked with Waste Channel Partner ScrapLine.in.',
    camPos: [-1.4, 3.8, 6.2],
    target: [0, 0.6, 3.2],
  },
  {
    key: 'cbg',
    label: 'Biogas & CBG',
    caption: 'Anaerobic biomethanation domes and composting units converting organic waste into clean bio-energy.',
    camPos: [-5.8, 3.7, -4.4],
    target: [-3.2, 0.6, 0],
  },
  {
    key: 'wte',
    label: 'RDF & WtE',
    caption: 'Refuse Derived Fuel and thermal Waste-to-Energy recovery for non-recyclable high-calorific fractions.',
    camPos: [2.4, 3.9, -6.0],
    target: [0, 0.7, -3.2],
  },
];

// Reusable math objects at module scope (zero per-frame GC allocations)
const _dummy = new THREE.Object3D();
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();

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

export const CircularEco3DScene: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [activeStage, setActiveStage] = useState<EcoStageKey>('overview');
  const [webglFailed, setWebglFailed] = useState(false);

  const stageRef = useRef<EcoStageKey>('overview');
  const transitionActiveRef = useRef<boolean>(false);

  const selectStage = (key: EcoStageKey) => {
    stageRef.current = key;
    transitionActiveRef.current = true;
    setActiveStage(key);
  };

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
    const height = mount.clientHeight || (isMobileViewport ? 270 : 440);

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

    // Scene & horizon-matched navy atmosphere
    const scene = new THREE.Scene();
    const bgHex = 0x07172e;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.026);

    // Studio environment reflections (RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // Camera
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(9.8, 7.2, 10.2);

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableZoom = !isCoarsePointer;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 5.2;
    controls.maxDistance = 17.5;
    controls.maxPolarAngle = Math.PI / 2.15;
    controls.minPolarAngle = 0.28;
    controls.target.set(0, 0.4, 0);
    controls.update();

    // Allow smooth vertical page scrolling on touch screens without trapping the user's thumb
    if (isCoarsePointer) {
      renderer.domElement.style.touchAction = 'pan-y';
    }

    const handleControlStart = () => {
      transitionActiveRef.current = false;
    };
    controls.addEventListener('start', handleControlStart);

    // Warm/cool 3-point lighting rig
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x0b2922, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff6e5, 2.1);
    keyLight.position.set(9, 14, 7);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 35;
      keyLight.shadow.camera.left = -8;
      keyLight.shadow.camera.right = 8;
      keyLight.shadow.camera.top = 8;
      keyLight.shadow.camera.bottom = -8;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x34d399, 0.95);
    rimLight.position.set(-10, 6, -8);
    scene.add(rimLight);

    // Shared PBR Materials with intentional roughness/metalness contrast
    const matNavyArch = new THREE.MeshStandardMaterial({
      color: 0x102a4c,
      roughness: 0.42,
      metalness: 0.35,
    });
    const matNavyDark = new THREE.MeshStandardMaterial({
      color: 0x091b33,
      roughness: 0.65,
      metalness: 0.15,
    });
    const matWhiteConcrete = new THREE.MeshStandardMaterial({
      color: 0xeef4f2,
      roughness: 0.78,
      metalness: 0.04,
    });
    const matBrushedSteel = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.24,
      metalness: 0.88,
    });
    const matEmerald = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      roughness: 0.32,
      metalness: 0.2,
    });
    const matEmeraldGlow = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x059669,
      emissiveIntensity: 0.55,
      roughness: 0.25,
      metalness: 0.1,
    });
    const matSolar = new THREE.MeshStandardMaterial({
      color: 0x0f3b6c,
      roughness: 0.18,
      metalness: 0.75,
    });
    const matGlass = new THREE.MeshPhysicalMaterial({
      color: 0xd1fae5,
      roughness: 0.12,
      metalness: 0.05,
      transmission: isSoftwareGl ? 0 : 0.68,
      transparent: true,
      opacity: isSoftwareGl ? 0.38 : 0.92,
      ior: 1.48,
      thickness: 0.4,
      depthWrite: false,
    });
    const matFoliage = new THREE.MeshStandardMaterial({
      color: 0x059669,
      roughness: 0.82,
      metalness: 0.02,
    });
    const matWarmBale = new THREE.MeshStandardMaterial({
      color: 0xd6b485,
      roughness: 0.88,
      metalness: 0.0,
    });
    const matBlueBin = new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      roughness: 0.45,
      metalness: 0.15,
    });

    const disposables: Array<{ dispose: () => void }> = [
      matNavyArch,
      matNavyDark,
      matWhiteConcrete,
      matBrushedSteel,
      matEmerald,
      matEmeraldGlow,
      matSolar,
      matGlass,
      matFoliage,
      matWarmBale,
      matBlueBin,
    ];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposables.push(g);
      return g;
    };

    const setShadows = (obj: THREE.Object3D) => {
      if (isSoftwareGl) return;
      obj.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });
    };

    // Extended subtle architectural ground horizon plane + plinth
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    const floorMesh = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(24, 64)),
      new THREE.MeshStandardMaterial({ color: 0x061428, roughness: 0.9, metalness: 0.05 })
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -0.32;
    floorMesh.receiveShadow = !isSoftwareGl;
    disposables.push(floorMesh.material as THREE.Material);
    worldGroup.add(floorMesh);

    // Main circular eco-plinth (grounded stepped terrace)
    const plinthBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(5.1, 5.4, 0.28, 64)), matNavyDark);
    plinthBase.position.y = -0.18;
    worldGroup.add(plinthBase);

    const plinthDeck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.85, 4.95, 0.08, 64)), matNavyArch);
    plinthDeck.position.y = -0.02;
    worldGroup.add(plinthDeck);

    // Subtle concentric emerald rings on plinth deck (offset in Y to prevent z-fighting)
    const outerRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(4.55, 4.66, 64)), matEmeraldGlow);
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.03;
    worldGroup.add(outerRing);

    const trackRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(3.2, 0.055, 12, 96)), matBrushedSteel);
    trackRing.rotation.x = Math.PI / 2;
    trackRing.position.y = 0.09;
    worldGroup.add(trackRing);

    const innerFlowRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.55, 0.035, 10, 64)), matEmeraldGlow);
    innerFlowRing.rotation.x = Math.PI / 2;
    innerFlowRing.position.y = 0.12;
    worldGroup.add(innerFlowRing);

    // 1. CENTRAL CIRCULAR RECOVERY HUB (Composite 7-part Group)
    const centralHub = new THREE.Group();
    const hubPodium = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.15, 1.28, 0.26, 32)), matWhiteConcrete);
    hubPodium.position.y = 0.15;
    centralHub.add(hubPodium);

    const hubCore = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.52, 1.45, 24)), matNavyArch);
    hubCore.position.y = 0.95;
    centralHub.add(hubCore);

    const hubDome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.96, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.52)),
      matGlass
    );
    hubDome.position.y = 0.28;
    hubDome.renderOrder = 3;
    centralHub.add(hubDome);

    const hubRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.96, 0.05, 12, 48)), matEmerald);
    hubRing.rotation.x = Math.PI / 2;
    hubRing.position.y = 0.3;
    centralHub.add(hubRing);

    // Rotating Eco Recovery Rotor atop the central hub
    const rotorGroup = new THREE.Group();
    rotorGroup.position.y = 1.72;
    const rotorSpindle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 0.45, 16)), matBrushedSteel);
    rotorGroup.add(rotorSpindle);

    const bladeGeo = trackGeo(new THREE.BoxGeometry(0.95, 0.05, 0.16));
    for (let i = 0; i < 3; i++) {
      const bladePivot = new THREE.Group();
      bladePivot.rotation.y = (i * Math.PI * 2) / 3;
      const blade = new THREE.Mesh(bladeGeo, matEmeraldGlow);
      blade.position.set(0.52, 0.14, 0);
      blade.rotation.x = 0.22;
      bladePivot.add(blade);
      rotorGroup.add(bladePivot);
    }
    centralHub.add(rotorGroup);
    worldGroup.add(centralHub);

    // Helper: Miniature Architectural Tree Group (2-part trunk + faceted canopy)
    const createTree = (x: number, z: number, scale = 1) => {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.055, 0.24, 8)), matNavyDark);
      trunk.position.y = 0.12;
      const crown = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.22, 0)), matFoliage);
      crown.position.y = 0.36;
      tree.add(trunk, crown);
      tree.position.set(x, 0.02, z);
      tree.scale.setScalar(scale);
      return tree;
    };

    // 2. BWG SMART SEGREGATION STATION (Composite Group at +X)
    const bwgStation = new THREE.Group();
    bwgStation.position.set(3.2, 0.02, 0);
    const bwgPad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.12, 1.3)), matWhiteConcrete);
    bwgPad.position.y = 0.06;
    bwgStation.add(bwgPad);

    const bwgMainBlock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.82, 0.85)), matNavyArch);
    bwgMainBlock.position.set(0.18, 0.53, -0.08);
    bwgStation.add(bwgMainBlock);

    const bwgSolarRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.05, 0.05, 0.92)), matSolar);
    bwgSolarRoof.position.set(0.18, 0.99, -0.08);
    bwgSolarRoof.rotation.z = -0.12;
    bwgStation.add(bwgSolarRoof);

    // 3 Segregation Bay Bins (Organic Emerald, Dry Blue, Reject White-Steel)
    const binMats = [matEmerald, matBlueBin, matBrushedSteel];
    binMats.forEach((m, idx) => {
      const bin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.32, 0.24)), m);
      bin.position.set(-0.44, 0.28, -0.32 + idx * 0.32);
      bwgStation.add(bin);
    });
    bwgStation.add(createTree(0.65, 0.55, 0.85));
    worldGroup.add(bwgStation);

    // 3. MRF MATERIAL RECOVERY FACILITY (Composite Group at +Z)
    const mrfStation = new THREE.Group();
    mrfStation.position.set(0, 0.02, 3.2);
    const mrfPad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 0.12, 1.35)), matWhiteConcrete);
    mrfPad.position.y = 0.06;
    mrfStation.add(mrfPad);

    const mrfHall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.65, 0.88)), matWhiteConcrete);
    mrfHall.position.set(-0.2, 0.44, 0);
    mrfStation.add(mrfHall);

    // Sawtooth steel roof trusses
    for (let i = 0; i < 3; i++) {
      const ridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.18, 0.9)), matNavyArch);
      ridge.position.set(-0.52 + i * 0.32, 0.82, 0);
      ridge.rotation.z = 0.28;
      mrfStation.add(ridge);
    }

    // Conveyor chute & stacked recyclable bales
    const conveyor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.08, 0.2)), matBrushedSteel);
    conveyor.position.set(0.45, 0.34, 0);
    conveyor.rotation.z = -0.25;
    mrfStation.add(conveyor);

    for (let b = 0; b < 3; b++) {
      const bale = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.18, 0.22)), b === 1 ? matEmerald : matWarmBale);
      bale.position.set(0.62, 0.21 + (b === 2 ? 0.19 : 0), b === 2 ? -0.15 : -0.25 + b * 0.28);
      mrfStation.add(bale);
    }
    worldGroup.add(mrfStation);

    // 4. BIOGAS & CBG DIGESTER COMPLEX (Composite Group at -X)
    const cbgStation = new THREE.Group();
    cbgStation.position.set(-3.2, 0.02, 0);
    const cbgPad = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.95, 1.02, 0.12, 32)), matWhiteConcrete);
    cbgPad.position.y = 0.06;
    cbgStation.add(cbgPad);

    // Twin Anaerobic Digester Domes
    const domePositions: [number, number, number][] = [
      [-0.25, 0.42, -0.22],
      [0.32, 0.36, 0.26],
    ];
    domePositions.forEach(([dx, radius, dz], idx) => {
      const skirt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(radius, radius, 0.38, 24)), matNavyArch);
      skirt.position.set(dx, 0.31, dz);
      const dome = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(radius, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52)),
        idx === 0 ? matWhiteConcrete : matEmerald
      );
      dome.position.set(dx, 0.5, dz);
      cbgStation.add(skirt, dome);
    });

    // Gas upgrading scrubber cylinder
    const scrubber = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.14, 0.95, 16)), matBrushedSteel);
    scrubber.position.set(0.35, 0.58, -0.35);
    cbgStation.add(scrubber);
    cbgStation.add(createTree(-0.7, 0.5, 0.8));
    worldGroup.add(cbgStation);

    // 5. RDF & WASTE-TO-ENERGY FACILITY (Composite Group at -Z)
    const wteStation = new THREE.Group();
    wteStation.position.set(0, 0.02, -3.2);
    const wtePad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.65, 0.12, 1.3)), matWhiteConcrete);
    wtePad.position.y = 0.06;
    wteStation.add(wtePad);

    const wteChamber = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.12, 0.78, 0.78)), matNavyArch);
    wteChamber.position.set(-0.1, 0.51, 0);
    wteStation.add(wteChamber);

    const wteTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.16, 0.08, 0.82)), matEmeraldGlow);
    wteTrim.position.set(-0.1, 0.92, 0);
    wteStation.add(wteTrim);

    // Dual Clean Flue Recovery Stacks
    [-0.35, 0.18].forEach((sx) => {
      const stack = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 1.25, 16)), matBrushedSteel);
      stack.position.set(sx, 0.98, -0.18);
      const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.125, 0.025, 8, 20)), matEmerald);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(sx, 1.48, -0.18);
      wteStation.add(stack, collar);
    });

    const wteControlAnnex = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.45, 0.58)), matWhiteConcrete);
    wteControlAnnex.position.set(0.54, 0.34, 0.12);
    wteStation.add(wteControlAnnex);
    worldGroup.add(wteStation);

    // Radial conduit pipes connecting outer nodes to central hub
    [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].forEach((angle) => {
      const pipe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 2.05, 10)), matBrushedSteel);
      pipe.rotation.z = Math.PI / 2;
      pipe.rotation.y = angle;
      pipe.position.set(Math.cos(angle) * 2.1, 0.14, -Math.sin(angle) * 2.1);
      worldGroup.add(pipe);
    });

    // 6. INSTANCED ANIMATED RECYCLABLE FLOW PACKETS ORBITING THE CIRCULAR TRACK
    const PACKET_COUNT = 18;
    const packetGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.14, 0.24));
    const packetMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.3,
      metalness: 0.25,
    });
    disposables.push(packetMat);

    const packetMesh = new THREE.InstancedMesh(packetGeo, packetMat, PACKET_COUNT);
    packetMesh.frustumCulled = false;
    const palette = [
      new THREE.Color(0x10b981), // Organic
      new THREE.Color(0x38bdf8), // Dry Recyclable
      new THREE.Color(0xe2e8f0), // Processed Output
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

    // ResizeObserver for crisp responsiveness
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

    // Animation loop with software-WebGL fence pacing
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

      // Spin central recovery rotor smoothly
      rotorGroup.rotation.y = elapsedTotal * 0.85;
      innerFlowRing.rotation.z = elapsedTotal * 0.35;

      // Animate circular waste stream packets along radius 3.2 track
      for (let i = 0; i < PACKET_COUNT; i++) {
        const angle = (i / PACKET_COUNT) * Math.PI * 2 + elapsedTotal * 0.24;
        const radius = 3.2;
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        const bob = Math.sin(elapsedTotal * 2.2 + i) * 0.025;
        _dummy.position.set(x, 0.2 + bob, z);
        _dummy.rotation.set(0, -angle, 0);
        _dummy.scale.setScalar(1);
        _dummy.updateMatrix();
        packetMesh.setMatrixAt(i, _dummy.matrix);
      }
      packetMesh.instanceMatrix.needsUpdate = true;

      // Smooth damped camera transition when user clicks a stage button
      if (transitionActiveRef.current) {
        const activeCfg = ECO_STAGES.find((s) => s.key === stageRef.current) || ECO_STAGES[0];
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
      controls.removeEventListener('start', handleControlStart);
      controls.dispose();
      envTarget.dispose();
      disposables.forEach((item) => item.dispose());
      renderer.dispose();
    };
  }, []);

  const currentConfig = ECO_STAGES.find((s) => s.key === activeStage) || ECO_STAGES[0];

  return (
    <div className="flex flex-col h-full rounded-2xl overflow-hidden bg-[#07172E] border border-white/12 shadow-xl">
      {/* Unobstructed 3D Interactive Canvas Viewport */}
      <div className="relative flex-1 min-h-[260px] sm:min-h-[380px] lg:min-h-[440px] w-full">
        {webglFailed ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 sm:p-8 text-center text-white bg-gradient-to-br from-[#07172E] via-[#0F2747] to-[#064E3B]">
            <p className="font-display text-lg font-semibold mb-2">
              Interactive Circular SWM Architecture
            </p>
            <p className="text-sm text-slate-300 max-w-sm">
              Your browser does not currently have WebGL active. Explore the 4 circular stages below
              to review BWG Segregation, MRF Sorting, Biogas/CBG, and RDF/WtE workflows.
            </p>
          </div>
        ) : (
          <div
            ref={containerRef}
            className="w-full h-full cursor-grab active:cursor-grabbing"
            aria-label="Interactive 3D Solid Waste Management circular economy visualization"
          />
        )}

        {/* Minimal static top-left title label (solid dark surface, zero backdrop-filter over WebGL) */}
        <div className="pointer-events-none absolute top-3 left-3 sm:top-3.5 sm:left-3.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#061326]/90 border border-white/15 max-w-[calc(100%-108px)]">
          <p className="text-[11px] font-medium text-emerald-300 tracking-wide truncate">
            <span className="sm:hidden">3D SWM View · Drag to Orbit</span>
            <span className="hidden sm:inline">Interactive 3D SWM Ecosystem · Drag to Orbit</span>
          </p>
        </div>

        {/* Reset camera button (top-right, minimal) */}
        <button
          type="button"
          onClick={() => selectStage('overview')}
          aria-label="Reset 3D camera to full ecosystem view"
          className="absolute top-3 right-3 sm:top-3.5 sm:right-3.5 inline-flex items-center gap-1.5 px-2.5 min-h-[36px] sm:min-h-0 sm:py-1.5 rounded-lg bg-[#061326]/90 hover:bg-[#0F2747] border border-white/15 text-[11px] font-medium text-slate-200 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Reset</span>
        </button>
      </div>

      {/* Compact Control Dock BELOW the WebGL canvas (zero viewport occlusion) */}
      <div className="bg-[#0B1F3A] border-t border-white/10 p-3 sm:p-4 space-y-2.5">
        <div
          role="tablist"
          aria-label="Inspect 3D SWM facility stages"
          className="flex overflow-x-auto no-scrollbar sm:flex-wrap items-center gap-1.5 -mx-0.5 px-0.5"
        >
          {ECO_STAGES.map((stage) => {
            const isSelected = stage.key === activeStage;
            return (
              <button
                key={stage.key}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => selectStage(stage.key)}
                className={`px-3 min-h-[38px] sm:min-h-0 sm:py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  isSelected
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-white/[0.06] text-slate-300 hover:bg-white/[0.12] hover:text-white'
                }`}
              >
                {stage.label}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">{currentConfig.caption}</p>
      </div>
    </div>
  );
};
