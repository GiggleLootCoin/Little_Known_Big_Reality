import * as THREE from 'three';
import type {
  ArtifactDef,
  DiscoveryNodeDef,
  LibraryLecternDef,
  RealmLayer,
  TechStationDef,
} from './data';
import {
  createRealisticWaterShader,
  createStonePlazaMaterial,
  createTerrainBiomeMaterial,
  REALM_PBR_PALETTES,
} from './pbrMaterials';
import { buildRealmProps3D, WorldProp3D } from './world3d';

export interface InteractiveUserData {
  interactKind:
    | 'node'
    | 'character'
    | 'lectern'
    | 'artifact'
    | 'tech'
    | 'campfire'
    | 'timeMachine'
    | 'archway'
    | 'timeGuest';
  interactId: string;
  label: string;
  sub: string;
  worldX: number;
  worldZ: number;
}

interface RealmGeometryConfig {
  plazaRadius: number;
  canalInner: number;
  canalOuter: number;
  hasWater: boolean;
  hillAmp: number;
  hillFreq: number;
  bridgeHalfWidth: number;
}

const REALM_TERRAIN_CFG: Record<RealmLayer, RealmGeometryConfig> = {
  surface: { plazaRadius: 17.5, canalInner: 18.0, canalOuter: 23.2, hasWater: true, hillAmp: 2.8, hillFreq: 0.022, bridgeHalfWidth: 2.7 },
  hidden: { plazaRadius: 11.2, canalInner: 11.5, canalOuter: 13.8, hasWater: true, hillAmp: 1.4, hillFreq: 0.032, bridgeHalfWidth: 2.4 },
  beyondIce: { plazaRadius: 16.5, canalInner: 21.0, canalOuter: 26.8, hasWater: true, hillAmp: 3.6, hillFreq: 0.02, bridgeHalfWidth: 2.8 },
  atlantis: { plazaRadius: 15.0, canalInner: 15.5, canalOuter: 21.8, hasWater: true, hillAmp: 2.1, hillFreq: 0.024, bridgeHalfWidth: 2.6 },
  tartaria: { plazaRadius: 16.8, canalInner: 20.0, canalOuter: 24.4, hasWater: true, hillAmp: 2.5, hillFreq: 0.022, bridgeHalfWidth: 2.7 },
  lemuria: { plazaRadius: 15.2, canalInner: 16.8, canalOuter: 21.8, hasWater: true, hillAmp: 3.1, hillFreq: 0.025, bridgeHalfWidth: 2.5 },
  shaolin: { plazaRadius: 15.8, canalInner: 19.6, canalOuter: 23.2, hasWater: true, hillAmp: 4.2, hillFreq: 0.026, bridgeHalfWidth: 2.6 },
  antiquity: { plazaRadius: 15.8, canalInner: 18.6, canalOuter: 23.0, hasWater: true, hillAmp: 3.0, hillFreq: 0.021, bridgeHalfWidth: 2.7 },
};

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function isOnBridge(realm: RealmLayer, x: number, z: number): boolean {
  const cfg = REALM_TERRAIN_CFG[realm];
  if (!cfg.hasWater) return false;
  const r = Math.hypot(x, z);
  if (r < cfg.canalInner - 0.6 || r > cfg.canalOuter + 0.6) return false;
  return Math.abs(x) <= cfg.bridgeHalfWidth || Math.abs(z) <= cfg.bridgeHalfWidth;
}

/**
 * Exact continuous world ground elevation (m) for unbounded open-world exploration.
 * Flat across center limestone sanctuary plaza, smooth arched bridges over canals,
 * gently rolling terrain extending freely in every direction without artificial boundary walls.
 */
export function getTerrainHeight(realm: RealmLayer, x: number, z: number): number {
  const cfg = REALM_TERRAIN_CFG[realm];
  const r = Math.hypot(x, z);

  // Subtle curved stone bridge elevation over canal crossing
  if (cfg.hasWater && r >= cfg.canalInner - 0.8 && r <= cfg.canalOuter + 0.8) {
    if (Math.abs(x) <= cfg.bridgeHalfWidth + 0.25 || Math.abs(z) <= cfg.bridgeHalfWidth + 0.25) {
      const spanT = (r - (cfg.canalInner - 0.8)) / (cfg.canalOuter - cfg.canalInner + 1.6);
      return Math.sin(Math.max(0, Math.min(1, spanT)) * Math.PI) * 0.72 + 0.08;
    }
  }

  // Flat courtyard across inner plaza + subtle outer hills
  const outerFade = smoothstep(cfg.canalOuter + 2.0, cfg.canalOuter + 24.0, r);
  if (outerFade <= 0.001) return 0;

  const f = cfg.hillFreq;
  const rolling =
    Math.sin(x * f) * Math.cos(z * f * 0.92) * 0.65 +
    Math.sin((x + z) * f * 0.54 + 0.7) * 0.35 +
    Math.cos(r * f * 0.45) * 0.22;

  // Far mountain rise beyond r > 130m creates natural dramatic skyline depth without hard barriers
  const mountainFade = smoothstep(115, 290, r);
  const peak =
    (Math.abs(Math.sin(Math.atan2(z, x) * 5.0 + 0.8)) * 0.6 + 0.4) *
    (Math.sin(x * 0.018) * Math.cos(z * 0.018) * 0.5 + 0.75) *
    28.0 *
    mountainFade;

  return Math.max(-0.45, outerFade * (rolling * cfg.hillAmp + 0.45) + peak);
}

