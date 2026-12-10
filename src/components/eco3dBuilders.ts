import * as THREE from 'three';
import { EcoStageKey, STATION_RING_RADIUS, SWM_8D_STAGES } from '../data/swm8dEcosystemData';

export interface EcoMaterialPalette {
  navyArch: THREE.MeshStandardMaterial;
  navyDark: THREE.MeshStandardMaterial;
  whiteConcrete: THREE.MeshStandardMaterial;
  brushedSteel: THREE.MeshStandardMaterial;
  emerald: THREE.MeshStandardMaterial;
  emeraldGlow: THREE.MeshStandardMaterial;
  solar: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial;
  foliage: THREE.MeshStandardMaterial;
  warmBale: THREE.MeshStandardMaterial;
  blueBin: THREE.MeshStandardMaterial;
  amberFuel: THREE.MeshStandardMaterial;
  hazardRed: THREE.MeshStandardMaterial;
  compostEarth: THREE.MeshStandardMaterial;
  purpleVerify: THREE.MeshStandardMaterial;
}

export interface BuiltEcoStations {
  clickProxies: THREE.Mesh[];
  stationCoords: Partial<Record<EcoStageKey, THREE.Vector3>>;
  dryerDrum: THREE.Mesh;
  beaconRingD8: THREE.Mesh;
}

function createStageBadgeTexture(
  code: string,
  accentHex: string,
  maxAnisotropy: number,
  trackDisposable: (d: { dispose: () => void }) => void
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#07172E';
    ctx.fillRect(0, 0, 256, 128);

    // Crisp outer border
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 240, 112);

    // Accent left strip
    ctx.fillStyle = accentHex;
    ctx.fillRect(8, 8, 26, 112);

    // Bold D1..D8 label
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 66px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(code, 142, 68);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.needsUpdate = true;
  trackDisposable(tex);
  return tex;
}