export function getGroundSurfaceMaterial(
  realm: RealmLayer,
  x: number,
  z: number
): 'stone' | 'grass' | 'wood' | 'ice' {
  if (realm === 'beyondIce' && Math.hypot(x, z) > 19) return 'ice';
  if (isOnBridge(realm, x, z)) return 'stone';
  const cfg = REALM_TERRAIN_CFG[realm];
  if (Math.hypot(x, z) <= cfg.plazaRadius + 0.8) return 'stone';
  return realm === 'antiquity' ? 'stone' : 'grass';
}

export function tagInteractiveObject(obj: THREE.Object3D, data: InteractiveUserData): void {
  obj.userData.interact = data;
  obj.traverse((child) => {
    child.userData.interact = data;
    child.layers.enable(1);
  });
}

export interface AnimatedWorldHandle {
  group: THREE.Group;
  waterMat: THREE.ShaderMaterial | null;
  update: (elapsed: number, dt: number) => void;
  dispose: () => void;
}

/**
 * Constructs a rich, shadowed, atmospheric Three.js open-world realm anchored by the sanctuary plaza,
 * bridged water canal, architectural props, instanced botanical forests, endless terrain, and interactive landmarks.
 */
export function buildRealmWorld3D(
  realm: RealmLayer,
  opts: {
    anisotropy: number;
    maxShadows: boolean;
    campfirePos: [number, number];
    timeMachinePos: [number, number];
    archwayPos: [number, number];
    nodes: Array<{ def: DiscoveryNodeDef; x: number; z: number }>;
    lecterns: Array<{ def: LibraryLecternDef; x: number; z: number }>;
    artifacts: Array<{ def: ArtifactDef; x: number; z: number }>;
    techStations: Array<{ def: TechStationDef; x: number; z: number }>;
  }
): AnimatedWorldHandle {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  const cfg = REALM_TERRAIN_CFG[realm];
  const pal = REALM_PBR_PALETTES[realm];

  // 1. UNBOUNDED OPEN-WORLD ROLLING TERRAIN (1200m x 1200m seamlessly blending into horizon fog)
  const terrainMat = track(createTerrainBiomeMaterial(realm, opts.anisotropy, 64));
  const terrainGeo = track(new THREE.PlaneGeometry(1200, 1200, 136, 136));
  terrainGeo.rotateX(-Math.PI / 2);
  const tPos = terrainGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    const vx = tPos.getX(i);
    const vz = tPos.getZ(i);
    const r = Math.hypot(vx, vz);
    let vy = getTerrainHeight(realm, vx, vz);
    // Depress seabed beneath water canal so translucent water shader has authentic depth
    if (cfg.hasWater && r >= cfg.canalInner - 0.5 && r <= cfg.canalOuter + 0.5 && !isOnBridge(realm, vx, vz)) {
      vy = -1.65;
    }
    tPos.setY(i, vy);
  }
  terrainGeo.computeVertexNormals();
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = opts.maxShadows;
  group.add(terrainMesh);

  // 2. PAVED INNER TRAVERTINE PLAZA & 4 CARDINAL WALKWAYS + ARCHED BRIDGES
  const plazaMat = track(createStonePlazaMaterial(realm, opts.anisotropy, 8, 8));
  const plazaGeo = track(new THREE.CircleGeometry(cfg.plazaRadius, 56));
  plazaGeo.rotateX(-Math.PI / 2);
  const plazaMesh = new THREE.Mesh(plazaGeo, plazaMat);
  plazaMesh.position.y = 0.025;
  plazaMesh.receiveShadow = opts.maxShadows;
  group.add(plazaMesh);

  // Gold / cyan sacred geometry inlaid plaza rings
  const trimColor = `rgb(${pal.goldInlay[0]},${pal.goldInlay[1]},${pal.goldInlay[2]})`;
  const inlayMat = track(
    new THREE.MeshStandardMaterial({
      color: trimColor,
      roughness: 0.24,
      metalness: 0.85,
      emissive: trimColor,
      emissiveIntensity: pal.isDark ? 0.35 : 0.08,
    })
  );
  for (const ringR of [4.2, cfg.plazaRadius * 0.62, cfg.plazaRadius - 0.35]) {
    const ringGeo = track(new THREE.RingGeometry(ringR - 0.14, ringR, 64));
    ringGeo.rotateX(-Math.PI / 2);
    const ring = new THREE.Mesh(ringGeo, inlayMat);
    ring.position.y = 0.036;
    group.add(ring);
  }

  // Carved stone curb around canal perimeter
  const stoneCurbMat = track(createStonePlazaMaterial(realm, opts.anisotropy, 4, 1));
  const curbGeo = track(new THREE.TorusGeometry(cfg.plazaRadius + 0.15, 0.24, 10, 64));
  curbGeo.rotateX(Math.PI / 2);
  const innerCurb = new THREE.Mesh(curbGeo, stoneCurbMat);
  innerCurb.position.y = 0.08;
  innerCurb.castShadow = opts.maxShadows;
  innerCurb.receiveShadow = opts.maxShadows;
  group.add(innerCurb);

  // 4 Cardinal Stone Roadways + Arched Bridges crossing canal
  const outerWalkMat = track(createStonePlazaMaterial(realm, opts.anisotropy, 2, 10));
  const bridgeStoneMat = track(createStonePlazaMaterial(realm, opts.anisotropy, 2, 3));
  for (let dir = 0; dir < 4; dir++) {
    const rotY = (dir * Math.PI) / 2;
    const grp = new THREE.Group();
    grp.rotation.y = rotY;

    // Arched bridge spanning canal
    const spanLen = cfg.canalOuter - cfg.canalInner + 1.8;
    const bridgeSegs = 10;
    const segLen = spanLen / bridgeSegs;
    for (let s = 0; s < bridgeSegs; s++) {
      const t0 = (s + 0.5) / bridgeSegs;
      const rz = cfg.canalInner - 0.9 + t0 * spanLen;
      const arcY = Math.sin(t0 * Math.PI) * 0.72 + 0.02;
      const deckGeo = track(new THREE.BoxGeometry(cfg.bridgeHalfWidth * 2, 0.28, segLen + 0.08));
      const deck = new THREE.Mesh(deckGeo, bridgeStoneMat);
      deck.position.set(0, arcY, rz);
      deck.castShadow = opts.maxShadows;
      deck.receiveShadow = opts.maxShadows;
      grp.add(deck);

      // Carved stone balustrades on bridge edges
      for (const side of [-1, 1]) {
        const railGeo = track(new THREE.BoxGeometry(0.28, 0.62, segLen + 0.06));
        const rail = new THREE.Mesh(railGeo, bridgeStoneMat);
        rail.position.set(side * (cfg.bridgeHalfWidth - 0.14), arcY + 0.36, rz);
        rail.castShadow = opts.maxShadows;
        grp.add(rail);
      }
    }

    // Scenic gravel/stone explorer road leading beyond canal into wild open terrain
    const outerRoadGeo = track(new THREE.BoxGeometry(cfg.bridgeHalfWidth * 1.85, 0.08, 42));
    const outerRoad = new THREE.Mesh(outerRoadGeo, outerWalkMat);
    outerRoad.position.set(0, 0.04, cfg.canalOuter + 21);
    outerRoad.receiveShadow = opts.maxShadows;
    grp.add(outerRoad);

    group.add(grp);
  }

  // 3. REALISTIC GLSL SHADER WATER CANAL + TRANQUIL OUTER LAKES
  let waterMat: THREE.ShaderMaterial | null = null;
  if (cfg.hasWater) {
    waterMat = track(createRealisticWaterShader(realm));
    const canalGeo = track(new THREE.RingGeometry(cfg.canalInner - 0.3, cfg.canalOuter + 0.3, 72, 3));
    canalGeo.rotateX(-Math.PI / 2);
    const canalMesh = new THREE.Mesh(canalGeo, waterMat);
    canalMesh.position.y = -0.18;
    group.add(canalMesh);
  }

  // 4. REALM ARCHITECTURE & LANDMARK PROPS (3–12 Part Composite Structures)
  const props: WorldProp3D[] = buildRealmProps3D(realm);
  const marbleMat = track(createStonePlazaMaterial(realm, opts.anisotropy, 2, 2));
  const copperMat = track(
    new THREE.MeshStandardMaterial({
      color: realm === 'atlantis' || realm === 'lemuria' ? '#58a8a2' : '#4a7a78',
      roughness: 0.34,
      metalness: 0.65,
    })
  );
  const darkWoodMat = track(new THREE.MeshStandardMaterial({ color: '#4d321d', roughness: 0.85 }));
  const vermilionMat = track(new THREE.MeshStandardMaterial({ color: '#9e2620', roughness: 0.62 }));
  const steelMat = track(new THREE.MeshStandardMaterial({ color: '#84909c', roughness: 0.38, metalness: 0.78 }));

  const barkMat = track(new THREE.MeshStandardMaterial({ color: '#4c3828', roughness: 0.92 }));
  const oakCanopyMat = track(new THREE.MeshStandardMaterial({ color: '#45763a', roughness: 0.82 }));
  const sakuraCanopyMat = track(new THREE.MeshStandardMaterial({ color: '#e8a2b8', roughness: 0.78 }));
  const pineCanopyMat = track(new THREE.MeshStandardMaterial({ color: '#2b5438', roughness: 0.86 }));
  const palmFrondMat = track(new THREE.MeshStandardMaterial({ color: '#588c3c', roughness: 0.78, side: THREE.DoubleSide }));
  const crystalMat = track(
    new THREE.MeshStandardMaterial({
      color: pal.sunHex,
      emissive: trimColor,
      emissiveIntensity: pal.isDark ? 0.95 : 0.45,
      roughness: 0.16,
      metalness: 0.25,
    })
  );

  for (const p of props) {
    const sc = p.scale ?? 1;
    const py = getTerrainHeight(realm, p.x, p.z);
    const pGroup = new THREE.Group();
    pGroup.position.set(p.x, py, p.z);
    pGroup.rotation.y = p.yaw ?? 0;

    if (p.kind === 'pillar' || p.kind === 'pagodaPillar') {
      const colMat = p.kind === 'pagodaPillar' ? vermilionMat : marbleMat;
      const base = new THREE.Mesh(track(new THREE.BoxGeometry(0.95 * sc, 0.42 * sc, 0.95 * sc)), marbleMat);
      base.position.y = 0.21 * sc;
      base.castShadow = opts.maxShadows;
      base.receiveShadow = opts.maxShadows;
      pGroup.add(base);

      const shaft = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.30 * sc, 0.36 * sc, 4.4 * sc, 16)),
        colMat
      );
      shaft.position.y = 2.6 * sc;
      shaft.castShadow = opts.maxShadows;
      pGroup.add(shaft);

      const cap = new THREE.Mesh(track(new THREE.BoxGeometry(1.0 * sc, 0.34 * sc, 1.0 * sc)), inlayMat);
      cap.position.y = 4.95 * sc;
      cap.castShadow = opts.maxShadows;
      pGroup.add(cap);
    } else if (p.kind === 'obelisk') {
      const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(1.6 * sc, 0.65 * sc, 1.6 * sc)), marbleMat);
      plinth.position.y = 0.32 * sc;
      plinth.castShadow = opts.maxShadows;
      pGroup.add(plinth);
      const body = new THREE.Mesh(track(new THREE.CylinderGeometry(0.35 * sc, 0.68 * sc, 6.4 * sc, 4)), marbleMat);
      body.rotation.y = Math.PI * 0.25;
      body.position.y = 3.8 * sc;
      body.castShadow = opts.maxShadows;
      pGroup.add(body);
      const cap = new THREE.Mesh(track(new THREE.ConeGeometry(0.49 * sc, 0.9 * sc, 4)), inlayMat);
      cap.rotation.y = Math.PI * 0.25;
      cap.position.y = 7.45 * sc;
      pGroup.add(cap);
    } else if (p.kind === 'domePavilion') {
      const step = new THREE.Mesh(track(new THREE.CylinderGeometry(3.5 * sc, 3.8 * sc, 0.45 * sc, 24)), marbleMat);
      step.position.y = 0.22 * sc;
      step.receiveShadow = opts.maxShadows;
      pGroup.add(step);
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const col = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18 * sc, 0.21 * sc, 3.6 * sc, 12)), marbleMat);
        col.position.set(Math.cos(ang) * 2.8 * sc, 2.2 * sc, Math.sin(ang) * 2.8 * sc);
        col.castShadow = opts.maxShadows;
        pGroup.add(col);
      }
      const dome = new THREE.Mesh(
        track(new THREE.SphereGeometry(3.0 * sc, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5)),
        copperMat
      );
      dome.position.y = 3.95 * sc;
      dome.castShadow = opts.maxShadows;
      pGroup.add(dome);
      const spire = new THREE.Mesh(track(new THREE.ConeGeometry(0.28 * sc, 1.3 * sc, 12)), inlayMat);
      spire.position.y = 7.4 * sc;
      pGroup.add(spire);
    } else if (p.kind === 'hangar') {
      const arch = new THREE.Mesh(
        track(new THREE.CylinderGeometry(4.2 * sc, 4.2 * sc, 8.6 * sc, 20, 1, false, 0, Math.PI)),
        steelMat
      );
      arch.rotation.z = Math.PI / 2;
      arch.rotation.y = Math.PI / 2;
      arch.position.y = 0.2 * sc;
      arch.castShadow = opts.maxShadows;
      pGroup.add(arch);
      const beacon = new THREE.Mesh(track(new THREE.SphereGeometry(0.26, 12, 12)), crystalMat);
      beacon.position.set(0, 4.5 * sc, 4.2 * sc);
      pGroup.add(beacon);
    } else if (p.kind === 'archGate') {
      for (const side of [-1, 1]) {
        const pillar = new THREE.Mesh(track(new THREE.BoxGeometry(0.85 * sc, 4.4 * sc, 0.9 * sc)), marbleMat);
        pillar.position.set(side * 2.0 * sc, 2.2 * sc, 0);
        pillar.castShadow = opts.maxShadows;
        pGroup.add(pillar);
      }
      const lintel = new THREE.Mesh(track(new THREE.BoxGeometry(5.2 * sc, 0.85 * sc, 1.05 * sc)), marbleMat);
      lintel.position.y = 4.65 * sc;
      lintel.castShadow = opts.maxShadows;
      pGroup.add(lintel);
    } else if (p.kind === 'crystalSpire') {
      const cr = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.85 * sc, 0)), crystalMat);
      cr.scale.set(0.75, 2.8, 0.75);
      cr.position.y = 1.9 * sc;
      pGroup.add(cr);
    } else if (p.kind === 'brazier') {
      const ped = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.45, 1.05, 10)), marbleMat);
      ped.position.y = 0.52;
      pGroup.add(ped);
      const bowl = new THREE.Mesh(track(new THREE.CylinderGeometry(0.55, 0.28, 0.35, 12)), inlayMat);
      bowl.position.y = 1.15;
      pGroup.add(bowl);
      const ember = new THREE.Mesh(track(new THREE.SphereGeometry(0.28, 10, 10)), crystalMat);
      ember.position.y = 1.38;
      pGroup.add(ember);
    } else if (p.kind === 'rockCluster') {
      for (let i = 0; i < 3; i++) {
        const rMesh = new THREE.Mesh(track(new THREE.DodecahedronGeometry((0.7 - i * 0.14) * sc, 1)), marbleMat);
        rMesh.position.set((i - 1) * 0.55 * sc, 0.35 * sc, (i % 2) * 0.45 * sc);
        rMesh.scale.set(1.2, 0.75, 1.0);
        rMesh.castShadow = opts.maxShadows;
        pGroup.add(rMesh);
      }
    } else if (p.kind.startsWith('tree')) {
      buildTreeInto(pGroup, p.kind, sc, track, barkMat, oakCanopyMat, sakuraCanopyMat, pineCanopyMat, palmFrondMat, opts.maxShadows);
    }

    group.add(pGroup);
  }

  // 5. INSTANCED OPEN-WORLD WILDERNESS TREES & BOULDERS (Radius 32m to 280m — Endless Lush Horizons)
  const treeCount = 180;
  const trunkInstGeo = track(new THREE.CylinderGeometry(0.18, 0.36, 3.6, 8));
  trunkInstGeo.translate(0, 1.8, 0);
  const foliageGeo =
    realm === 'beyondIce' || realm === 'shaolin'
      ? track(new THREE.ConeGeometry(2.1, 5.2, 8))
      : track(new THREE.DodecahedronGeometry(2.1, 1));
  foliageGeo.translate(0, 4.9, 0);

  const trunkInst = new THREE.InstancedMesh(trunkInstGeo, barkMat, treeCount);
  const foliageMat =
    realm === 'shaolin'
      ? sakuraCanopyMat
      : realm === 'beyondIce'
        ? pineCanopyMat
        : oakCanopyMat;
  const foliageInst = new THREE.InstancedMesh(foliageGeo, foliageMat, treeCount);
  trunkInst.castShadow = opts.maxShadows;
  foliageInst.castShadow = opts.maxShadows;

  const dummy = new THREE.Object3D();
  const tintColor = new THREE.Color();
  let placedTreeIdx = 0;
  for (let i = 0; i < 240 && placedTreeIdx < treeCount; i++) {
    const seedA = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
    const seedB = Math.sin(i * 78.233 + 1.9) * 28471.331;
    const uA = seedA - Math.floor(seedA);
    const uB = seedB - Math.floor(seedB);

    const ang = uA * Math.PI * 2;
    const dist = 32 + uB * 220;
    const tx = Math.cos(ang) * dist;
    const tz = Math.sin(ang) * dist;
    // Keep clear of cardinal explorer avenues
    if (Math.abs(tx) < 5.2 || Math.abs(tz) < 5.2) continue;

    const ty = getTerrainHeight(realm, tx, tz);
    const sc = 0.85 + ((i * 37) % 100) * 0.008;
    dummy.position.set(tx, ty - 0.1, tz);
    dummy.rotation.set(0, uA * 6.28, 0);
    dummy.scale.set(sc, sc * (0.9 + (i % 5) * 0.07), sc);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(placedTreeIdx, dummy.matrix);
    foliageInst.setMatrixAt(placedTreeIdx, dummy.matrix);

    const shade = 0.82 + ((i * 19) % 25) * 0.015;
    tintColor.setRGB(shade, Math.min(1.1, shade + 0.06), shade);
    foliageInst.setColorAt(placedTreeIdx, tintColor);
    placedTreeIdx++;
  }
  trunkInst.count = placedTreeIdx;
  foliageInst.count = placedTreeIdx;
  trunkInst.instanceMatrix.needsUpdate = true;
  foliageInst.instanceMatrix.needsUpdate = true;
  if (foliageInst.instanceColor) foliageInst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  foliageInst.computeBoundingSphere();
  group.add(trunkInst, foliageInst);

  // 6. INTERACTIVE 3D LANDMARKS & STATIONS (Raycaster Layer 1 Enabled!)
  const animatedParts: Array<(elapsed: number, dt: number) => void> = [];

  // 6a. Campfire + Warm Flickering PointLight + Stones & Logs
  {
    const [cx, cz] = opts.campfirePos;
    const cy = getTerrainHeight(realm, cx, cz);
    const fireGrp = new THREE.Group();
    fireGrp.position.set(cx, cy, cz);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const st = new THREE.Mesh(track(new THREE.DodecahedronGeometry(0.22, 0)), marbleMat);
      st.position.set(Math.cos(a) * 0.85, 0.1, Math.sin(a) * 0.85);
      fireGrp.add(st);
    }
    for (let i = 0; i < 3; i++) {
      const log = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.09, 1.15, 8)), darkWoodMat);
      log.position.set(0, 0.16, 0);
      log.rotation.set(0.25, (i * Math.PI) / 3, Math.PI / 2 - 0.15);
      fireGrp.add(log);
    }
    const flameMat = track(
      new THREE.MeshBasicMaterial({ color: '#ff9628', transparent: true, opacity: 0.92 })
    );
    const flameInnerMat = track(
      new THREE.MeshBasicMaterial({ color: '#ffe888', transparent: true, opacity: 0.96 })
    );
    const flameOuter = new THREE.Mesh(track(new THREE.ConeGeometry(0.36, 1.05, 8)), flameMat);
    flameOuter.position.y = 0.56;
    const flameInner = new THREE.Mesh(track(new THREE.ConeGeometry(0.2, 0.72, 8)), flameInnerMat);
    flameInner.position.y = 0.45;
    fireGrp.add(flameOuter, flameInner);

    const fireLight = new THREE.PointLight('#ff9a32', 4.5, 16, 1.8);
    fireLight.position.set(0, 1.1, 0);
    fireGrp.add(fireLight);

    const collider = new THREE.Mesh(
      track(new THREE.CylinderGeometry(1.1, 1.1, 1.5, 8)),
      track(new THREE.MeshBasicMaterial({ visible: false }))
    );
    collider.position.y = 0.75;
    fireGrp.add(collider);

    tagInteractiveObject(fireGrp, {
      interactKind: 'campfire',
      interactId: 'campfire',
      label: 'Council Campfire',
      sub: 'Sit beside the warm fire',
      worldX: cx,
      worldZ: cz,
    });
    group.add(fireGrp);

    animatedParts.push((elapsed) => {
      const f = 0.85 + 0.18 * Math.sin(elapsed * 9.5) + 0.1 * Math.cos(elapsed * 16.3);
      flameOuter.scale.set(1, f, 1);
      flameInner.scale.set(1, f * 1.1, 1);
      fireLight.intensity = 4.2 * f;
    });
  }

  // 6b. Chronos Time Gate (Spinning Bronze Gyroscopic Astrolabe + Cyan Portal Core)
  {
    const [tx, tz] = opts.timeMachinePos;
    const ty = getTerrainHeight(realm, tx, tz);
    const tmGrp = new THREE.Group();
    tmGrp.position.set(tx, ty, tz);

    const base = new THREE.Mesh(track(new THREE.CylinderGeometry(1.85, 2.25, 0.36, 24)), marbleMat);
    base.position.y = 0.18;
    base.castShadow = opts.maxShadows;
    tmGrp.add(base);

    const brassMat = track(new THREE.MeshStandardMaterial({ color: '#e5b856', roughness: 0.22, metalness: 0.9 }));
    const ringOuter = new THREE.Mesh(track(new THREE.TorusGeometry(1.72, 0.095, 14, 48)), brassMat);
    ringOuter.position.y = 2.15;
    ringOuter.castShadow = opts.maxShadows;
    const ringMid = new THREE.Mesh(track(new THREE.TorusGeometry(1.36, 0.075, 14, 40)), brassMat);
    ringMid.position.y = 2.15;

    const coreMat = track(
      new THREE.MeshBasicMaterial({ color: '#6ae8ff', transparent: true, opacity: 0.65, side: THREE.DoubleSide })
    );
    const portalDisc = new THREE.Mesh(track(new THREE.CircleGeometry(1.22, 32)), coreMat);
    portalDisc.position.y = 2.15;
    const tmLight = new THREE.PointLight('#6ce6ff', 3.4, 14, 1.8);
    tmLight.position.set(0, 2.2, 0);

    tmGrp.add(ringOuter, ringMid, portalDisc, tmLight);
    tagInteractiveObject(tmGrp, {
      interactKind: 'timeMachine',
      interactId: 'time-machine',
      label: 'Chronos Time Gate',
      sub: 'Summon any historical era',
      worldX: tx,
      worldZ: tz,
    });
    group.add(tmGrp);

    animatedParts.push((elapsed) => {
      ringOuter.rotation.y = elapsed * 0.55;
      ringMid.rotation.x = elapsed * 0.85;
      ringMid.rotation.z = elapsed * 0.35;
      coreMat.opacity = 0.52 + Math.sin(elapsed * 2.6) * 0.14;
    });
  }

  // 6c. Veil Portal Archway (Grand Carved Marble Arch + Shimmering Aether Veil Curtain)
  {
    const [ax, az] = opts.archwayPos;
    const ay = getTerrainHeight(realm, ax, az);
    const archGrp = new THREE.Group();
    archGrp.position.set(ax, ay, az);

    for (const side of [-1, 1]) {
      const col = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 5.2, 0.95)), marbleMat);
      col.position.set(side * 2.15, 2.6, 0);
      col.castShadow = opts.maxShadows;
      archGrp.add(col);
    }
    const crown = new THREE.Mesh(track(new THREE.TorusGeometry(2.15, 0.45, 12, 28, Math.PI)), marbleMat);
    crown.position.y = 5.1;
    crown.castShadow = opts.maxShadows;
    archGrp.add(crown);

    const veilMat = track(
      new THREE.MeshBasicMaterial({
        color: realm === 'surface' ? '#ffda88' : '#7ae8ff',
        transparent: true,
        opacity: 0.44,
        side: THREE.DoubleSide,
      })
    );
    const veil = new THREE.Mesh(track(new THREE.PlaneGeometry(3.5, 5.1)), veilMat);
    veil.position.y = 2.65;
    archGrp.add(veil);

    tagInteractiveObject(archGrp, {
      interactKind: 'archway',
      interactId: 'veil-archway',
      label: realm === 'surface' ? 'Enter Beneath the Veil' : 'Return to Surface Sanctuary',
      sub: 'Portal Gate',
      worldX: ax,
      worldZ: az,
    });
    group.add(archGrp);

    animatedParts.push((elapsed) => {
      veilMat.opacity = 0.36 + Math.sin(elapsed * 2.2) * 0.1;
    });
  }

  // 6d. Discovery Crystal Nodes
  for (const item of opts.nodes) {
    const { def, x, z } = item;
    const y = getTerrainHeight(realm, x, z);
    const nGrp = new THREE.Group();
    nGrp.position.set(x, y, z);

    const ped = new THREE.Mesh(track(new THREE.CylinderGeometry(0.45, 0.65, 0.65, 10)), marbleMat);
    ped.position.y = 0.32;
    ped.castShadow = opts.maxShadows;
    nGrp.add(ped);

    const gemMat = track(
      new THREE.MeshStandardMaterial({
        color: def.accentHex,
        emissive: def.accentHex,
        emissiveIntensity: 0.72,
        roughness: 0.15,
        metalness: 0.35,
      })
    );
    const crystal = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.48, 0)), gemMat);
    crystal.scale.set(0.72, 1.55, 0.72);
    crystal.position.y = 1.48;
    nGrp.add(crystal);

    const halo = new THREE.Mesh(track(new THREE.TorusGeometry(0.68, 0.032, 8, 28)), inlayMat);
    halo.position.y = 1.48;
    halo.rotation.x = Math.PI * 0.36;
    nGrp.add(halo);

    tagInteractiveObject(nGrp, {
      interactKind: 'node',
      interactId: def.id,
      label: def.title,
      sub: `${def.frequencyHz} Hz · ${def.theme}`,
      worldX: x,
      worldZ: z,
    });
    group.add(nGrp);

    animatedParts.push((elapsed) => {
      crystal.rotation.y = elapsed * 0.9 + x;
      crystal.position.y = 1.48 + Math.sin(elapsed * 2.1 + z) * 0.12;
      halo.rotation.z = elapsed * 0.7;
    });
  }

  // 6e. Library Lecterns (Oak Desk + Tilted Illuminated Book)
  const bookPaperMat = track(new THREE.MeshStandardMaterial({ color: '#f4e6c4', roughness: 0.85 }));
  for (const item of opts.lecterns) {
    const { def, x, z } = item;
    const y = getTerrainHeight(realm, x, z);
    const lGrp = new THREE.Group();
    lGrp.position.set(x, y, z);

    const stand = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.32, 1.05, 10)), darkWoodMat);
    stand.position.y = 0.52;
    stand.castShadow = opts.maxShadows;
    lGrp.add(stand);

    const desk = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 0.08, 0.65)), darkWoodMat);
    desk.position.y = 1.08;
    desk.rotation.x = 0.35;
    lGrp.add(desk);

    const book = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 0.07, 0.48)), bookPaperMat);
    book.position.set(0, 1.15, 0.02);
    book.rotation.x = 0.35;
    lGrp.add(book);

    tagInteractiveObject(lGrp, {
      interactKind: 'lectern',
      interactId: def.id,
      label: def.label,
      sub: def.libraryName,
      worldX: x,
      worldZ: z,
    });
    group.add(lGrp);
  }

  // 6f. Artifacts (Marble Pedestal + Gilded Relic / Mural Stele)
  for (const item of opts.artifacts) {
    const { def, x, z } = item;
    const y = getTerrainHeight(realm, x, z);
    const aGrp = new THREE.Group();
    aGrp.position.set(x, y, z);
    aGrp.rotation.y = def.rotationY;

    const ped = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 1.02, 0.76)), marbleMat);
    ped.position.y = 0.51;
    ped.castShadow = opts.maxShadows;
    aGrp.add(ped);

    const relicMat = track(
      new THREE.MeshStandardMaterial({
        color: def.accentHex,
        emissive: def.accentHex,
        emissiveIntensity: 0.25,
        roughness: 0.28,
        metalness: 0.78,
      })
    );
    const relic =
      def.kind === 'mural'
        ? new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 1.25, 0.14)), relicMat)
        : new THREE.Mesh(track(new THREE.TorusKnotGeometry(0.24, 0.07, 48, 8)), relicMat);
    relic.position.y = def.kind === 'mural' ? 1.55 : 1.38;
    relic.castShadow = opts.maxShadows;
    aGrp.add(relic);

    tagInteractiveObject(aGrp, {
      interactKind: 'artifact',
      interactId: def.id,
      label: def.title,
      sub: def.subtitle,
      worldX: x,
      worldZ: z,
    });
    group.add(aGrp);

    if (def.kind !== 'mural') {
      animatedParts.push((elapsed) => {
        relic.rotation.y = elapsed * 0.65;
      });
    }
  }

  // 6g. Tech Stations (Copper & Gold Cymatic Resonance Towers)
  for (const item of opts.techStations) {
    const { def, x, z } = item;
    const y = getTerrainHeight(realm, x, z);
    const tGrp = new THREE.Group();
    tGrp.position.set(x, y, z);

    const plinth = new THREE.Mesh(track(new THREE.CylinderGeometry(0.88, 1.05, 0.42, 16)), marbleMat);
    plinth.position.y = 0.21;
    plinth.castShadow = opts.maxShadows;
    tGrp.add(plinth);

    const coilMat = track(new THREE.MeshStandardMaterial({ color: '#c47b42', roughness: 0.28, metalness: 0.85 }));
    const column = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.26, 1.85, 16)), coilMat);
    column.position.y = 1.25;
    column.castShadow = opts.maxShadows;
    tGrp.add(column);

    const techGlowMat = track(
      new THREE.MeshStandardMaterial({
        color: def.accentHex,
        emissive: def.accentHex,
        emissiveIntensity: 0.8,
        roughness: 0.18,
      })
    );
    const ring1 = new THREE.Mesh(track(new THREE.TorusGeometry(0.68, 0.045, 10, 32)), inlayMat);
    ring1.position.y = 1.95;
    const orb = new THREE.Mesh(track(new THREE.SphereGeometry(0.26, 16, 14)), techGlowMat);
    orb.position.y = 2.42;
    tGrp.add(ring1, orb);

    tagInteractiveObject(tGrp, {
      interactKind: 'tech',
      interactId: def.id,
      label: def.name,
      sub: def.category,
      worldX: x,
      worldZ: z,
    });
    group.add(tGrp);

    animatedParts.push((elapsed) => {
      ring1.rotation.x = Math.PI * 0.35 + Math.sin(elapsed * 1.4 + x) * 0.25;
      ring1.rotation.y = elapsed * 1.1;
    });
  }

  // 7. SOARING 3D SKY BIRDS & FLOATING AIRSHIPS
  const skyLifeGroup = new THREE.Group();
  const birds: Array<{ grp: THREE.Group; lWing: THREE.Mesh; rWing: THREE.Mesh; ang: number; rad: number; h: number; spd: number }> = [];
  const birdMat = track(new THREE.MeshBasicMaterial({ color: '#1b222c', side: THREE.DoubleSide }));
  const wingGeo = track(new THREE.PlaneGeometry(0.65, 0.22));
  const birdTotal = realm === 'hidden' ? 0 : 12;
  for (let i = 0; i < birdTotal; i++) {
    const bGrp = new THREE.Group();
    const lWing = new THREE.Mesh(wingGeo, birdMat);
    lWing.position.x = -0.32;
    const rWing = new THREE.Mesh(wingGeo, birdMat);
    rWing.position.x = 0.32;
    bGrp.add(lWing, rWing);
    skyLifeGroup.add(bGrp);
    birds.push({
      grp: bGrp,
      lWing,
      rWing,
      ang: (i / Math.max(1, birdTotal)) * Math.PI * 2,
      rad: 26 + (i % 4) * 14,
      h: 22 + (i % 5) * 4.5,
      spd: 0.14 + (i % 3) * 0.04,
    });
  }

  const airships: Array<{ grp: THREE.Group; ang: number; rad: number; h: number; spd: number }> = [];
  if (realm === 'surface' || realm === 'tartaria' || realm === 'beyondIce') {
    const shipMat = track(new THREE.MeshStandardMaterial({ color: '#d8be8f', roughness: 0.65 }));
    const hullMat = track(new THREE.MeshStandardMaterial({ color: '#462c1c', roughness: 0.78 }));
    for (let i = 0; i < 2; i++) {
      const sGrp = new THREE.Group();
      const balloon = new THREE.Mesh(track(new THREE.SphereGeometry(3.2, 20, 14)), shipMat);
      balloon.scale.set(0.85, 0.85, 2.5);
      const gondola = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.9, 3.6)), hullMat);
      gondola.position.y = -3.3;
      sGrp.add(balloon, gondola);
      skyLifeGroup.add(sGrp);
      airships.push({
        grp: sGrp,
        ang: i * Math.PI + 0.6,
        rad: 72 + i * 28,
        h: 34 + i * 8,
        spd: 0.032 * (i === 0 ? 1 : -1),
      });
    }
  }
  group.add(skyLifeGroup);

  animatedParts.push((elapsed) => {
    for (const b of birds) {
      const a = b.ang + elapsed * b.spd;
      b.grp.position.set(Math.cos(a) * b.rad, b.h + Math.sin(elapsed * 0.8 + b.ang) * 1.2, Math.sin(a) * b.rad);
      b.grp.rotation.y = -a;
      const flap = Math.sin(elapsed * 7.5 + b.ang * 5) * 0.55;
      b.lWing.rotation.z = flap;
      b.rWing.rotation.z = -flap;
    }
    for (const s of airships) {
      const a = s.ang + elapsed * s.spd;
      s.grp.position.set(Math.cos(a) * s.rad, s.h + Math.sin(elapsed * 0.6 + s.ang) * 1.4, Math.sin(a) * s.rad);
      s.grp.rotation.y = s.spd > 0 ? -a : -a + Math.PI;
    }
  });

  // 8. VOLUMETRIC FLOATING AETHER MOTES (THREE.Points)
  const moteCount = 260;
  const motePositions = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    const a = ((i * 137.5) % 360) * (Math.PI / 180);
    const d = 3 + ((i * 29) % 58);
    motePositions[i * 3] = Math.cos(a) * d;
    motePositions[i * 3 + 1] = 0.6 + ((i * 17) % 100) * 0.09;
    motePositions[i * 3 + 2] = Math.sin(a) * d;
  }
  const moteGeo = track(new THREE.BufferGeometry());
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const moteMat = track(
    new THREE.PointsMaterial({
      color: trimColor,
      size: 0.22,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const motePoints = new THREE.Points(moteGeo, moteMat);
  group.add(motePoints);

  animatedParts.push((elapsed) => {
    motePoints.rotation.y = elapsed * 0.025;
  });

  return {
    group,
    waterMat,
    update(elapsed: number, dt: number) {
      if (waterMat) waterMat.uniforms.uTime.value = elapsed;
      for (const fn of animatedParts) fn(elapsed, dt);
    },
    dispose() {
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}

function buildTreeInto(
  parent: THREE.Group,
  kind: WorldProp3D['kind'],
  sc: number,
  track: <T extends { dispose: () => void }>(d: T) => T,
  barkMat: THREE.Material,
  oakMat: THREE.Material,
  sakuraMat: THREE.Material,
  pineMat: THREE.Material,
  palmMat: THREE.Material,
  castShadow: boolean
): void {
  if (kind === 'treePalm') {
    const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14 * sc, 0.28 * sc, 5.2 * sc, 8)), barkMat);
    trunk.position.y = 2.6 * sc;
    trunk.rotation.z = 0.08;
    trunk.castShadow = castShadow;
    parent.add(trunk);
    for (let f = 0; f < 6; f++) {
      const frond = new THREE.Mesh(track(new THREE.ConeGeometry(0.55 * sc, 2.3 * sc, 4)), palmMat);
      frond.position.set(0, 5.1 * sc, 0);
      frond.rotation.order = 'YXZ';
      frond.rotation.y = (f / 6) * Math.PI * 2;
      frond.rotation.x = 1.25;
      frond.translateY(1.1 * sc);
      frond.castShadow = castShadow;
      parent.add(frond);
    }
    return;
  }

  if (kind === 'treeCypress' || kind === 'treePine') {
    const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16 * sc, 0.26 * sc, 2.4 * sc, 8)), barkMat);
    trunk.position.y = 1.2 * sc;
    trunk.castShadow = castShadow;
    parent.add(trunk);
    const layers = kind === 'treeCypress' ? 2 : 3;
    for (let l = 0; l < layers; l++) {
      const cone = new THREE.Mesh(
        track(new THREE.ConeGeometry((1.55 - l * 0.35) * sc, (3.6 - l * 0.5) * sc, 10)),
        pineMat
      );
      cone.position.y = (2.6 + l * 1.45) * sc;
      cone.castShadow = castShadow;
      parent.add(cone);
    }
    return;
  }

  // Oak & Sakura multi-cluster broad canopies
  const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.22 * sc, 0.38 * sc, 2.8 * sc, 9)), barkMat);
  trunk.position.y = 1.4 * sc;
  trunk.castShadow = castShadow;
  parent.add(trunk);

  const leafMat = kind === 'treeSakura' ? sakuraMat : oakMat;
  const puffs: Array<[number, number, number, number]> = [
    [0, 3.6, 0, 1.75],
    [-0.95, 3.1, 0.45, 1.25],
    [0.95, 3.2, -0.35, 1.3],
    [0.15, 3.0, -0.85, 1.2],
  ];
  for (const [px, py, pz, pr] of puffs) {
    const crown = new THREE.Mesh(track(new THREE.DodecahedronGeometry(pr * sc, 1)), leafMat);
    crown.position.set(px * sc, py * sc, pz * sc);
    crown.castShadow = castShadow;
    parent.add(crown);
  }
}