export function buildAll8EcoStations(
  worldGroup: THREE.Group,
  mats: EcoMaterialPalette,
  maxAnisotropy: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackDisposable: (d: { dispose: () => void }) => void
): BuiltEcoStations {
  const clickProxies: THREE.Mesh[] = [];
  const stationCoords: Partial<Record<EcoStageKey, THREE.Vector3>> = {};

  const createTree = (x: number, z: number, scale = 1) => {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.032, 0.045, 0.22, 8)),
      mats.navyDark
    );
    trunk.position.y = 0.11;
    const crown = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.18, 0)), mats.foliage);
    crown.position.y = 0.31;
    tree.add(trunk, crown);
    tree.position.set(x, 0.02, z);
    tree.scale.setScalar(scale);
    return tree;
  };

  const proxyGeo = trackGeo(new THREE.CylinderGeometry(1.05, 1.05, 1.45, 12));
  const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
  trackDisposable(proxyMat);

  const plaqueGeo = trackGeo(new THREE.PlaneGeometry(0.46, 0.23));
  const plaquePostGeo = trackGeo(new THREE.BoxGeometry(0.48, 0.25, 0.04));

  const placeStationOnRing = (
    key: EcoStageKey,
    code: string,
    accentHex: string,
    angleRad: number,
    stationGroup: THREE.Group
  ) => {
    const x = Math.cos(angleRad) * STATION_RING_RADIUS;
    const z = Math.sin(angleRad) * STATION_RING_RADIUS;
    stationGroup.position.set(x, 0.02, z);
    // Orient each station to face cleanly outward from the hub
    stationGroup.rotation.y = -angleRad + Math.PI / 2;

    // Front-mounted 3D procedural stage plaque (D1..D8) facing outward
    const badgeTex = createStageBadgeTexture(code, accentHex, maxAnisotropy, trackDisposable);
    const badgeMat = new THREE.MeshStandardMaterial({
      map: badgeTex,
      roughness: 0.35,
      metalness: 0.15,
    });
    trackDisposable(badgeMat);

    const plaqueHolder = new THREE.Group();
    plaqueHolder.position.set(0, 0.26, 0.78);
    plaqueHolder.rotation.x = -0.32;

    const plaqueBacking = new THREE.Mesh(plaquePostGeo, mats.brushedSteel);
    const plaqueFace = new THREE.Mesh(plaqueGeo, badgeMat);
    plaqueFace.position.z = 0.024;
    plaqueHolder.add(plaqueBacking, plaqueFace);
    stationGroup.add(plaqueHolder);

    // Invisible click/hover raycasting proxy on layer 1
    const proxy = new THREE.Mesh(proxyGeo, proxyMat);
    proxy.position.set(0, 0.72, 0);
    proxy.layers.enable(1);
    proxy.userData.stageKey = key;
    stationGroup.add(proxy);
    clickProxies.push(proxy);

    stationCoords[key] = new THREE.Vector3(x, 0.04, z);
    worldGroup.add(stationGroup);
  };

  // Shared base pad geometries
  const rectPadGeo = trackGeo(new THREE.BoxGeometry(1.36, 0.11, 1.12));
  const roundPadGeo = trackGeo(new THREE.CylinderGeometry(0.78, 0.84, 0.11, 28));

  // ------------------------------------------------------------------
  // D1: SOURCE GENERATION & 3-STREAM SEGREGATION (BWG SMART CAMPUS)
  // ------------------------------------------------------------------
  const d1Group = new THREE.Group();
  const d1Pad = new THREE.Mesh(rectPadGeo, mats.whiteConcrete);
  d1Pad.position.y = 0.055;
  d1Group.add(d1Pad);

  const d1Building = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.76, 0.62)), mats.navyArch);
  d1Building.position.set(0.16, 0.49, -0.1);
  d1Group.add(d1Building);

  const d1SolarRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 0.05, 0.68)), mats.solar);
  d1SolarRoof.position.set(0.16, 0.91, -0.1);
  d1SolarRoof.rotation.x = 0.12;
  d1Group.add(d1SolarRoof);

  // 3 color-coded segregation bays (Wet Emerald, Dry Blue, Hazardous Red)
  const d1Bins = [mats.emerald, mats.blueBin, mats.hazardRed];
  d1Bins.forEach((m, idx) => {
    const bin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 0.28, 0.2)), m);
    bin.position.set(-0.42, 0.25, -0.26 + idx * 0.26);
    d1Group.add(bin);
  });
  d1Group.add(createTree(0.56, 0.36, 0.8));

  // ------------------------------------------------------------------
  // D2: COMPARTMENTALIZED COLLECTION TRUCK & GPS WEIGHBRIDGE
  // ------------------------------------------------------------------
  const d2Group = new THREE.Group();
  const d2Pad = new THREE.Mesh(rectPadGeo, mats.whiteConcrete);
  d2Pad.position.y = 0.055;
  d2Group.add(d2Pad);

  // Steel weighbridge deck
  const weighDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.94, 0.06, 0.44)), mats.brushedSteel);
  weighDeck.position.set(-0.08, 0.14, 0.08);
  d2Group.add(weighDeck);

  // Overhead weighbridge gantry arch
  [-0.36, 0.24].forEach((gx) => {
    const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.72, 0.06)), mats.navyArch);
    post.position.set(gx, 0.47, -0.24);
    d2Group.add(post);
  });
  const gantryBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.09, 0.1)), mats.emeraldGlow);
  gantryBeam.position.set(-0.06, 0.84, -0.24);
  d2Group.add(gantryBeam);

  // Compartmentalized Eco-Collection Truck (cab + 2-stream body + 4 wheels)
  const truckCab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.28, 0.28)), mats.whiteConcrete);
  truckCab.position.set(0.26, 0.36, 0.08);
  const truckWetBay = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.3, 0.3)), mats.emerald);
  truckWetBay.position.set(-0.02, 0.37, 0.08);
  const truckDryBay = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.3, 0.3)), mats.blueBin);
  truckDryBay.position.set(-0.3, 0.37, 0.08);
  d2Group.add(truckCab, truckWetBay, truckDryBay);

  const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 14));
  [
    [0.24, -0.07],
    [0.24, 0.23],
    [-0.24, -0.07],
    [-0.24, 0.23],
  ].forEach(([wx, wz]) => {
    const wheel = new THREE.Mesh(wheelGeo, mats.navyDark);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(wx, 0.22, wz);
    d2Group.add(wheel);
  });

  // ------------------------------------------------------------------
  // D3: MATERIAL RECOVERY FACILITY (MRF) & OPTICAL SORTING
  // ------------------------------------------------------------------
  const d3Group = new THREE.Group();
  const d3Pad = new THREE.Mesh(rectPadGeo, mats.whiteConcrete);
  d3Pad.position.y = 0.055;
  d3Group.add(d3Pad);

  const mrfHall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 0.56, 0.68)), mats.whiteConcrete);
  mrfHall.position.set(-0.16, 0.39, -0.06);
  d3Group.add(mrfHall);

  for (let i = 0; i < 3; i++) {
    const sawtooth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.25, 0.15, 0.7)), mats.navyArch);
    sawtooth.position.set(-0.42 + i * 0.26, 0.72, -0.06);
    sawtooth.rotation.z = 0.28;
    d3Group.add(sawtooth);
  }

  const mrfConveyor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.07, 0.18)), mats.brushedSteel);
  mrfConveyor.position.set(0.36, 0.31, -0.02);
  mrfConveyor.rotation.z = -0.26;
  d3Group.add(mrfConveyor);

  for (let b = 0; b < 3; b++) {
    const bale = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.18, 0.15, 0.18)),
      b === 1 ? mats.blueBin : mats.warmBale
    );
    bale.position.set(0.48, 0.185 + (b === 2 ? 0.16 : 0), b === 2 ? -0.04 : -0.18 + b * 0.22);
    d3Group.add(bale);
  }

  // ------------------------------------------------------------------
  // D4: AEROBIC COMPOSTING & WINDROW RECOVERY SHED
  // ------------------------------------------------------------------
  const d4Group = new THREE.Group();
  const d4Pad = new THREE.Mesh(rectPadGeo, mats.whiteConcrete);
  d4Pad.position.y = 0.055;
  d4Group.add(d4Pad);

  // Open-sided steel frame posts + arched green canopy
  [
    [-0.5, -0.34],
    [0.5, -0.34],
    [-0.5, 0.26],
    [0.5, 0.26],
  ].forEach(([px, pz]) => {
    const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.62, 10)), mats.brushedSteel);
    col.position.set(px, 0.42, pz);
    d4Group.add(col);
  });

  const canopy = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.38, 0.38, 1.06, 20, 1, false, 0, Math.PI)),
    mats.glass
  );
  canopy.rotation.z = Math.PI / 2;
  canopy.rotation.y = Math.PI / 2;
  canopy.position.set(0, 0.72, -0.04);
  canopy.renderOrder = 2;
  d4Group.add(canopy);

  // Three sculpted organic windrows under canopy
  const windrowGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.13, 0.72, 12));
  [-0.22, -0.02, 0.18].forEach((wz) => {
    const row = new THREE.Mesh(windrowGeo, mats.compostEarth);
    row.rotation.z = Math.PI / 2;
    row.position.set(-0.08, 0.18, wz);
    d4Group.add(row);
  });

  // Bagged compost output stacks
  for (let i = 0; i < 2; i++) {
    const bag = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.14, 0.18)), mats.emerald);
    bag.position.set(0.42, 0.18 + i * 0.15, 0.06);
    d4Group.add(bag);
  }
  d4Group.add(createTree(-0.56, 0.36, 0.78));

  // ------------------------------------------------------------------
  // D5: BIOGAS & CBG (ANAEROBIC BIOMETHANATION DOMES)
  // ------------------------------------------------------------------
  const d5Group = new THREE.Group();
  const d5Pad = new THREE.Mesh(roundPadGeo, mats.whiteConcrete);
  d5Pad.position.y = 0.055;
  d5Group.add(d5Pad);

  const domeSpecs: [number, number, number][] = [
    [-0.22, 0.34, -0.12],
    [0.26, 0.28, 0.18],
  ];
  domeSpecs.forEach(([dx, r, dz], idx) => {
    const skirt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(r, r, 0.34, 24)), mats.navyArch);
    skirt.position.set(dx, 0.28, dz);
    const dome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(r, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52)),
      idx === 0 ? mats.whiteConcrete : mats.emerald
    );
    dome.position.set(dx, 0.45, dz);
    d5Group.add(skirt, dome);
  });

  // Gas upgrading scrubber + CBG storage cylinders
  const scrubber = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.095, 0.11, 0.82, 16)), mats.brushedSteel);
  scrubber.position.set(0.28, 0.52, -0.26);
  d5Group.add(scrubber);

  [-0.36, -0.24].forEach((cx) => {
    const cyl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.42, 12)), mats.emeraldGlow);
    cyl.position.set(cx, 0.32, 0.34);
    d5Group.add(cyl);
  });

  // ------------------------------------------------------------------
  // D6: RDF PREPARATION & HIGH-CALORIFIC RECOVERY PLANT
  // ------------------------------------------------------------------
  const d6Group = new THREE.Group();
  const d6Pad = new THREE.Mesh(rectPadGeo, mats.whiteConcrete);
  d6Pad.position.y = 0.055;
  d6Group.add(d6Pad);

  // Shredder hopper
  const hopperBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.36, 0.36)), mats.navyArch);
  hopperBase.position.set(-0.36, 0.29, -0.06);
  const hopperFunnel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.12, 0.24, 4)), mats.amberFuel);
  hopperFunnel.rotation.y = Math.PI / 4;
  hopperFunnel.position.set(-0.36, 0.58, -0.06);
  d6Group.add(hopperBase, hopperFunnel);

  // Rotating horizontal rotary dryer drum
  const dryerDrum = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.54, 18)), mats.brushedSteel);
  dryerDrum.rotation.z = Math.PI / 2;
  dryerDrum.position.set(0.12, 0.34, -0.06);
  d6Group.add(dryerDrum);

  const drumRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.165, 0.025, 8, 20)), mats.amberFuel);
  drumRing.rotation.y = Math.PI / 2;
  drumRing.position.set(0.12, 0.34, -0.06);
  d6Group.add(drumRing);

  // Compacted RDF fuel cubes
  for (let i = 0; i < 3; i++) {
    const rdfCube = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.14, 0.16)), mats.amberFuel);
    rdfCube.position.set(0.46, 0.18 + (i === 2 ? 0.15 : 0), i === 2 ? -0.04 : -0.16 + i * 0.2);
    d6Group.add(rdfCube);
  }

  // ------------------------------------------------------------------
  // D7: WASTE-TO-ENERGY (WtE) THERMAL POWER & CLEAN EMISSION STACKS
  // ------------------------------------------------------------------
  const d7Group = new THREE.Group();
  const d7Pad = new THREE.Mesh(rectPadGeo, mats.whiteConcrete);
  d7Pad.position.y = 0.055;
  d7Group.add(d7Pad);

  const boilerHall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.68, 0.62)), mats.navyArch);
  boilerHall.position.set(-0.12, 0.45, -0.04);
  const energyBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.07, 0.66)), mats.emeraldGlow);
  energyBand.position.set(-0.12, 0.81, -0.04);
  d7Group.add(boilerHall, energyBand);

  // Dual clean-flue emission stacks with scrubber collars
  [-0.3, 0.12].forEach((sx) => {
    const stack = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.11, 1.08, 16)), mats.brushedSteel);
    stack.position.set(sx, 0.88, -0.18);
    const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.098, 0.022, 8, 20)), mats.emerald);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(sx, 1.3, -0.18);
    d7Group.add(stack, collar);
  });

  const turbineAnnex = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.36, 0.46)), mats.whiteConcrete);
  turbineAnnex.position.set(0.44, 0.29, 0.08);
  d7Group.add(turbineAnnex);

  // ------------------------------------------------------------------
  // D8: SANITARY LANDFILL (SLF) & SWM ANNUAL RETURN CLOSURE
  // ------------------------------------------------------------------
  const d8Group = new THREE.Group();
  const d8Pad = new THREE.Mesh(rectPadGeo, mats.whiteConcrete);
  d8Pad.position.y = 0.055;
  d8Group.add(d8Pad);

  // Engineered HDPE-lined terraced SLF containment cell
  const slfOuterWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.22, 0.66)), mats.navyDark);
  slfOuterWall.position.set(-0.2, 0.22, -0.04);
  const slfLinerRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.78, 0.04, 0.68)), mats.emerald);
  slfLinerRim.position.set(-0.2, 0.34, -0.04);
  const slfInertCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.12, 0.52)), mats.foliage);
  slfInertCap.position.set(-0.2, 0.32, -0.04);
  d8Group.add(slfOuterWall, slfLinerRim, slfInertCap);

  // Leachate treatment cylinder
  const leachateTank = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.12, 0.34, 16)), mats.brushedSteel);
  leachateTank.position.set(0.38, 0.28, -0.24);
  d8Group.add(leachateTank);

  // Digital SWM Annual Return & Compliance Verification Beacon Tower
  const verifyTower = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.18, 0.72, 16)), mats.navyArch);
  verifyTower.position.set(0.38, 0.47, 0.16);
  const beaconRingD8 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.18, 0.03, 10, 24)), mats.purpleVerify);
  beaconRingD8.rotation.x = Math.PI / 2;
  beaconRingD8.position.set(0.38, 0.88, 0.16);
  d8Group.add(verifyTower, beaconRingD8);

  // Place all 8 stations around the octagonal ring
  const groupByKey: Record<string, THREE.Group> = {
    d1: d1Group,
    d2: d2Group,
    d3: d3Group,
    d4: d4Group,
    d5: d5Group,
    d6: d6Group,
    d7: d7Group,
    d8: d8Group,
  };

  for (const stage of SWM_8D_STAGES) {
    if (stage.stationAngleRad === undefined) continue;
    const grp = groupByKey[stage.key];
    if (!grp) continue;
    placeStationOnRing(stage.key, stage.code, stage.accentHex, stage.stationAngleRad, grp);
  }

  return {
    clickProxies,
    stationCoords,
    dryerDrum,
    beaconRingD8,
  };
}
