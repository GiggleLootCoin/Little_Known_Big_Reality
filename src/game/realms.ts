import * as THREE from 'three';
import {
  ARTIFACTS,
  ArtifactDef,
  LIBRARY_LECTERNS,
  LibraryLecternDef,
  RealmLayer,
  TECH_STATIONS,
  TechStationDef,
} from './data';
import {
  AnimatedPropUniforms,
  createCandleUnit,
  createDramaticMountainRing,
  createGlowingLotus,
  createScholarlyDeskEnsemble,
} from './props';
import { ProceduralTexturePack } from './textures';

export interface LibraryLecternVisual {
  def: LibraryLecternDef;
  group: THREE.Group;
  scrollMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  halo: THREE.Sprite;
  hitMesh: THREE.Mesh;
  baseY: number;
  phase: number;
  opened: boolean;
  pulseReact: number;
}

export interface ArtifactVisual {
  def: ArtifactDef;
  group: THREE.Group;
  focalMesh: THREE.Object3D;
  halo: THREE.Sprite;
  hitMesh: THREE.Mesh;
  baseY: number;
  phase: number;
  discovered: boolean;
  pulseReact: number;
}

export interface TechStationVisual {
  def: TechStationDef;
  group: THREE.Group;
  gimbalOuter: THREE.Mesh;
  gimbalInner: THREE.Mesh;
  coreOrb: THREE.Mesh;
  energyBeam: THREE.Mesh;
  holoUniforms: {
    uTime: { value: number };
    uFreq: { value: number };
    uPower: { value: number };
    uMastered: { value: number };
    uColor: { value: THREE.Color };
  };
  halo: THREE.Sprite;
  hitMesh: THREE.Mesh;
  activeHz: number;
  powerLevel: number;
  mastered: boolean;
  pulseReact: number;
}

export interface ExtraRealmsBundle {
  beyondIceGroup: THREE.Group;
  atlantisGroup: THREE.Group;
  tartariaGroup: THREE.Group;
  lemuriaGroup: THREE.Group;
  shaolinGroup: THREE.Group;
  antiquityGroup: THREE.Group;
  surfaceLibraryGroup: THREE.Group;
  lecterns: LibraryLecternVisual[];
  artifacts: ArtifactVisual[];
  techStations: TechStationVisual[];
  artifactsByRealm: Record<RealmLayer, THREE.Group>;
  techByRealm: Record<RealmLayer, THREE.Group>;
  waterUniforms: Array<{ uTime: { value: number } }>;
  swayUniforms: Array<{ uTime: { value: number } }>;
  propUniforms: AnimatedPropUniforms[];
  dustClouds: THREE.Points[];
  floatingOrbs: Array<{ obj: THREE.Object3D; baseY: number; amp: number; speed: number; phase: number }>;
  propellers: THREE.Object3D[];
  dispose: () => void;
}

function createSmoothColumnGeo(height: number, radius: number): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(radius * 1.5, 0),
    new THREE.Vector2(radius * 1.48, height * 0.05),
    new THREE.Vector2(radius * 1.15, height * 0.11),
    new THREE.Vector2(radius * 1.04, height * 0.2),
    new THREE.Vector2(radius * 1.02, height * 0.62),
    new THREE.Vector2(radius * 0.88, height * 0.86),
    new THREE.Vector2(radius * 1.24, height * 0.93),
    new THREE.Vector2(radius * 1.44, height * 0.97),
    new THREE.Vector2(radius * 1.44, height),
    new THREE.Vector2(0.001, height),
  ];
  const geo = new THREE.LatheGeometry(pts, 28);
  geo.computeVertexNormals();
  return geo;
}

function createFacetedSpireGeo(radius: number, height: number, sides = 6): THREE.BufferGeometry {
  const bodyH = height * 0.7;
  const rings = [
    { y: 0, r: radius * 0.9 },
    { y: height * 0.08, r: radius },
    { y: bodyH, r: radius * 0.86 },
    { y: height * 0.94, r: radius * 0.12 },
    { y: height, r: 0.002 },
  ];
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let ri = 0; ri < rings.length; ri++) {
    const ring = rings[ri];
    for (let s = 0; s <= sides; s++) {
      const a = (s / sides) * Math.PI * 2;
      positions.push(Math.cos(a) * ring.r, ring.y, Math.sin(a) * ring.r);
      uvs.push(s / sides, ring.y / height);
    }
  }
  const stride = sides + 1;
  for (let ri = 0; ri < rings.length - 1; ri++) {
    for (let s = 0; s < sides; s++) {
      const a = ri * stride + s;
      indices.push(a, a + stride, a + 1, a + 1, a + stride, a + stride + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Gracefully arched stone bridge replacing primitive box walkways
function createArchedBridge(
  width: number,
  spanLength: number,
  archRise: number,
  stoneMat: THREE.Material,
  brassMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const half = spanLength / 2;

  const shape = new THREE.Shape();
  shape.moveTo(-half, -0.35);
  shape.quadraticCurveTo(0, archRise + 0.12, half, -0.35);
  shape.lineTo(half, -0.08);
  shape.quadraticCurveTo(0, archRise + 0.42, -half, -0.08);
  shape.closePath();

  const deckGeo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: true,
    bevelSize: 0.08,
    bevelThickness: 0.08,
    bevelSegments: 3,
    curveSegments: 24,
  });
  deckGeo.translate(0, 0, -width / 2);
  deckGeo.rotateY(Math.PI / 2);
  const deck = new THREE.Mesh(deckGeo, stoneMat);
  deck.castShadow = true;
  deck.receiveShadow = true;
  g.add(deck);

  // Curved brass handrails & turned balusters along both edges
  [-width / 2 + 0.16, width / 2 - 0.16].forEach((sideX) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const z = -half + spanLength * t;
      const archY = Math.sin(t * Math.PI) * archRise + 0.18;
      pts.push(new THREE.Vector3(sideX, archY + 0.72, z));

      if (i % 2 === 0) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.74, 12), brassMat);
        post.position.set(sideX, archY + 0.36, z);
        g.add(post);
      }
    }
    const rail = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.045, 10, false),
      brassMat
    );
    g.add(rail);
  });

  return g;
}

function createRealmWaterMaterial(
  shallowHex: number,
  deepHex: number,
  skyHex: number,
  sunHex: number,
  opacity = 0.88
): { material: THREE.ShaderMaterial; uniforms: { uTime: { value: number } } } {
  const uniforms = {
    uTime: { value: 0 },
    uShallow: { value: new THREE.Color(shallowHex) },
    uDeep: { value: new THREE.Color(deepHex) },
    uSky: { value: new THREE.Color(skyHex) },
    uSunColor: { value: new THREE.Color(sunHex) },
    uSunDir: { value: new THREE.Vector3(0.55, 0.6, 0.42).normalize() },
    uOpacity: { value: opacity },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        float d = length(position.xz);
        wp.y += (sin(d * 2.1 - uTime * 1.1) * 0.016 + sin(wp.x * 0.9 + uTime * 0.65) * 0.012);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uShallow;
      uniform vec3 uDeep;
      uniform vec3 uSky;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uOpacity;
      varying vec3 vWorldPos;
      varying vec2 vUv;

      float wave(vec2 p) {
        return sin(p.x * 1.6 + uTime * 0.9) * 0.018
             + cos(p.y * 1.4 - uTime * 0.72) * 0.015
             + sin(length(p) * 2.8 - uTime * 1.25) * 0.02;
      }
      void main() {
        vec2 p = vWorldPos.xz;
        float h0 = wave(p);
        vec3 n = normalize(vec3((h0 - wave(p + vec2(0.08, 0.0))) * 2.0, 1.0, (h0 - wave(p + vec2(0.0, 0.08))) * 2.0));
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = clamp(pow(1.0 - max(dot(viewDir, n), 0.0), 3.0) * 0.9 + 0.14, 0.0, 1.0);
        float caust = pow(0.5 + 0.5 * sin(p.x * 2.2 + h0 * 14.0 + uTime * 0.45) * sin(p.y * 2.1 - h0 * 14.0 - uTime * 0.35), 3.0);
        vec3 waterCol = mix(uDeep, uShallow, clamp(0.3 + caust * 0.55, 0.0, 1.0));
        waterCol += uSunColor * caust * 0.12;
        vec3 halfDir = normalize(uSunDir + viewDir);
        float spec = pow(max(dot(n, halfDir), 0.0), 84.0);
        vec3 col = mix(waterCol, uSky, fresnel * 0.68) + uSunColor * spec * 1.1;
        gl_FragColor = vec4(col, uOpacity);
      }
    `,
  });
  return { material, uniforms };
}

function addWindSwayShader(
  mat: THREE.MeshStandardMaterial,
  swayUniforms: Array<{ uTime: { value: number } }>,
  amp = 0.08
) {
  mat.onBeforeCompile = (shader) => {
    const uTime = { value: 0 };
    shader.uniforms.uTime = uTime;
    swayUniforms.push({ uTime });
    shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      vec4 wInst = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        wInst = instanceMatrix * wInst;
      #endif
      float hFactor = max(0.0, uv.y);
      float sway = sin(uTime * 1.45 + wInst.x * 0.45 + wInst.z * 0.4) * ${amp.toFixed(3)} * hFactor;
      transformed.x += sway;
      transformed.z += sway * 0.55;
      `
    );
  };
}

// Organic Distant Flat-Earth Horizon Botanical Treeline (zero geometric cones)
function addFlatHorizonTreeline(
  group: THREE.Group,
  colorHex: number,
  radius = 155,
  count = 64,
  baseHeight = 14,
  textures?: ProceduralTexturePack
) {
  const leafTex = textures?.art.leafOliveMap;
  const baseC = new THREE.Color(colorHex);
  const valleyHex = baseC.clone().multiplyScalar(0.45).getHex();
  const ridgeBaseHex = baseC.clone().lerp(new THREE.Color(0x28323d), 0.55).getHex();
  const peakHex = baseC.clone().lerp(new THREE.Color(0x6e7b88), 0.65).getHex();

  const innerRange = createDramaticMountainRing({
    innerRadius: radius + 4,
    outerRadius: radius + 42,
    maxHeight: baseHeight * 2.2,
    baseColorHex: ridgeBaseHex,
    peakColorHex: peakHex,
    valleyMistHex: valleyHex,
    seed: Math.round((colorHex % 97) + 11),
  });
  group.add(innerRange);

  const outerRange = createDramaticMountainRing({
    innerRadius: radius + 34,
    outerRadius: radius + 82,
    maxHeight: baseHeight * 3.1,
    baseColorHex: valleyHex,
    peakColorHex: ridgeBaseHex,
    valleyMistHex: 0x0b1524,
    seed: Math.round((colorHex % 53) + 43),
  });
  group.add(outerRange);

  const dummy = new THREE.Object3D();

  const foliageGeo = new THREE.PlaneGeometry(baseHeight * 1.25, baseHeight);
  foliageGeo.translate(0, baseHeight * 0.46, 0);
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    map: leafTex ?? null,
    alphaTest: leafTex ? 0.35 : 0,
    side: THREE.DoubleSide,
    roughness: 0.9,
    metalness: 0,
  });
  const instA = new THREE.InstancedMesh(foliageGeo, mat, count);
  const instB = new THREE.InstancedMesh(foliageGeo.clone().rotateY(Math.PI * 0.45), mat, count);
  const palette = [
    new THREE.Color(colorHex),
    new THREE.Color(colorHex).offsetHSL(0.02, 0.04, 0.06),
    new THREE.Color(colorHex).offsetHSL(-0.02, -0.05, -0.05),
  ];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const r = radius + ((i * 19) % 24);
    const s = 0.78 + ((i * 13) % 7) * 0.14;
    dummy.position.set(Math.cos(a) * r, -0.25, Math.sin(a) * r);
    dummy.rotation.set(0, a * 1.7, 0);
    dummy.scale.set(s * 1.25, s, s * 1.25);
    dummy.updateMatrix();
    instA.setMatrixAt(i, dummy.matrix);
    instB.setMatrixAt(i, dummy.matrix);
    instA.setColorAt(i, palette[i % palette.length]);
    instB.setColorAt(i, palette[(i + 1) % palette.length]);
  }
  instA.instanceMatrix.needsUpdate = true;
  instB.instanceMatrix.needsUpdate = true;
  if (instA.instanceColor) instA.instanceColor.needsUpdate = true;
  if (instB.instanceColor) instB.instanceColor.needsUpdate = true;
  group.add(instA, instB);
}

// Crossed Botanical Grass & Wildflower Meadow Instancer
function addGrassMeadowPatch(
  group: THREE.Group,
  textures: ProceduralTexturePack,
  swayUniforms: Array<{ uTime: { value: number } }>,
  minR: number,
  maxR: number,
  count: number,
  tintHex = 0xffffff
) {
  const gMat = new THREE.MeshStandardMaterial({
    color: tintHex,
    map: textures.art.grassTuftMap,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.84,
  });
  addWindSwayShader(gMat, swayUniforms, 0.11);

  const p1 = new THREE.PlaneGeometry(1.15, 0.85);
  p1.translate(0, 0.4, 0);
  const inst1 = new THREE.InstancedMesh(p1, gMat, count);
  const inst2 = new THREE.InstancedMesh(p1.clone().rotateY(Math.PI * 0.48), gMat, count);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < count; i++) {
    const a = ((i * 2.39996) % (Math.PI * 2));
    const t = ((i * 17) % 97) / 97;
    const r = minR + t * (maxR - minR);
    const s = 0.72 + ((i * 11) % 6) * 0.12;
    dummy.position.set(Math.cos(a) * r, -0.15, Math.sin(a) * r);
    dummy.rotation.set(0, a + (i % 5) * 0.4, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    inst1.setMatrixAt(i, dummy.matrix);
    inst2.setMatrixAt(i, dummy.matrix);
  }
  inst1.instanceMatrix.needsUpdate = true;
  inst2.instanceMatrix.needsUpdate = true;
  inst1.receiveShadow = true;
  inst2.receiveShadow = true;
  group.add(inst1, inst2);
}

function createDust(
  count: number,
  radius: number,
  yMax: number,
  colors: number[],
  sprite: THREE.CanvasTexture
): THREE.Points {
  const positions = new Float32Array(count * 3);
  const colArr = new Float32Array(count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * radius;
    positions[i * 3] = Math.cos(a) * r;
    positions[i * 3 + 1] = 0.8 + Math.random() * yMax;
    positions[i * 3 + 2] = Math.sin(a) * r;
    c.setHex(colors[i % colors.length]);
    colArr[i * 3] = c.r;
    colArr[i * 3 + 1] = c.g;
    colArr[i * 3 + 2] = c.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
  return new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      size: 0.14,
      map: sprite,
      vertexColors: true,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
}

// Two-Story Oiled Walnut & Stone Library Hall with Bookcases, Mezzanine Balcony, Spiral Stair, Chandelier & Scholarly Desk
function buildMassiveLibraryPavilion(
  stoneMat: THREE.Material,
  brassMat: THREE.Material,
  accentHex: number,
  radius: number,
  height: number,
  textures: ProceduralTexturePack,
  propUniforms: AnimatedPropUniforms[],
  withChandelierLight = false
): THREE.Group {
  const g = new THREE.Group();
  const walnutMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.walnutWoodMap,
    normalMap: textures.walnutWoodNormal,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughnessMap: textures.walnutWoodRoughness,
    roughness: 0.48,
    metalness: 0.06,
  });

  const bookcaseBackMat = new THREE.MeshStandardMaterial({
    color: 0xf4eadc,
    map: textures.art.bookcaseAtlasMap,
    normalMap: textures.art.bookcaseAtlasNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: textures.art.bookcaseAtlasRoughness,
    roughness: 0.56,
    metalness: 0.12,
    side: THREE.DoubleSide,
  });

  const floor = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius + 0.8, 0.42, 40), stoneMat);
  floor.position.y = 0.16;
  floor.receiveShadow = true;
  g.add(floor);

  const walnutFloor = new THREE.Mesh(new THREE.CylinderGeometry(radius - 0.55, radius - 0.55, 0.06, 40), walnutMat);
  walnutFloor.position.y = 0.36;
  walnutFloor.receiveShadow = true;
  g.add(walnutFloor);

  const floorRim = new THREE.Mesh(new THREE.TorusGeometry(radius + 0.05, 0.08, 12, 64).rotateX(Math.PI / 2), brassMat);
  floorRim.position.y = 0.38;
  g.add(floorRim);

  const colGeo = createSmoothColumnGeo(height, 0.36);
  const startA = -Math.PI * 0.2;
  const endA = Math.PI * 1.2;
  const colCount = 7;
  const topPts: THREE.Vector3[] = [];
  for (let i = 0; i < colCount; i++) {
    const a = startA + (endA - startA) * (i / (colCount - 1));
    const x = Math.cos(a) * (radius - 0.85);
    const z = Math.sin(a) * (radius - 0.85);
    const col = new THREE.Mesh(colGeo, i % 2 === 0 ? stoneMat : walnutMat);
    col.position.set(x, 0.35, z);
    col.castShadow = true;
    col.receiveShadow = true;
    g.add(col);
    topPts.push(new THREE.Vector3(x, height + 0.38, z));
  }
  const entablature = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(topPts), 32, 0.46, 14, false),
    walnutMat
  );
  entablature.scale.y = 0.72;
  entablature.position.y += 0.22;
  g.add(entablature);

  // Curved Carved Bookcase Backing Panels (rich leather spines + walnut joinery across full height)
  const bayArcGeo = new THREE.CylinderGeometry(
    radius - 0.88,
    radius - 0.88,
    height - 0.4,
    36,
    1,
    true,
    -startA - (endA - startA) + Math.PI * 0.5,
    endA - startA
  );
  // Orient cylinder arc along the exact same angular span as columns
  const backWall = new THREE.Mesh(
    new THREE.CylinderGeometry(radius - 0.72, radius - 0.72, height - 0.35, 36, 1, true, startA, endA - startA),
    bookcaseBackMat
  );
  backWall.rotation.y = Math.PI * 0.5;
  backWall.position.y = height * 0.5 + 0.2;
  backWall.receiveShadow = true;
  g.add(backWall);
  bayArcGeo.dispose();

  // Mezzanine Balcony Gallery Ring + Balusters at mid-height
  const mezzY = height * 0.54;
  const mezzPts: THREE.Vector3[] = [];
  const mezzInnerPts: THREE.Vector3[] = [];
  const mezzSegs = 28;
  for (let i = 0; i <= mezzSegs; i++) {
    const a = startA + (endA - startA) * (i / mezzSegs);
    mezzPts.push(new THREE.Vector3(Math.cos(a) * (radius - 1.55), mezzY, Math.sin(a) * (radius - 1.55)));
    mezzInnerPts.push(new THREE.Vector3(Math.cos(a) * (radius - 2.15), mezzY + 0.76, Math.sin(a) * (radius - 2.15)));
  }
  const mezzDeck = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(mezzPts), 28, 0.75, 10, false),
    walnutMat
  );
  mezzDeck.scale.y = 0.22;
  mezzDeck.position.y = mezzY * (1 - 0.22);
  g.add(mezzDeck);

  const mezzRail = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(mezzInnerPts), 28, 0.065, 10, false),
    brassMat
  );
  g.add(mezzRail);

  const balCount = 26;
  const balInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.032, 0.044, 0.76, 8), walnutMat, balCount);
  const balDummy = new THREE.Object3D();
  for (let i = 0; i < balCount; i++) {
    const a = startA + (endA - startA) * ((i + 0.5) / balCount);
    balDummy.position.set(Math.cos(a) * (radius - 2.15), mezzY + 0.38, Math.sin(a) * (radius - 2.15));
    balDummy.rotation.set(0, a, 0);
    balDummy.updateMatrix();
    balInst.setMatrixAt(i, balDummy.matrix);
  }
  balInst.instanceMatrix.needsUpdate = true;
  g.add(balInst);

  // Sculptural Curved Spiral Staircase connecting Ground Floor to Mezzanine on East Bay
  const stairSteps = 14;
  const stepGeo = new THREE.BoxGeometry(0.92, 0.07, 0.32);
  for (let s = 0; s < stairSteps; s++) {
    const frac = s / (stairSteps - 1);
    const sa = endA - 0.58 + frac * 0.65;
    const sr = radius - 2.45;
    const step = new THREE.Mesh(stepGeo, walnutMat);
    step.position.set(Math.cos(sa) * sr, 0.55 + frac * (mezzY - 0.55), Math.sin(sa) * sr);
    step.rotation.y = -sa;
    step.castShadow = true;
    g.add(step);
  }

  // Ground-floor & Mezzanine 3D Gold-Tooled Book Rows (InstancedMesh)
  const tiers = 5;
  const booksPerBay = 38;
  const bookGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.68, 8);
  bookGeo.scale(0.8, 1, 1.35);
  const bookMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.48,
    metalness: 0.22,
  });
  const totalBooks = (colCount - 1) * tiers * booksPerBay;
  const inst = new THREE.InstancedMesh(bookGeo, bookMat, totalBooks);
  const dummy = new THREE.Object3D();
  const colObj = new THREE.Color();
  const palette = [0x782820, 0x224658, 0xc49546, 0x2f523e, 0x5c3728, accentHex, 0xd8cab2];

  let idx = 0;
  for (let bay = 0; bay < colCount - 1; bay++) {
    const a0 = startA + (endA - startA) * (bay / (colCount - 1));
    const a1 = startA + (endA - startA) * ((bay + 1) / (colCount - 1));
    for (let t = 0; t < tiers; t++) {
      const shelfY = t < 3 ? 1.05 + t * 1.02 : mezzY + 0.8 + (t - 3) * 1.02;
      const sCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a0) * (radius - 1.05), shelfY - 0.34, Math.sin(a0) * (radius - 1.05)),
        new THREE.Vector3(Math.cos((a0 + a1) * 0.5) * (radius - 1.08), shelfY - 0.34, Math.sin((a0 + a1) * 0.5) * (radius - 1.08)),
        new THREE.Vector3(Math.cos(a1) * (radius - 1.05), shelfY - 0.34, Math.sin(a1) * (radius - 1.05)),
      ]);
      const plank = new THREE.Mesh(new THREE.TubeGeometry(sCurve, 8, 0.2, 6, false), walnutMat);
      plank.scale.y = 0.22;
      plank.position.y = shelfY - 0.36 - (shelfY - 0.36) * 0.22;
      g.add(plank);

      for (let b = 0; b < booksPerBay; b++) {
        const f = 0.08 + (b / booksPerBay) * 0.84;
        const a = a0 + (a1 - a0) * f;
        const r = radius - 1.08;
        dummy.position.set(Math.cos(a) * r, shelfY + ((b % 3) - 1) * 0.035, Math.sin(a) * r);
        dummy.rotation.set(0, -a + Math.PI / 2, Math.sin(b * 3.7 + t) * 0.05);
        dummy.scale.set(0.85 + ((b * 13) % 5) * 0.07, 0.8 + ((b * 7 + t) % 4) * 0.12, 1.0);
        dummy.updateMatrix();
        inst.setMatrixAt(idx, dummy.matrix);
        colObj.setHex(palette[(b + t * 3 + bay) % palette.length]);
        inst.setColorAt(idx, colObj);
        idx++;
      }
    }
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.computeBoundingSphere();
  g.add(inst);

  const crownRing = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.88, 0.22, 14, 56).rotateX(Math.PI / 2), brassMat);
  crownRing.position.y = height + 0.65;
  g.add(crownRing);

  const domeRibMat = new THREE.MeshPhysicalMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.45,
    roughness: 0.18,
    metalness: 0.2,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const pts: THREE.Vector3[] = [];
    for (let s = 0; s <= 10; s++) {
      const phi = (s / 10) * Math.PI * 0.42;
      const r = Math.cos(phi) * radius * 0.88;
      pts.push(new THREE.Vector3(Math.cos(a) * r, height + 0.65 + Math.sin(phi) * (radius * 0.55), Math.sin(a) * r));
    }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, 0.11, 8, false), domeRibMat));
  }

  // Suspended Ornate Brass Chandelier with 6 Flickering Beeswax Candles
  const chandG = new THREE.Group();
  chandG.position.set(0, height * 0.78, 0);
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, height * 0.36, 8), brassMat);
  chain.position.y = height * 0.18;
  chandG.add(chain);
  const chandRing = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.04, 10, 36).rotateX(Math.PI / 2), brassMat);
  chandG.add(chandRing);
  for (let c = 0; c < 6; c++) {
    const ca = (c / 6) * Math.PI * 2;
    const candle = createCandleUnit({
      height: 0.22,
      brassMat,
      textures,
      uniformsOut: propUniforms,
      phase: c * 1.15,
      addPointLight: withChandelierLight && c === 0,
      lightIntensity: 14,
      lightDistance: 18,
      scale: 0.95,
    });
    candle.position.set(Math.cos(ca) * 1.15, 0.02, Math.sin(ca) * 1.15);
    chandG.add(candle);
  }
  g.add(chandG);

  // Scholarly Oiled-Walnut Study Table Ensemble centered inside Library Hall
  const desk = createScholarlyDeskEnsemble({
    textures,
    brassMat,
    uniformsOut: propUniforms,
    withLight: false,
  });
  desk.position.set(0, 0.38, 0.35);
  desk.rotation.y = Math.PI;
  g.add(desk);

  // Flanking Wax Candle Sconces on the Entrance Columns
  [startA, endA].forEach((ang, sIdx) => {
    const sconce = createCandleUnit({
      height: 0.26,
      brassMat,
      textures,
      uniformsOut: propUniforms,
      phase: sIdx * 2.3,
      scale: 1.35,
    });
    sconce.position.set(Math.cos(ang) * (radius - 1.55), 0.38, Math.sin(ang) * (radius - 1.55));
    g.add(sconce);
  });

  return g;
}


/** Alexandria: a Hellenistic Mouseion with a full peristyle, Ionic-inspired capitals,
 * carved entablature, pediment, scroll cabinets and a scholarly court. */
function buildAlexandriaMouseion(
  stoneMat: THREE.Material,
  brassMat: THREE.Material,
  textures: ProceduralTexturePack,
  propUniforms: AnimatedPropUniforms[]
): THREE.Group {
  const g = buildMassiveLibraryPavilion(stoneMat, brassMat, 0xd9b879, 8.25, 7.0, textures, propUniforms, true);
  const marble = new THREE.MeshPhysicalMaterial({ color: 0xe5d3ae, map: textures.travertineMap, normalMap: textures.travertineNormal, roughness: 0.78, metalness: 0.02 });
  const shadowStone = new THREE.MeshStandardMaterial({ color: 0x9d7950, roughness: 0.9 });
  const columnGeo = createSmoothColumnGeo(5.35, 0.29);
  const frontColumns = 7;
  for (let i = 0; i < frontColumns; i++) {
    const x = -6.3 + i * 2.1;
    const z = -7.45;
    const col = new THREE.Mesh(columnGeo, marble);
    col.position.set(x, 0.43, z);
    col.castShadow = true; col.receiveShadow = true; g.add(col);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.22, 24), shadowStone);
    base.position.set(x, 0.52, z); g.add(base);
    const capital = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.31, 0.28, 24), marble);
    capital.position.set(x, 5.9, z); g.add(capital);
    const abacus = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.14, 0.72), marble);
    abacus.position.set(x, 6.1, z); g.add(abacus);
    const voluteL = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.045, 8, 18), brassMat);
    voluteL.position.set(x - 0.22, 5.96, z - 0.22); g.add(voluteL);
    const voluteR = voluteL.clone(); voluteR.position.x = x + 0.22; g.add(voluteR);
  }
  const sideGeo = createSmoothColumnGeo(5.35, 0.26);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const col = new THREE.Mesh(sideGeo, marble);
      col.position.set(side * 7.35, 0.43, -5.2 + i * 3.45);
      col.castShadow = true; col.receiveShadow = true; g.add(col);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.2, 20), shadowStone);
      base.position.set(side * 7.35, 0.52, -5.2 + i * 3.45); g.add(base);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.28, 0.24, 20), marble);
      cap.position.set(side * 7.35, 5.88, -5.2 + i * 3.45); g.add(cap);
    }
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(15.7, 0.62, 0.92), marble);
  beam.position.set(0, 6.35, -7.42); beam.castShadow = true; g.add(beam);
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(15.9, 0.16, 1.02), brassMat);
  fascia.position.set(0, 6.05, -7.42); g.add(fascia);
  const pedimentShape = new THREE.Shape();
  pedimentShape.moveTo(-7.6, 0); pedimentShape.lineTo(7.6, 0); pedimentShape.lineTo(0, 2.65); pedimentShape.closePath();
  const pediment = new THREE.Mesh(new THREE.ExtrudeGeometry(pedimentShape, { depth: 0.5, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.08, bevelThickness: 0.08 }), marble);
  pediment.position.set(0, 6.65, -7.95); pediment.castShadow = true; g.add(pediment);
  const tympanum = new THREE.Mesh(new THREE.ShapeGeometry(pedimentShape), new THREE.MeshStandardMaterial({ color: 0x9d784c, roughness: 0.86, side: THREE.DoubleSide }));
  tympanum.position.set(0, 6.72, -7.39); g.add(tympanum);
  const crest = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 16), brassMat);
  crest.position.set(0, 8.3, -7.35); crest.scale.set(1.35, 0.55, 0.35); g.add(crest);
  // Scroll cabinets and individual rolled manuscripts make the scholarly function legible from the courtyard.
  for (const side of [-1, 1]) {
    const cabinet = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.55, 0.82), walnutLibraryMaterial(textures));
    cabinet.position.set(side * 6.15, 1.18, -9.1); cabinet.castShadow = true; g.add(cabinet);
    for (let n = 0; n < 5; n++) {
      const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.62, 12), new THREE.MeshStandardMaterial({ color: [0xe8d5ad, 0xc7a36e, 0x8f5538, 0xd5c6a4, 0x6d7c70][n], roughness: 0.8 }));
      scroll.rotation.z = Math.PI / 2; scroll.position.set(side * 6.15, 0.72 + n * 0.19, -9.1); g.add(scroll);
    }
  }
  return g;
}

function walnutLibraryMaterial(textures: ProceduralTexturePack): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color: 0xffffff, map: textures.walnutWoodMap, normalMap: textures.walnutWoodNormal, roughnessMap: textures.walnutWoodRoughness, roughness: 0.62 });
}

/** Vatican: a monumental Renaissance reading hall with a symmetrical facade,
 * arched portal, marble pilasters, glazed windows, coffered dome and lantern. */
function buildVaticanApostolicLibrary(
  stoneMat: THREE.Material,
  brassMat: THREE.Material,
  textures: ProceduralTexturePack,
  propUniforms: AnimatedPropUniforms[]
): THREE.Group {
  const g = buildMassiveLibraryPavilion(stoneMat, brassMat, 0xd5b36f, 8.25, 7.2, textures, propUniforms, false);
  const marble = new THREE.MeshPhysicalMaterial({ color: 0xe8e2d4, map: textures.limestoneMap, normalMap: textures.limestoneNormal, roughnessMap: textures.limestoneRoughness, roughness: 0.42, metalness: 0.035 });
  const warmStone = new THREE.MeshStandardMaterial({ color: 0xb8a58a, map: textures.travertineMap, normalMap: textures.travertineNormal, roughness: 0.82 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x7896a2, roughness: 0.12, metalness: 0.12, transmission: 0.22, transparent: true, opacity: 0.82 });
  const facade = new THREE.Mesh(new THREE.BoxGeometry(15.6, 6.15, 0.72), warmStone);
  facade.position.set(0, 3.45, -7.55); facade.castShadow = true; facade.receiveShadow = true; g.add(facade);
  const baseCourse = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.42, 1.05), marble);
  baseCourse.position.set(0, 0.65, -7.55); g.add(baseCourse);
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(16.1, 0.48, 1.02), marble);
  cornice.position.set(0, 6.55, -7.55); cornice.castShadow = true; g.add(cornice);
  const columnGeo = createSmoothColumnGeo(5.1, 0.3);
  for (let i = 0; i < 7; i++) {
    const x = -6.45 + i * 2.15;
    const col = new THREE.Mesh(columnGeo, marble);
    col.position.set(x, 0.85, -8.08); col.castShadow = true; col.receiveShadow = true; g.add(col);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.55, 0.3, 24), marble);
    base.position.set(x, 0.95, -8.08); g.add(base);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.31, 0.3, 24), marble);
    cap.position.set(x, 6.0, -8.08); g.add(cap);
    const abacus = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.13, 0.72), marble);
    abacus.position.set(x, 6.2, -8.08); g.add(abacus);
  }
  // Central portal: deep walnut double doors, brass hardware and a carved semicircular archivolt.
  const door = new THREE.Mesh(new THREE.BoxGeometry(2.35, 3.45, 0.18), walnutLibraryMaterial(textures));
  door.position.set(0, 2.35, -8.02); door.castShadow = true; g.add(door);
  const doorSeam = new THREE.Mesh(new THREE.BoxGeometry(0.035, 3.25, 0.04), brassMat);
  doorSeam.position.set(0, 2.35, -7.9); g.add(doorSeam);
  for (const x of [-0.82, 0.82]) {
    const handle = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 12), brassMat);
    handle.position.set(x, 2.45, -7.82); g.add(handle);
  }
  const arch = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.2, 16, 48, Math.PI), marble);
  arch.position.set(0, 4.08, -8.0); arch.castShadow = true; g.add(arch);
  for (const x of [-4.6, -2.4, 2.4, 4.6]) {
    const window = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.7, 0.12), glass);
    window.position.set(x, 4.25, -7.99); g.add(window);
    const surround = new THREE.Mesh(new THREE.BoxGeometry(1.16, 1.92, 0.16), brassMat);
    surround.position.set(x, 4.25, -8.08); g.add(surround);
    const inset = new THREE.Mesh(new THREE.BoxGeometry(0.78, 1.52, 0.06), glass);
    inset.position.set(x, 4.25, -7.87); g.add(inset);
  }
  const domeMat = new THREE.MeshPhysicalMaterial({ color: 0xc9b58e, map: textures.travertineMap, normalMap: textures.travertineNormal, roughness: 0.36, metalness: 0.12 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(3.35, 48, 28, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
  dome.position.set(0, 7.25, 0); dome.castShadow = true; dome.receiveShadow = true; g.add(dome);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(3.28, 3.45, 1.15, 48), marble);
  drum.position.set(0, 6.95, 0); drum.castShadow = true; g.add(drum);
  const domeRib = new THREE.MeshStandardMaterial({ color: 0x9a773f, metalness: 0.72, roughness: 0.28 });
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2;
    const pts: THREE.Vector3[] = [];
    for (let j = 0; j <= 12; j++) {
      const phi = j / 12 * Math.PI / 2;
      const radius = 3.36 * Math.cos(phi);
      pts.push(new THREE.Vector3(Math.cos(a) * radius, 7.25 + Math.sin(phi) * 3.36, Math.sin(a) * radius));
    }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.055, 8, false), domeRib));
  }
  const lanternBase = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.86, 0.48, 24), marble);
  lanternBase.position.set(0, 10.62, 0); g.add(lanternBase);
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.46, 0.9, 16), glass);
  lantern.position.set(0, 11.28, 0); g.add(lantern);
  const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.72, 16), brassMat);
  lanternCap.position.set(0, 12.08, 0); g.add(lanternCap);
  return g;
}

// Ornate curved brass-trimmed Lectern (zero boxy slabs!)
function createLibraryLectern(
  def: LibraryLecternDef,
  stoneMat: THREE.Material,
  brassMat: THREE.Material,
  textures: ProceduralTexturePack,
  phase: number
): LibraryLecternVisual {
  const group = new THREE.Group();
  group.position.set(def.position[0], def.position[1], def.position[2]);

  const accent = new THREE.Color(def.accentHex);

  const ped = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.001, 0),
        new THREE.Vector2(0.56, 0),
        new THREE.Vector2(0.46, 0.18),
        new THREE.Vector2(0.24, 0.45),
        new THREE.Vector2(0.26, 0.96),
        new THREE.Vector2(0.48, 1.12),
        new THREE.Vector2(0.001, 1.12),
      ],
      28
    ),
    stoneMat
  );
  ped.castShadow = true;
  ped.receiveShadow = true;
  group.add(ped);

  // Curved cradle bevel desk
  const cradleShape = new THREE.Shape();
  cradleShape.moveTo(-0.46, -0.26);
  cradleShape.quadraticCurveTo(0, -0.34, 0.46, -0.26);
  cradleShape.lineTo(0.46, 0.26);
  cradleShape.quadraticCurveTo(0, 0.34, -0.46, 0.26);
  cradleShape.closePath();
  const desk = new THREE.Mesh(
    new THREE.ExtrudeGeometry(cradleShape, { depth: 0.06, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.02 }),
    brassMat
  );
  desk.position.set(0, 1.16, 0);
  desk.rotation.x = -Math.PI / 2 + 0.38;
  group.add(desk);

  const baseY = 1.66;
  // Scroll parchment framed by turned sandalwood rollers top & bottom
  const scrollMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 0.86),
    new THREE.MeshStandardMaterial({
      map: textures.akashicTabletMap,
      emissive: accent,
      emissiveMap: textures.akashicTabletMap,
      emissiveIntensity: 1.25,
      roughness: 0.18,
      metalness: 0.18,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.95,
    })
  );
  scrollMesh.position.y = baseY;
  group.add(scrollMesh);

  [-0.44, 0.44].forEach((ry) => {
    const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.82, 14).rotateZ(Math.PI / 2), brassMat);
    roller.position.y = ry;
    scrollMesh.add(roller);
  });

  const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.022, 12, 48), brassMat);
  ringMesh.position.y = baseY;
  group.add(ringMesh);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.glowSprite,
      color: accent,
      transparent: true,
      opacity: 0.54,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  halo.position.y = baseY;
  halo.scale.set(2.3, 2.3, 1);
  group.add(halo);

  const hitMesh = new THREE.Mesh(new THREE.SphereGeometry(1.25, 10, 10), new THREE.MeshBasicMaterial({ visible: false }));
  hitMesh.position.y = 1.45;
  hitMesh.userData = { lecternId: def.id };
  hitMesh.layers.set(1);
  group.add(hitMesh);

  return {
    def,
    group,
    scrollMesh,
    ringMesh,
    halo,
    hitMesh,
    baseY,
    phase,
    opened: false,
    pulseReact: 0,
  };
}

// Traditional upturned-eave Double-Tier Shaolin Pagoda Pavilion (zero boxy parts)
function buildShaolinPagoda(
  stoneMat: THREE.Material,
  lacquerMat: THREE.Material,
  tileMat: THREE.Material,
  brassMat: THREE.Material,
  textures: ProceduralTexturePack
): THREE.Group {
  const g = new THREE.Group();

  // Two-stepped octagonal stone terrace dais
  const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(9.6, 10.2, 0.45, 8), stoneMat);
  tier1.position.y = 0.22;
  tier1.receiveShadow = true;
  g.add(tier1);

  const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(7.8, 8.2, 0.42, 8), stoneMat);
  tier2.position.y = 0.65;
  tier2.receiveShadow = true;
  g.add(tier2);

  // Eight vermilion lacquered columns circling pagoda hall
  const colGeo = new THREE.CylinderGeometry(0.28, 0.32, 4.8, 18);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const col = new THREE.Mesh(colGeo, lacquerMat);
    col.position.set(Math.cos(a) * 6.4, 3.25, Math.sin(a) * 6.4);
    col.castShadow = true;
    g.add(col);
  }

  // Sculpted Curved Upturned-Eave Roof Lathe Builder
  const makeCurvedRoof = (rBottom: number, rTop: number, height: number) => {
    const pts = [
      new THREE.Vector2(rBottom * 1.04, 0.26), // upturned outer eave lip
      new THREE.Vector2(rBottom, 0.04),
      new THREE.Vector2(rBottom * 0.72, height * 0.25),
      new THREE.Vector2(rBottom * 0.45, height * 0.58),
      new THREE.Vector2(rTop, height),
      new THREE.Vector2(0.001, height),
    ];
    const geo = new THREE.LatheGeometry(pts, 48);
    geo.rotateY(Math.PI / 8);
    geo.computeVertexNormals();
    return geo;
  };

  // Lower Pagoda Sweeping Roof
  const roof1 = new THREE.Mesh(makeCurvedRoof(8.6, 4.6, 2.4), tileMat);
  roof1.position.y = 5.5;
  roof1.castShadow = true;
  g.add(roof1);

  // Upper Story Gallery
  const upperDrum = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.6, 2.6, 48), lacquerMat);
  upperDrum.position.y = 8.4;
  upperDrum.rotation.y = Math.PI / 8;
  g.add(upperDrum);

  // Upper Pagoda Roof + Golden Finial Spire
  const roof2 = new THREE.Mesh(makeCurvedRoof(6.2, 0.35, 2.8), tileMat);
  roof2.position.y = 9.6;
  roof2.castShadow = true;
  g.add(roof2);

  const finial = new THREE.Mesh(createFacetedSpireGeo(0.32, 2.4, 12), brassMat);
  finial.position.y = 12.2;
  g.add(finial);

  // Warm Hanging Paper Lanterns beneath lower eaves
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const lx = Math.cos(a) * 7.2;
    const lz = Math.sin(a) * 7.2;
    const lantern = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 16, 14),
      new THREE.MeshBasicMaterial({ color: 0xffd07a })
    );
    lantern.scale.set(0.85, 1.3, 0.85);
    lantern.position.set(lx, 4.85, lz);
    g.add(lantern);

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textures.glowSprite,
        color: 0xffb85c,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    glow.position.set(lx, 4.85, lz);
    glow.scale.set(1.8, 1.8, 1);
    g.add(glow);
  }

  return g;
}

// Monumental Sumer & Khem Stepped Ziggurat Sanctuary + Carved Lapis Cap
function buildZigguratPavilion(
  sandstoneMat: THREE.Material,
  lapisMat: THREE.Material,
  brassMat: THREE.Material,
  reliefNormal: THREE.CanvasTexture
): THREE.Group {
  const g = new THREE.Group();
  const sunBakedBrick = new THREE.MeshStandardMaterial({
    color: 0xb87545,
    roughness: 0.94,
    normalMap: reliefNormal,
    normalScale: new THREE.Vector2(0.32, 0.32),
  });
  const paleWeatheredBrick = new THREE.MeshStandardMaterial({
    color: 0xd4b58a,
    roughness: 0.91,
    normalMap: reliefNormal,
    normalScale: new THREE.Vector2(0.24, 0.24),
  });
  const darkBitumen = new THREE.MeshStandardMaterial({ color: 0x29221b, roughness: 0.98 });
  const shrineMat = new THREE.MeshStandardMaterial({
    color: 0xd6b77e,
    roughness: 0.78,
    metalness: 0.04,
    normalMap: reliefNormal,
    normalScale: new THREE.Vector2(0.22, 0.22),
  });

  // Monumental rectangular stepped mass: broad lower terrace, progressively
  // smaller upper stages, with real masonry proportions rather than a pointed pyramid.
  const tiers = [
    { w: 25.2, d: 21.0, h: 2.15, y: 0.0, mat: sunBakedBrick },
    { w: 20.0, d: 16.4, h: 2.05, y: 2.15, mat: paleWeatheredBrick },
    { w: 14.8, d: 12.0, h: 2.0, y: 4.2, mat: sunBakedBrick },
    { w: 9.4, d: 7.6, h: 1.9, y: 6.2, mat: paleWeatheredBrick },
  ];
  tiers.forEach((t, index) => {
    const mass = new THREE.Mesh(new THREE.BoxGeometry(t.w, t.h, t.d), t.mat);
    mass.position.set(0, t.y + t.h / 2, 0);
    mass.castShadow = true;
    mass.receiveShadow = true;
    g.add(mass);

    // Recessed dark courses and projecting fired-brick string courses give the
    // immense walls visible scale and believable construction depth.
    const courseY = t.y + t.h * 0.28;
    const band = new THREE.Mesh(new THREE.BoxGeometry(t.w + 0.12, 0.075, t.d + 0.12), darkBitumen);
    band.position.y = courseY;
    g.add(band);
    const coping = new THREE.Mesh(new THREE.BoxGeometry(t.w + 0.22, 0.13, t.d + 0.22), index % 2 ? paleWeatheredBrick : sunBakedBrick);
    coping.position.y = t.y + t.h - 0.04;
    coping.castShadow = true;
    g.add(coping);

    // Individual brick relief on the long front elevation; intentionally
    // instanced to keep the mobile rendering cost low.
    const brickGeo = new THREE.BoxGeometry(1.16, 0.34, 0.075);
    const count = Math.floor(t.w / 1.24) * 3;
    const bricks = new THREE.InstancedMesh(brickGeo, index % 2 ? sunBakedBrick : paleWeatheredBrick, count);
    const dummy = new THREE.Object3D();
    let n = 0;
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < Math.floor(t.w / 1.24); col++) {
        const x = -t.w / 2 + 0.66 + col * 1.24 + (row % 2) * 0.18;
        dummy.position.set(x, t.y + 0.46 + row * 0.48, t.d / 2 + 0.055);
        dummy.rotation.y = 0;
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        bricks.setMatrixAt(n++, dummy.matrix);
      }
    }
    bricks.count = n;
    bricks.instanceMatrix.needsUpdate = true;
    bricks.castShadow = true;
    g.add(bricks);

    // Buttress piers at the corners visually support the terrace edges.
    const pierGeo = new THREE.BoxGeometry(0.62, t.h * 0.82, 0.72);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const pier = new THREE.Mesh(pierGeo, index % 2 ? paleWeatheredBrick : sunBakedBrick);
        pier.position.set(sx * (t.w / 2 - 0.42), t.y + t.h * 0.48, sz * (t.d / 2 - 0.42));
        pier.castShadow = true;
        pier.receiveShadow = true;
        g.add(pier);
      }
    }
  });

  // Wide ceremonial stair flight, with individually modelled treads and
  // low parapets. The upper shrine remains a temple room, not a fantasy spire.
  const stairCount = 18;
  const stairRise = 0.445;
  const stairDepth = 0.78;
  const stairStartZ = 10.55;
  for (let i = 0; i < stairCount; i++) {
    const tread = new THREE.Mesh(
      new THREE.BoxGeometry(4.9, stairRise * (i + 1), stairDepth + 0.035),
      i % 3 === 0 ? paleWeatheredBrick : sunBakedBrick
    );
    tread.position.set(0, stairRise * (i + 1) / 2, stairStartZ + i * stairDepth + stairDepth / 2);
    tread.castShadow = true;
    tread.receiveShadow = true;
    g.add(tread);
  }
  for (const side of [-1, 1]) {
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.18, stairCount * stairDepth + 0.8), sandstoneMat);
    parapet.position.set(side * 2.72, 0.56, stairStartZ + (stairCount * stairDepth) / 2);
    parapet.castShadow = true;
    parapet.receiveShadow = true;
    g.add(parapet);
    for (let i = 0; i < 9; i++) {
      const marker = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.18, 0.66), brassMat);
      marker.position.set(side * 2.72, 1.2, stairStartZ + 0.7 + i * 1.48);
      g.add(marker);
    }
  }

  // Upper sacred precinct: thick-walled rectangular shrine, recessed doorway,
  // timber lintel and a restrained glazed lapis roof detail.
  const shrine = new THREE.Group();
  shrine.position.y = 8.1;
  const base = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.42, 6.1), sandstoneMat);
  base.position.y = 0.21;
  base.castShadow = true;
  shrine.add(base);
  const wallH = 3.25;
  const wallT = 0.58;
  const walls = [
    { x: 0, z: -2.76, w: 7.8, d: wallT },
    { x: -3.61, z: 0, w: wallT, d: 5.52 },
    { x: 3.61, z: 0, w: wallT, d: 5.52 },
    { x: -1.93, z: 2.76, w: 3.94, d: wallT },
    { x: 2.65, z: 2.76, w: 1.9, d: wallT },
  ];
  walls.forEach((w) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w.w, wallH, w.d), shrineMat);
    mesh.position.set(w.x, 0.42 + wallH / 2, w.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    shrine.add(mesh);
  });
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.5, 0.9), lapisMat);
  lintel.position.set(0.3, 3.25, 2.76);
  lintel.castShadow = true;
  shrine.add(lintel);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(8.35, 0.48, 6.65), lapisMat);
  roof.position.y = 4.12;
  roof.castShadow = true;
  shrine.add(roof);
  const roofRim = new THREE.Mesh(new THREE.BoxGeometry(8.62, 0.12, 6.92), brassMat);
  roofRim.position.y = 4.42;
  shrine.add(roofRim);
  const threshold = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.14, 0.85), brassMat);
  threshold.position.set(0.3, 0.49, 3.05);
  shrine.add(threshold);
  g.add(shrine);

  // Drainage channels and perimeter retaining apron protect the mudbrick mass.
  const apron = new THREE.Mesh(new THREE.BoxGeometry(27.2, 0.28, 23.0), sandstoneMat);
  apron.position.y = -0.12;
  apron.receiveShadow = true;
  g.add(apron);
  for (const side of [-1, 1]) {
    const drain = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 21.5), darkBitumen);
    drain.position.set(side * 13.05, 0.045, 0);
    g.add(drain);
  }

  // Subtle metal corner markers provide a readable scale cue without turning
  // the historically inspired temple into a glowing science-fiction prop.
  const cornerMarkerGeo = new THREE.CylinderGeometry(0.09, 0.12, 0.42, 10);
  for (const x of [-12.55, 12.55]) {
    for (const z of [-10.45, 10.45]) {
      const marker = new THREE.Mesh(cornerMarkerGeo, brassMat);
      marker.position.set(x, 0.24, z);
      g.add(marker);
    }
  }
  return g;
}

// Create Framed Wall Painting / Bas-Relief Stele OR Sculpted Hidden Treasure Pedestal
function createArtifactVisual(
  def: ArtifactDef,
  stoneMat: THREE.Material,
  brassMat: THREE.Material,
  textures: ProceduralTexturePack,
  phase: number
): ArtifactVisual {
  const group = new THREE.Group();
  group.position.set(def.position[0], def.position[1], def.position[2]);
  group.rotation.y = def.rotationY;

  const accent = new THREE.Color(def.accentHex);
  let focalMesh: THREE.Object3D;
  let baseY = 1.65;

  if (def.kind === 'mural' || def.kind === 'carving') {
    // Sculpted Architectural Gallery Frame with Curved Top Pediment
    const frameShape = new THREE.Shape();
    frameShape.moveTo(-2.1, 0);
    frameShape.lineTo(2.1, 0);
    frameShape.lineTo(2.1, 3.15);
    frameShape.quadraticCurveTo(0, 3.75, -2.1, 3.15);
    frameShape.closePath();

    const frameMesh = new THREE.Mesh(
      new THREE.ExtrudeGeometry(frameShape, {
        depth: 0.36,
        bevelEnabled: true,
        bevelSize: 0.12,
        bevelThickness: 0.1,
        bevelSegments: 3,
      }),
      stoneMat
    );
    frameMesh.position.z = -0.18;
    frameMesh.castShadow = true;
    frameMesh.receiveShadow = true;
    group.add(frameMesh);

    // Ornate Brass Inner Bezel
    const trim = new THREE.Mesh(new THREE.TorusGeometry(1.58, 0.045, 10, 48), brassMat);
    trim.scale.set(1.12, 0.86, 1);
    trim.position.set(0, 1.85, 0.28);
    group.add(trim);

    // High-resolution Mural Artwork Plane
    const frescoTex = def.frescoKey ? textures.art[def.frescoKey] : textures.art.frescoSurface;
    const artPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 2.4),
      new THREE.MeshStandardMaterial({
        map: frescoTex,
        normalMap: def.kind === 'carving' ? textures.art.reliefNormal : textures.travertineNormal,
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughness: 0.58,
        metalness: 0.12,
        emissive: accent,
        emissiveMap: frescoTex,
        emissiveIntensity: 0.16,
      })
    );
    artPlane.position.set(0, 1.85, 0.29);
    group.add(artPlane);

    baseY = 1.85;
    focalMesh = artPlane;
  } else {
    // Hidden Treasure resting upon a Velvet-Topped Lathe Pedestal
    const ped = new THREE.Mesh(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.001, 0),
          new THREE.Vector2(0.56, 0),
          new THREE.Vector2(0.42, 0.22),
          new THREE.Vector2(0.24, 0.56),
          new THREE.Vector2(0.28, 1.02),
          new THREE.Vector2(0.52, 1.15),
          new THREE.Vector2(0.001, 1.15),
        ],
        28
      ),
      stoneMat
    );
    ped.castShadow = true;
    ped.receiveShadow = true;
    group.add(ped);

    const cushion = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.44, 0.08, 24),
      new THREE.MeshPhysicalMaterial({ color: 0x5c1f24, roughness: 0.85, sheen: 0.8 })
    );
    cushion.position.y = 1.18;
    group.add(cushion);

    // Sculpted Intricate Relic Cluster (Gimbal / Chalice / Tablet)
    const relicG = new THREE.Group();
    relicG.position.y = 1.62;
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.26, 2),
      new THREE.MeshPhysicalMaterial({
        color: accent,
        emissive: accent,
        emissiveIntensity: 0.65,
        roughness: 0.06,
        metalness: 0.2,
        clearcoat: 1.0,
        iridescence: 0.8,
      })
    );
    relicG.add(gem);
    const orbit1 = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.022, 12, 36), brassMat);
    orbit1.rotation.x = 0.7;
    relicG.add(orbit1);
    const orbit2 = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.018, 12, 36), brassMat);
    orbit2.rotation.y = 0.9;
    relicG.add(orbit2);
    group.add(relicG);
    focalMesh = relicG;
  }

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.glowSprite,
      color: accent,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  halo.position.set(0, baseY, def.kind === 'treasure' ? 0 : 0.45);
  halo.scale.set(2.2, 2.2, 1);
  group.add(halo);

  const hitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.45, 10, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.position.y = baseY;
  hitMesh.userData = { artifactId: def.id };
  hitMesh.layers.set(1);
  group.add(hitMesh);

  return {
    def,
    group,
    focalMesh,
    halo,
    hitMesh,
    baseY,
    phase,
    discovered: false,
    pulseReact: 0,
  };
}

// Interactive Holographic Cymatic / Frequency Tech Station Console
function createTechStationVisual(
  def: TechStationDef,
  stoneMat: THREE.Material,
  brassMat: THREE.Material,
  textures: ProceduralTexturePack
): TechStationVisual {
  const group = new THREE.Group();
  group.position.set(def.position[0], def.position[1], def.position[2]);

  const accent = new THREE.Color(def.accentHex);

  const base = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.001, 0),
        new THREE.Vector2(1.05, 0),
        new THREE.Vector2(0.92, 0.2),
        new THREE.Vector2(0.56, 0.42),
        new THREE.Vector2(0.52, 0.88),
        new THREE.Vector2(0.98, 1.02),
        new THREE.Vector2(1.04, 1.12),
        new THREE.Vector2(0.001, 1.12),
      ],
      32
    ),
    stoneMat
  );
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.055, 14, 48).rotateX(Math.PI / 2), brassMat);
  rim.position.y = 1.12;
  group.add(rim);

  // Live GLSL Holographic Cymatic Standing-Wave Disk reacting in real time to uFreq & uPower!
  const holoUniforms = {
    uTime: { value: 0 },
    uFreq: { value: def.defaultHz },
    uPower: { value: 0.35 },
    uMastered: { value: 0.0 },
    uColor: { value: accent.clone() },
  };
  const holoDisk = new THREE.Mesh(
    new THREE.CircleGeometry(0.92, 64).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms: holoUniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uFreq;
        uniform float uPower;
        uniform float uMastered;
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          float a = atan(p.y, p.x);
          // Symmetry petals scale smoothly with frequency (432->6, 528->8, 639->10, 741->11, 852->12)
          float sym = floor(4.0 + clamp((uFreq - 380.0) / 60.0, 2.0, 10.0));
          float speed = 2.0 + uPower * 1.4;
          float w = sin(r * 16.0 - uTime * speed) * cos(a * sym + uTime * (0.4 + uMastered * 0.4));
          float nodeLine = smoothstep(0.18 + uMastered * 0.05, 0.0, abs(w));
          float ring = smoothstep(0.06, 0.0, abs(r - 0.94));
          float edge = smoothstep(1.0, 0.72, r);
          vec3 goldLock = vec3(1.0, 0.91, 0.62);
          vec3 col = mix(uColor, goldLock, uMastered * 0.5 + nodeLine * 0.55);
          float alpha = (nodeLine * (0.68 + uPower * 0.34) + 0.16 * edge + ring * 0.92);
          gl_FragColor = vec4(col * (0.85 + uPower * 0.5), clamp(alpha, 0.0, 0.98));
        }
      `,
    })
  );
  holoDisk.position.y = 1.15;
  group.add(holoDisk);

  // Rotating 3-Axis Instrument Gimbals above console
  const gimbalOuter = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.026, 14, 56), brassMat);
  gimbalOuter.position.y = 1.72;
  group.add(gimbalOuter);

  const gimbalInner = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.022, 14, 48), brassMat);
  gimbalInner.position.y = 1.72;
  group.add(gimbalInner);

  const coreOrb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.19, 2),
    new THREE.MeshBasicMaterial({ color: accent })
  );
  coreOrb.position.y = 1.72;
  group.add(coreOrb);

  // Ascending vertical harmonic energy column (becomes radiant when activated/mastered)
  const energyBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.68, 7.6, 28, 1, true),
    new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    })
  );
  energyBeam.position.y = 4.95;
  energyBeam.visible = false;
  group.add(energyBeam);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.glowSprite,
      color: accent,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  halo.position.y = 1.72;
  halo.scale.set(2.4, 2.4, 1);
  group.add(halo);

  const hitMesh = new THREE.Mesh(new THREE.SphereGeometry(1.35, 10, 10), new THREE.MeshBasicMaterial({ visible: false }));
  hitMesh.position.y = 1.45;
  hitMesh.userData = { techId: def.id };
  hitMesh.layers.set(1);
  group.add(hitMesh);

  return {
    def,
    group,
    gimbalOuter,
    gimbalInner,
    coreOrb,
    energyBeam,
    holoUniforms,
    halo,
    hitMesh,
    activeHz: def.defaultHz,
    powerLevel: 0.35,
    mastered: false,
    pulseReact: 0,
  };
}

export function buildExtraRealms(textures: ProceduralTexturePack, _isSoftwareGl: boolean): ExtraRealmsBundle {
  const beyondIceGroup = new THREE.Group();
  const atlantisGroup = new THREE.Group();
  const tartariaGroup = new THREE.Group();
  const lemuriaGroup = new THREE.Group();
  const shaolinGroup = new THREE.Group();
  const antiquityGroup = new THREE.Group();
  const surfaceLibraryGroup = new THREE.Group();

  const lecterns: LibraryLecternVisual[] = [];
  const artifacts: ArtifactVisual[] = [];
  const techStations: TechStationVisual[] = [];

  const artifactsByRealm: Record<RealmLayer, THREE.Group> = {
    surface: new THREE.Group(),
    hidden: new THREE.Group(),
    beyondIce: new THREE.Group(),
    atlantis: new THREE.Group(),
    tartaria: new THREE.Group(),
    lemuria: new THREE.Group(),
    shaolin: new THREE.Group(),
    antiquity: new THREE.Group(),
  };

  const techByRealm: Record<RealmLayer, THREE.Group> = {
    surface: new THREE.Group(),
    hidden: new THREE.Group(),
    beyondIce: new THREE.Group(),
    atlantis: new THREE.Group(),
    tartaria: new THREE.Group(),
    lemuria: new THREE.Group(),
    shaolin: new THREE.Group(),
    antiquity: new THREE.Group(),
  };

  const waterUniforms: Array<{ uTime: { value: number } }> = [];
  const swayUniforms: Array<{ uTime: { value: number } }> = [];
  const propUniforms: AnimatedPropUniforms[] = [];
  const dustClouds: THREE.Points[] = [];
  const floatingOrbs: Array<{ obj: THREE.Object3D; baseY: number; amp: number; speed: number; phase: number }> = [];
  const propellers: THREE.Object3D[] = [];

  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xeac372,
    map: textures.brassMap,
    normalMap: textures.brassNormal,
    roughnessMap: textures.brassRoughness,
    metalness: 0.92,
    roughness: 0.24,
    clearcoat: 0.28,
  });

  const pearlMarbleMat = new THREE.MeshStandardMaterial({
    color: 0xf4f0e8,
    map: textures.limestoneMap,
    normalMap: textures.limestoneNormal,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: textures.limestoneRoughness,
    roughness: 0.48,
    metalness: 0.08,
  });

  const tartariaStoneMat = new THREE.MeshStandardMaterial({
    color: 0xe8d9c0,
    map: textures.travertineMap,
    normalMap: textures.travertineNormal,
    normalScale: new THREE.Vector2(0.6, 0.6),
    roughnessMap: textures.travertineRoughness,
    roughness: 0.66,
    metalness: 0.06,
  });

  const copperDomeMat = new THREE.MeshPhysicalMaterial({
    color: 0x4b9e8d,
    roughness: 0.34,
    metalness: 0.68,
    clearcoat: 0.32,
  });

  const lemuriaAlabasterMat = new THREE.MeshStandardMaterial({
    color: 0xf5e9e4,
    map: textures.limestoneMap,
    normalMap: textures.limestoneNormal,
    normalScale: new THREE.Vector2(0.4, 0.4),
    roughness: 0.52,
    metalness: 0.05,
  });

  const shaolinStoneMat = new THREE.MeshStandardMaterial({
    color: 0x8e928b,
    map: textures.limestoneMap,
    normalMap: textures.limestoneNormal,
    roughness: 0.72,
  });
  const shaolinLacquerMat = new THREE.MeshPhysicalMaterial({
    color: 0x8a281e,
    roughness: 0.24,
    clearcoat: 0.85,
  });
  const shaolinTileMat = new THREE.MeshStandardMaterial({
    color: 0x354045,
    roughness: 0.48,
    metalness: 0.14,
  });

  const sandstoneMat = new THREE.MeshStandardMaterial({
    color: 0xe6c896,
    map: textures.travertineMap,
    normalMap: textures.travertineNormal,
    roughness: 0.74,
  });
  const lapisMat = new THREE.MeshPhysicalMaterial({
    color: 0x1d3f73,
    roughness: 0.28,
    metalness: 0.2,
    clearcoat: 0.45,
  });

  // Zero transmission: high-spec iridescent physical crystal (locked 60fps performance)
  const makeCrystalMat = (colorHex: number, emissiveHex: number) =>
    new THREE.MeshPhysicalMaterial({
      color: colorHex,
      emissive: emissiveHex,
      emissiveIntensity: 0.52,
      roughness: 0.08,
      metalness: 0.1,
      clearcoat: 1.0,
      iridescence: 0.75,
      transparent: true,
      opacity: 0.86,
    });

  // 1. SURFACE LIBRARY WING
  const surfLib = buildMassiveLibraryPavilion(tartariaStoneMat, brassMat, 0xf2ca78, 8.2, 6.4, textures, propUniforms, true);
  surfLib.position.set(21.2, 0, 11.4);
  surfLib.rotation.y = Math.PI * 0.78;
  surfaceLibraryGroup.add(surfLib);

  // 2. ATLANTIS (Curved arched bridges + mirror lagoon + glowing lotus blossoms)
  const atlGround = new THREE.Mesh(
    new THREE.PlaneGeometry(680, 680).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({
      color: 0xdce6e4,
      map: textures.groundMap,
      normalMap: textures.groundNormal,
      roughness: 0.85,
      metalness: 0.05,
    })
  );
  atlGround.position.y = -0.18;
  atlGround.receiveShadow = true;
  atlantisGroup.add(atlGround);

  const atlWater = createRealmWaterMaterial(0x3eb8cc, 0x0b394e, 0x82bdd4, 0xffe4b8, 0.92);
  waterUniforms.push(atlWater.uniforms);

  const atlLagoon = new THREE.Mesh(new THREE.RingGeometry(11.8, 22.8, 72).rotateX(-Math.PI / 2), atlWater.material);
  atlLagoon.position.y = -0.06;
  atlantisGroup.add(atlLagoon);

  const atlDeck = new THREE.Mesh(new THREE.CylinderGeometry(12.2, 12.6, 0.44, 64), pearlMarbleMat);
  atlDeck.position.y = -0.14;
  atlDeck.receiveShadow = true;
  atlantisGroup.add(atlDeck);

  const atlPool = new THREE.Mesh(new THREE.CircleGeometry(5.6, 56).rotateX(-Math.PI / 2), atlWater.material);
  atlPool.position.y = 0.09;
  atlantisGroup.add(atlPool);

  [5.75, 12.1, 22.9].forEach((r) => {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.16, 14, 72).rotateX(Math.PI / 2), brassMat);
    rim.position.y = 0.08;
    atlantisGroup.add(rim);
  });

  [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((ang) => {
    const bridge = createArchedBridge(4.0, 12.0, 0.85, pearlMarbleMat, brassMat);
    bridge.position.set(Math.sin(ang) * 17.2, 0.0, Math.cos(ang) * 17.2);
    bridge.rotation.y = ang;
    atlantisGroup.add(bridge);
  });

  const atlCrystalMat = makeCrystalMat(0x78eef7, 0x26b6c9);
  const atlObelisk = new THREE.Mesh(createFacetedSpireGeo(1.15, 7.6, 6), atlCrystalMat);
  atlObelisk.position.set(0, 1.4, 0);
  atlantisGroup.add(atlObelisk);
  floatingOrbs.push({ obj: atlObelisk, baseY: 1.4, amp: 0.28, speed: 0.8, phase: 0 });

  const atlRing = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.12, 14, 64), brassMat);
  atlRing.position.set(0, 4.4, 0);
  atlantisGroup.add(atlRing);
  floatingOrbs.push({ obj: atlRing, baseY: 4.4, amp: 0.18, speed: 1.1, phase: 1.2 });

  const atlColGeo = createSmoothColumnGeo(7.2, 0.42);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const px = Math.cos(a) * 24.4;
    const pz = Math.sin(a) * 24.4;
    const col = new THREE.Mesh(atlColGeo, pearlMarbleMat);
    col.position.set(px, 0, pz);
    col.castShadow = true;
    atlantisGroup.add(col);
    const tip = new THREE.Mesh(createFacetedSpireGeo(0.45, 2.2, 6), atlCrystalMat);
    tip.position.set(px, 7.2, pz);
    atlantisGroup.add(tip);
  }

  const atlLibW = buildMassiveLibraryPavilion(pearlMarbleMat, brassMat, 0x62e0ec, 8.6, 7.2, textures, propUniforms, true);
  atlLibW.position.set(-19.5, 0, -9.8);
  atlLibW.rotation.y = Math.PI * 0.28;
  atlantisGroup.add(atlLibW);

  const atlLibE = buildMassiveLibraryPavilion(pearlMarbleMat, brassMat, 0xf7cf74, 8.6, 7.2, textures, propUniforms, false);
  atlLibE.position.set(19.5, 0, -9.8);
  atlLibE.rotation.y = -Math.PI * 0.28;
  atlantisGroup.add(atlLibE);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.35;
    const isGold = i % 2 === 0;
    const lotus = createGlowingLotus({
      colorHex: isGold ? 0xffe096 : 0x8ef2ff,
      emissiveHex: isGold ? 0xffa838 : 0x2ed8f0,
      textures,
      uniformsOut: propUniforms,
      phase: i * 0.24,
      scale: 0.9 + (i % 3) * 0.14,
      withRipple: true,
    });
    lotus.position.set(Math.cos(a) * (3.2 + (i % 2) * 1.1), 0.1, Math.sin(a) * (3.2 + (i % 2) * 1.1));
    atlantisGroup.add(lotus);
  }

  addGrassMeadowPatch(atlantisGroup, textures, swayUniforms, 25, 62, 180, 0xd8f2e8);
  addFlatHorizonTreeline(atlantisGroup, 0x3b6b58, 152, 60, 14, textures);

  const atlDust = createDust(90, 32, 14, [0x92f2fa, 0xffe4a0], textures.glowSprite);
  atlantisGroup.add(atlDust);
  dustClouds.push(atlDust);

  // 3. TARTARIA
  const tarGround = new THREE.Mesh(
    new THREE.PlaneGeometry(680, 680).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({
      color: 0xdccbb2,
      map: textures.groundMap,
      normalMap: textures.groundNormal,
      roughness: 0.88,
      metalness: 0.04,
    })
  );
  tarGround.position.y = -0.18;
  tarGround.receiveShadow = true;
  tartariaGroup.add(tarGround);

  const tarPlaza = new THREE.Mesh(new THREE.CylinderGeometry(28, 29, 0.34, 16), tartariaStoneMat);
  tarPlaza.position.y = -0.12;
  tarPlaza.receiveShadow = true;
  tartariaGroup.add(tarPlaza);

  const tarWater = createRealmWaterMaterial(0x4698a6, 0x163646, 0x9bb7cb, 0xffe0aa, 0.9);
  waterUniforms.push(tarWater.uniforms);

  const tarBasin = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 24).rotateX(-Math.PI / 2), tarWater.material);
  tarBasin.position.set(0, 0.07, 4.2);
  tartariaGroup.add(tarBasin);

  const tarPavilion = new THREE.Group();
  tarPavilion.position.set(0, 0, -21.5);
  const tarColGeo = createSmoothColumnGeo(9.4, 0.56);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const col = new THREE.Mesh(tarColGeo, tartariaStoneMat);
    col.position.set(Math.cos(a) * 8.2, 0, Math.sin(a) * 8.2);
    col.castShadow = true;
    tarPavilion.add(col);
  }
  const tarDome = new THREE.Mesh(new THREE.SphereGeometry(8.8, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.5), copperDomeMat);
  tarDome.position.y = 9.4;
  tarDome.castShadow = true;
  tarPavilion.add(tarDome);

  const tarSpire = new THREE.Mesh(createFacetedSpireGeo(0.75, 11.5, 12), brassMat);
  tarSpire.position.y = 17.6;
  tarPavilion.add(tarSpire);

  const tarOrb = new THREE.Mesh(new THREE.SphereGeometry(0.95, 24, 24), new THREE.MeshBasicMaterial({ color: 0xffe8a8 }));
  tarOrb.position.y = 22.8;
  tarPavilion.add(tarOrb);
  floatingOrbs.push({ obj: tarOrb, baseY: 22.8, amp: 0.2, speed: 1.5, phase: 0.6 });
  tartariaGroup.add(tarPavilion);

  [
    [-16, 12],
    [16, 12],
    [-24, 2],
    [24, 2],
  ].forEach(([tx, tz], i) => {
    const sg = new THREE.Group();
    sg.position.set(tx, 0, tz);
    sg.add(new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.4, 3.2, 20), tartariaStoneMat).translateY(1.6));
    sg.add(new THREE.Mesh(createFacetedSpireGeo(0.55, 12.2, 10), brassMat).translateY(3.2));
    // Ornate carved brass lantern cage surrounding radiant condenser core
    const cageRingA = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.04, 10, 32), brassMat);
    cageRingA.position.y = 15.6;
    sg.add(cageRingA);
    const cageRingB = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.04, 10, 32), brassMat);
    cageRingB.position.y = 15.6;
    cageRingB.rotation.y = Math.PI * 0.5;
    sg.add(cageRingB);
    const lanternCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.48, 2),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xffe096 : 0x8ef2ff })
    );
    lanternCore.position.y = 15.6;
    sg.add(lanternCore);
    const sconce = createCandleUnit({
      height: 0.28,
      brassMat,
      textures,
      uniformsOut: propUniforms,
      phase: i * 1.4,
      scale: 1.35,
    });
    sconce.position.set(0, 3.22, 1.05);
    sg.add(sconce);
    tartariaGroup.add(sg);
  });

  const tarLibW = buildMassiveLibraryPavilion(tartariaStoneMat, brassMat, 0xf0b865, 8.8, 7.6, textures, propUniforms, true);
  tarLibW.position.set(-20.2, 0, -9.2);
  tarLibW.rotation.y = Math.PI * 0.25;
  tartariaGroup.add(tarLibW);

  const tarLibE = buildMassiveLibraryPavilion(tartariaStoneMat, brassMat, 0x76c9d4, 8.8, 7.6, textures, propUniforms, false);
  tarLibE.position.set(20.2, 0, -9.2);
  tarLibE.rotation.y = -Math.PI * 0.25;
  tartariaGroup.add(tarLibE);

  addGrassMeadowPatch(tartariaGroup, textures, swayUniforms, 29, 64, 180, 0xe8e4c8);
  addFlatHorizonTreeline(tartariaGroup, 0x5c7c4e, 154, 64, 15, textures);

  const tarDust = createDust(90, 32, 16, [0xffe096, 0x76c9d4], textures.glowSprite);
  tartariaGroup.add(tarDust);
  dustClouds.push(tarDust);

  // 4. LEMURIA (Curved arched bridges replacing boxes!)
  const lemGround = new THREE.Mesh(
    new THREE.PlaneGeometry(680, 680).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({
      color: 0xd0e2d6,
      map: textures.groundMap,
      normalMap: textures.groundNormal,
      roughness: 0.9,
      metalness: 0.02,
    })
  );
  lemGround.position.y = -0.18;
  lemGround.receiveShadow = true;
  lemuriaGroup.add(lemGround);

  const lemWater = createRealmWaterMaterial(0x49c4b8, 0x104c52, 0x90cbd0, 0xffdfb8, 0.9);
  waterUniforms.push(lemWater.uniforms);

  const lemLagoon = new THREE.Mesh(new THREE.RingGeometry(9.8, 20.5, 64).rotateX(-Math.PI / 2), lemWater.material);
  lemLagoon.position.y = -0.05;
  lemuriaGroup.add(lemLagoon);

  const lemDeck = new THREE.Mesh(new THREE.CylinderGeometry(10.4, 10.9, 0.4, 56), lemuriaAlabasterMat);
  lemDeck.position.y = -0.12;
  lemDeck.receiveShadow = true;
  lemuriaGroup.add(lemDeck);

  [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((ang) => {
    const bridge = createArchedBridge(3.6, 11.4, 0.72, lemuriaAlabasterMat, brassMat);
    bridge.position.set(Math.sin(ang) * 15.2, 0.0, Math.cos(ang) * 15.2);
    bridge.rotation.y = ang;
    lemuriaGroup.add(bridge);
  });

  const roseMat = makeCrystalMat(0xf5b4a8, 0xd46e62);
  const aquaMat = makeCrystalMat(0x88f2e4, 0x2bb8a8);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const r = 22.8 + (i % 2) * 3.4;
    const cluster = new THREE.Group();
    cluster.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    const mainH = 4.2 + (i % 4) * 1.4;
    cluster.add(new THREE.Mesh(createFacetedSpireGeo(0.82, mainH, 6), i % 2 === 0 ? roseMat : aquaMat));
    const sub = new THREE.Mesh(createFacetedSpireGeo(0.5, mainH * 0.62, 6), i % 2 === 0 ? aquaMat : roseMat);
    sub.position.set(0.65, 0, 0.35);
    sub.rotation.z = -0.24;
    cluster.add(sub);
    lemuriaGroup.add(cluster);
  }

  const lemCore = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 2), roseMat);
  lemCore.position.set(0, 2.8, 0);
  lemuriaGroup.add(lemCore);
  floatingOrbs.push({ obj: lemCore, baseY: 2.8, amp: 0.32, speed: 0.9, phase: 2.0 });

  const lemHalo = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.08, 12, 56).rotateX(Math.PI / 2), brassMat);
  lemHalo.position.set(0, 2.8, 0);
  lemuriaGroup.add(lemHalo);
  floatingOrbs.push({ obj: lemHalo, baseY: 2.8, amp: 0.24, speed: 1.2, phase: 0.4 });

  const lemLibW = buildMassiveLibraryPavilion(lemuriaAlabasterMat, brassMat, 0xf0a69c, 8.6, 7.0, textures, propUniforms, true);
  lemLibW.position.set(-19.0, 0, -9.6);
  lemLibW.rotation.y = Math.PI * 0.26;
  lemuriaGroup.add(lemLibW);

  const lemLibE = buildMassiveLibraryPavilion(lemuriaAlabasterMat, brassMat, 0x7ce5d8, 8.6, 7.0, textures, propUniforms, false);
  lemLibE.position.set(19.0, 0, -9.6);
  lemLibE.rotation.y = -Math.PI * 0.26;
  lemuriaGroup.add(lemLibE);

  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.25;
    const isWarm = i % 2 === 0;
    const lotus = createGlowingLotus({
      colorHex: isWarm ? 0xffd2be : 0x8ef8ec,
      emissiveHex: isWarm ? 0xf28c74 : 0x32dec8,
      textures,
      uniformsOut: propUniforms,
      phase: i * 0.19,
      scale: 0.95 + (i % 3) * 0.14,
      withRipple: true,
    });
    lotus.position.set(Math.cos(a) * (13.6 + (i % 3) * 1.4), -0.02, Math.sin(a) * (13.6 + (i % 3) * 1.4));
    lemuriaGroup.add(lotus);
  }

  addGrassMeadowPatch(lemuriaGroup, textures, swayUniforms, 22, 58, 220, 0xdef5e8);
  addFlatHorizonTreeline(lemuriaGroup, 0x356448, 148, 62, 15, textures);

  const lemDust = createDust(90, 32, 14, [0xf7c6b8, 0x8ef2e6], textures.glowSprite);
  lemuriaGroup.add(lemDust);
  dustClouds.push(lemDust);

  // =========================================================================
  // 5. SHAOLIN SANCTUARY — Flat Mist Stone Plateau, Pagoda & Bamboo Groves
  // =========================================================================
  const shaoGround = new THREE.Mesh(
    new THREE.PlaneGeometry(680, 680).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({
      color: 0xbac4b2,
      map: textures.groundMap,
      normalMap: textures.groundNormal,
      roughness: 0.9,
    })
  );
  shaoGround.position.y = -0.18;
  shaoGround.receiveShadow = true;
  shaolinGroup.add(shaoGround);

  // Broad slate-granite courtyard circle & inlaid bronze meditation ring
  const shaoPlaza = new THREE.Mesh(new THREE.CylinderGeometry(24, 24.8, 0.34, 64), shaolinStoneMat);
  shaoPlaza.position.y = -0.14;
  shaoPlaza.receiveShadow = true;
  shaolinGroup.add(shaoPlaza);

  [4.2, 9.6, 15.8].forEach((r) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.08, 12, 64).rotateX(Math.PI / 2), brassMat);
    ring.position.y = 0.04;
    shaolinGroup.add(ring);
  });

  // Grand Shaolin Double-Tier Pagoda (Great Hall of Living Breath) on North Edge
  const pagoda = buildShaolinPagoda(shaolinStoneMat, shaolinLacquerMat, shaolinTileMat, brassMat, textures);
  pagoda.position.set(0, 0, -17.5);
  shaolinGroup.add(pagoda);

  [-3.8, 3.8].forEach((cx, cIdx) => {
    const shrineCandle = createCandleUnit({
      height: 0.34,
      brassMat,
      textures,
      uniformsOut: propUniforms,
      phase: cIdx * 1.7,
      scale: 1.5,
    });
    shrineCandle.position.set(cx, 0.86, -10.8);
    shaolinGroup.add(shrineCandle);
  });

  // Massive Open-Air Library Pavilions on East & West flanks
  const shaoLibW = buildMassiveLibraryPavilion(shaolinStoneMat, brassMat, 0xe68c64, 7.6, 6.4, textures, propUniforms, true);
  shaoLibW.position.set(-18.2, 0, -10.8);
  shaoLibW.rotation.y = Math.PI * 0.28;
  shaolinGroup.add(shaoLibW);

  const shaoLibE = buildMassiveLibraryPavilion(shaolinStoneMat, brassMat, 0xf2ca78, 7.6, 6.4, textures, propUniforms, false);
  shaoLibE.position.set(18.2, 0, -10.8);
  shaoLibE.rotation.y = -Math.PI * 0.28;
  shaolinGroup.add(shaoLibE);

  // Swaying Instanced Bamboo Groves with crisp alpha-cutout bamboo leaf-spray clusters
  const bambooMat = new THREE.MeshStandardMaterial({ color: 0x5c8248, roughness: 0.48 });
  const bambooLeafMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.art.leafBambooMap,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.65,
  });
  addWindSwayShader(bambooLeafMat, swayUniforms, 0.09);

  const culmCount = 64;
  const culmInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.075, 0.115, 8.2, 10), bambooMat, culmCount);
  const bCardGeo = new THREE.PlaneGeometry(2.6, 2.8);
  const tuftInstA = new THREE.InstancedMesh(bCardGeo, bambooLeafMat, culmCount);
  const tuftInstB = new THREE.InstancedMesh(bCardGeo.clone().rotateY(Math.PI * 0.5), bambooLeafMat, culmCount);
  const bDummy = new THREE.Object3D();
  for (let i = 0; i < culmCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const bx = side * (16.5 + (i % 7) * 1.45);
    const bz = -14 + Math.floor(i / 2) * 1.05;
    const scaleH = 0.78 + ((i * 7) % 5) * 0.12;
    bDummy.position.set(bx, 4.0 * scaleH, bz);
    bDummy.rotation.set(((i % 3) - 1) * 0.04, i * 0.5, ((i % 5) - 2) * 0.03);
    bDummy.scale.set(1, scaleH, 1);
    bDummy.updateMatrix();
    culmInst.setMatrixAt(i, bDummy.matrix);

    bDummy.position.set(bx, 7.2 * scaleH, bz);
    bDummy.rotation.set(0.14, i * 0.8, 0);
    bDummy.scale.set(1.1, 1.0, 1.1);
    bDummy.updateMatrix();
    tuftInstA.setMatrixAt(i, bDummy.matrix);
    tuftInstB.setMatrixAt(i, bDummy.matrix);
  }
  culmInst.instanceMatrix.needsUpdate = true;
  tuftInstA.instanceMatrix.needsUpdate = true;
  tuftInstB.instanceMatrix.needsUpdate = true;
  culmInst.castShadow = true;
  tuftInstA.castShadow = true;
  tuftInstB.castShadow = true;
  shaolinGroup.add(culmInst, tuftInstA, tuftInstB);

  addGrassMeadowPatch(shaolinGroup, textures, swayUniforms, 24.5, 58, 160, 0xd5e4c8);
  addFlatHorizonTreeline(shaolinGroup, 0x38523d, 150, 64, 16, textures);

  const shaoDust = createDust(80, 30, 14, [0xffd894, 0x9ce8df], textures.glowSprite);
  shaolinGroup.add(shaoDust);
  dustClouds.push(shaoDust);

  // =========================================================================
  // 6. SUMER & KHEM ANTIQUITY — Flat Desert Oasis, Ziggurat & Lapis Obelisks
  // =========================================================================
  const antGround = new THREE.Mesh(
    new THREE.PlaneGeometry(680, 680).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({
      color: 0xe3ca9e,
      map: textures.travertineMap,
      normalMap: textures.travertineNormal,
      roughness: 0.9,
    })
  );
  antGround.position.y = -0.18;
  antGround.receiveShadow = true;
  antiquityGroup.add(antGround);

  const antPlaza = new THREE.Mesh(new THREE.CylinderGeometry(24.5, 25.5, 0.34, 32), sandstoneMat);
  antPlaza.position.y = -0.14;
  antPlaza.receiveShadow = true;
  antiquityGroup.add(antPlaza);

  // Central Turquoise Oasis Lotus Basin
  const antWater = createRealmWaterMaterial(0x36a8b8, 0x0b3a4a, 0xa8c8d8, 0xffe0a8, 0.92);
  waterUniforms.push(antWater.uniforms);
  const oasisPool = new THREE.Mesh(new THREE.CircleGeometry(6.2, 48).rotateX(-Math.PI / 2), antWater.material);
  oasisPool.position.set(0, 0.06, 0);
  antiquityGroup.add(oasisPool);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const isGold = i % 2 === 0;
    const lotus = createGlowingLotus({
      colorHex: isGold ? 0xffe096 : 0x74ecf8,
      emissiveHex: isGold ? 0xffaa3b : 0x26d4ea,
      textures,
      uniformsOut: propUniforms,
      phase: i * 0.22,
      scale: 0.92 + (i % 3) * 0.14,
      withRipple: true,
    });
    lotus.position.set(Math.cos(a) * (2.6 + (i % 2) * 1.4), 0.08, Math.sin(a) * (2.6 + (i % 2) * 1.4));
    antiquityGroup.add(lotus);
  }

  const oasisRim = new THREE.Mesh(new THREE.TorusGeometry(6.3, 0.24, 14, 56).rotateX(Math.PI / 2), sandstoneMat);
  oasisRim.position.y = 0.08;
  antiquityGroup.add(oasisRim);

  // Stepped Ziggurat Sanctuary (House of Clay & Starlight)
  const ziggurat = buildZigguratPavilion(sandstoneMat, lapisMat, brassMat, textures.art.reliefNormal);
  ziggurat.position.set(0, 0, -21.5);
  antiquityGroup.add(ziggurat);

  [-4.2, 4.2].forEach((cx, cIdx) => {
    const torchCandle = createCandleUnit({
      height: 0.34,
      brassMat,
      textures,
      uniformsOut: propUniforms,
      phase: cIdx * 1.9,
      scale: 1.5,
    });
    torchCandle.position.set(cx, 0.04, -10.8);
    antiquityGroup.add(torchCandle);
  });

  // 4 Carved Lapis-and-Gold Obelisks framing the Courtyard
  const obeliskShaftGeo = new THREE.CylinderGeometry(0.42, 0.72, 7.6, 4).rotateY(Math.PI / 4);
  [
    [-12.6, 9.2],
    [12.6, 9.2],
    [-14.2, -9.8],
    [14.2, -9.8],
  ].forEach(([ox, oz]) => {
    const og = new THREE.Group();
    og.position.set(ox, 0, oz);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.35, 1.1, 8), sandstoneMat);
    ped.position.y = 0.55;
    og.add(ped);
    const shaft = new THREE.Mesh(obeliskShaftGeo, sandstoneMat);
    shaft.position.y = 4.9;
    shaft.castShadow = true;
    og.add(shaft);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.88, 4).rotateY(Math.PI / 4), brassMat);
    cap.position.y = 9.14;
    og.add(cap);
    antiquityGroup.add(og);
  });

  const antLibW = buildAlexandriaMouseion(sandstoneMat, brassMat, textures, propUniforms);
  antLibW.position.set(-19.2, 0, -10.8);
  antLibW.rotation.y = Math.PI * 0.28;
  antiquityGroup.add(antLibW);

  const antLibE = buildVaticanApostolicLibrary(sandstoneMat, brassMat, textures, propUniforms);
  antLibE.position.set(19.2, 0, -10.8);
  antLibE.rotation.y = -Math.PI * 0.28;
  antiquityGroup.add(antLibE);

  // Oasis Date Palms around the Sumer & Khem oasis edge
  const palmFrondMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.art.leafPalmMap,
    alphaTest: 0.4,
    side: THREE.DoubleSide,
    roughness: 0.68,
  });
  addWindSwayShader(palmFrondMat, swayUniforms, 0.075);
  [
    [-9.5, 4.8],
    [9.5, 4.8],
    [-11.2, -5.2],
    [11.2, -5.2],
  ].forEach(([px, pz], pIdx) => {
    const pg = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.2 * (pIdx % 2 === 0 ? 1 : -1), 3.4, 0.15),
      new THREE.Vector3(0.45 * (pIdx % 2 === 0 ? 1 : -1), 6.4, 0.25),
    ]);
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.2, 10, false), tartariaStoneMat);
    trunk.castShadow = true;
    pg.add(trunk);
    const crownPt = curve.getPoint(1);
    for (let f = 0; f < 8; f++) {
      const fa = (f / 8) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 3.2), palmFrondMat);
      frond.position.set(crownPt.x + Math.cos(fa) * 1.15, crownPt.y + 0.15, crownPt.z + Math.sin(fa) * 1.15);
      frond.rotation.order = 'YXZ';
      frond.rotation.y = -fa + Math.PI / 2;
      frond.rotation.x = 1.05;
      pg.add(frond);
    }
    pg.position.set(px, 0, pz);
    antiquityGroup.add(pg);
  });

  const antDust = createDust(85, 32, 14, [0xffe096, 0x62d8e4], textures.glowSprite);
  antiquityGroup.add(antDust);
  dustClouds.push(antDust);

  // =========================================================================
  // 6B. BEYOND THE ICE RING — Glacial Wall Channel, HMS Resolution Ship & Byrd's Polar Airplane
  // =========================================================================
  const iceCoastalGround = new THREE.Mesh(
    new THREE.PlaneGeometry(680, 680).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({
      color: 0xd0e2c8,
      map: textures.groundMap,
      normalMap: textures.groundNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: textures.groundRoughness,
      roughness: 0.88,
    })
  );
  iceCoastalGround.position.y = -0.22;
  iceCoastalGround.receiveShadow = true;
  beyondIceGroup.add(iceCoastalGround);

  // Expansive Arctic-Emerald Water Harbor & Open Ice-Ring Strait
  const iceWater = createRealmWaterMaterial(0x3bb6cc, 0x0a324d, 0x7cb6db, 0xffe8c0, 0.94);
  waterUniforms.push(iceWater.uniforms);
  const iceBay = new THREE.Mesh(new THREE.RingGeometry(15.5, 92, 72).rotateX(-Math.PI / 2), iceWater.material);
  iceBay.position.y = -0.08;
  beyondIceGroup.add(iceBay);

  // Elevated Emerald Coastal Peninsula & Limestone Quay Platform
  const peninsula = new THREE.Mesh(
    new THREE.CylinderGeometry(16.2, 17.5, 0.44, 64),
    new THREE.MeshStandardMaterial({
      color: 0xc2d8b4,
      map: textures.groundMap,
      normalMap: textures.groundNormal,
      roughness: 0.84,
    })
  );
  peninsula.position.y = -0.18;
  peninsula.receiveShadow = true;
  beyondIceGroup.add(peninsula);

  const centralDais = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.8, 0.28, 48), pearlMarbleMat);
  centralDais.position.y = -0.08;
  centralDais.receiveShadow = true;
  beyondIceGroup.add(centralDais);

  const iceCompassRing = new THREE.Mesh(new THREE.TorusGeometry(8.2, 0.09, 12, 64).rotateX(Math.PI / 2), brassMat);
  iceCompassRing.position.y = 0.08;
  beyondIceGroup.add(iceCompassRing);

  // Towering Great Glacial Ice Wall Cliffs Ringing Horizon (Parted cleanly along North Channel)
  const iceWallMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6f8ff,
    emissive: 0x185c88,
    emissiveIntensity: 0.24,
    map: textures.glacialIceMap,
    normalMap: textures.glacialIceNormal,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughnessMap: textures.glacialIceRoughness,
    roughness: 0.22,
    metalness: 0.05,
    clearcoat: 0.82,
    clearcoatRoughness: 0.14,
  });
  const cliffCount = 28;
  for (let i = 0; i < cliffCount; i++) {
    const a = (i / cliffCount) * Math.PI * 2;
    // Leave wide majestic navigable North Channel opening (-PI/2 +/- 0.28 rad)
    const diffNorth = Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2));
    if (Math.abs(diffNorth) < 0.26) continue;

    const r = 58 + (i % 3) * 4.5;
    const h = 16 + ((i * 7) % 5) * 3.8;
    const w = 11 + (i % 3) * 2.5;
    const iceShape = new THREE.Shape();
    iceShape.moveTo(-w * 0.52, 0);
    iceShape.lineTo(-w * 0.42, h * 0.72);
    iceShape.lineTo(-w * 0.18, h * 0.96);
    iceShape.lineTo(w * 0.14, h);
    iceShape.lineTo(w * 0.45, h * 0.68);
    iceShape.lineTo(w * 0.52, 0);
    iceShape.closePath();

    const iceGeo = new THREE.ExtrudeGeometry(iceShape, {
      depth: 7.5,
      bevelEnabled: true,
      bevelSize: 0.55,
      bevelThickness: 0.55,
      bevelSegments: 2,
    });
    iceGeo.translate(0, 0, -3.75);
    const cliff = new THREE.Mesh(iceGeo, iceWallMat);
    cliff.position.set(Math.cos(a) * r, -0.4, Math.sin(a) * r);
    cliff.rotation.y = -a + Math.PI / 2;
    cliff.castShadow = true;
    cliff.receiveShadow = true;
    beyondIceGroup.add(cliff);
  }

  // Timber Harbor Material
  const woodDeckMat = new THREE.MeshStandardMaterial({
    color: 0xb88b5a,
    map: textures.woodPlankMap,
    normalMap: textures.woodPlankNormal,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughness: 0.78,
  });
  const darkHullMat = new THREE.MeshStandardMaterial({
    color: 0x3b2618,
    map: textures.woodPlankMap,
    normalMap: textures.woodPlankNormal,
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughness: 0.72,
  });
  const sailMat = new THREE.MeshPhysicalMaterial({
    color: 0xf6efdf,
    normalMap: textures.art.clothNormal,
    roughness: 0.72,
    sheen: 0.55,
    side: THREE.DoubleSide,
  });

  // Timber Quay Pier connecting Captain Cook's shore station toward HMS Resolution
  const pierGroup = new THREE.Group();
  const pierShape = new THREE.Shape();
  pierShape.moveTo(-1.8, -4.6);
  pierShape.lineTo(1.8, -4.6);
  pierShape.lineTo(1.8, 4.6);
  pierShape.lineTo(-1.8, 4.6);
  pierShape.closePath();
  const pierGeo = new THREE.ExtrudeGeometry(pierShape, { depth: 0.24, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.04 });
  pierGeo.rotateX(Math.PI / 2);
  const pierDeck = new THREE.Mesh(pierGeo, woodDeckMat);
  pierDeck.position.set(-9.4, 0.34, 3.8);
  pierDeck.rotation.y = 1.25;
  pierDeck.castShadow = true;
  pierDeck.receiveShadow = true;
  pierGroup.add(pierDeck);
  for (let p = 0; p < 6; p++) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.35, 12), darkHullMat);
    post.position.set(-7.6 - p * 1.15, 0.32, 4.35 - p * 0.38);
    pierGroup.add(post);
  }
  beyondIceGroup.add(pierGroup);

  // CAPTAIN JAMES COOK'S 3-MASTED WOODEN EXPEDITION SHIP (HMS RESOLUTION)
  const shipGroup = new THREE.Group();
  shipGroup.position.set(-15.6, 0.1, 1.4);
  shipGroup.rotation.y = 0.42;

  const hullShape = new THREE.Shape();
  hullShape.moveTo(0, -6.2); // Pointed Bow
  hullShape.bezierCurveTo(1.8, -4.0, 2.2, -0.5, 2.0, 4.2);
  hullShape.lineTo(1.45, 5.4); // Stern
  hullShape.lineTo(-1.45, 5.4);
  hullShape.lineTo(-2.0, 4.2);
  hullShape.bezierCurveTo(-2.2, -0.5, -1.8, -4.0, 0, -6.2);
  hullShape.closePath();

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 1.95,
    bevelEnabled: true,
    bevelSize: 0.32,
    bevelThickness: 0.38,
    bevelSegments: 3,
  });
  hullGeo.rotateX(Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, darkHullMat);
  hull.position.y = 1.75;
  hull.castShadow = true;
  hull.receiveShadow = true;
  shipGroup.add(hull);

  // Main Timber Deck & Raised Aft Quarterdeck
  const deckGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.12, bevelEnabled: false });
  deckGeo.rotateX(Math.PI / 2);
  const mainDeck = new THREE.Mesh(deckGeo, woodDeckMat);
  mainDeck.scale.set(0.92, 1, 0.94);
  mainDeck.position.y = 1.92;
  shipGroup.add(mainDeck);

  // Brass Rail Trim & Stern Lantern Cabin
  const sternLantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 1), new THREE.MeshBasicMaterial({ color: 0xffe494 }));
  sternLantern.position.set(0, 3.1, 5.3);
  shipGroup.add(sternLantern);

  // Bowsprit jutting cleanly forward
  const bowsprit = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.13, 4.4, 12), woodDeckMat);
  bowsprit.rotation.x = Math.PI / 2 - 0.28;
  bowsprit.position.set(0, 2.65, -7.4);
  shipGroup.add(bowsprit);

  // 3 Tall Rigged Masts + Yardarms + Curved Billowing Sails
  [
    { z: -2.8, h: 7.4, sailW: 2.8 },
    { z: 0.3, h: 8.8, sailW: 3.4 },
    { z: 3.3, h: 6.8, sailW: 2.5 },
  ].forEach((m) => {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.13, m.h, 14), woodDeckMat);
    mast.position.set(0, 1.85 + m.h / 2, m.z);
    mast.castShadow = true;
    shipGroup.add(mast);

    [m.h * 0.48, m.h * 0.78].forEach((yh, sIdx) => {
      const w = m.sailW * (sIdx === 0 ? 1.0 : 0.76);
      const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, w + 0.5, 10).rotateZ(Math.PI / 2), woodDeckMat);
      yard.position.set(0, 1.85 + yh, m.z - 0.12);
      shipGroup.add(yard);

      // Billowing Curved Sail Cylinder Arc
      const sailGeo = new THREE.CylinderGeometry(1.4, 1.4, yh * 0.36, 16, 1, true, -0.58, 1.16);
      sailGeo.scale(w / 1.5, 1, 0.45);
      const sail = new THREE.Mesh(sailGeo, sailMat);
      sail.position.set(0, 1.85 + yh - yh * 0.2, m.z + 0.38);
      sail.castShadow = true;
      shipGroup.add(sail);
    });
  });
  beyondIceGroup.add(shipGroup);

  // ADMIRAL RICHARD E. BYRD'S SILVER TWIN-ENGINE POLAR EXPEDITION AIRPLANE
  const runwayStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 22).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x9aa6ab, map: textures.limestoneMap, roughness: 0.76 })
  );
  runwayStrip.position.set(13.2, -0.02, 1.0);
  runwayStrip.rotation.y = -0.35;
  runwayStrip.receiveShadow = true;
  beyondIceGroup.add(runwayStrip);

  const planeGroup = new THREE.Group();
  planeGroup.position.set(13.2, 0.95, 4.4);
  planeGroup.rotation.y = -0.72;

  const aluminumMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0e8ee,
    metalness: 0.88,
    roughness: 0.22,
    clearcoat: 0.55,
  });
  const expeditionOrangeMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9582e,
    roughness: 0.32,
    metalness: 0.18,
    clearcoat: 0.65,
  });
  const canopyGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x8be2f2,
    roughness: 0.08,
    metalness: 0.2,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.78,
  });

  // Tapered Streamlined Fuselage via LatheGeometry (aligned along Z axis)
  const fusePts = [
    new THREE.Vector2(0.001, -3.2),
    new THREE.Vector2(0.38, -2.95),
    new THREE.Vector2(0.62, -2.1),
    new THREE.Vector2(0.68, -0.6),
    new THREE.Vector2(0.56, 1.4),
    new THREE.Vector2(0.32, 3.1),
    new THREE.Vector2(0.001, 3.65),
  ];
  const fuseGeo = new THREE.LatheGeometry(fusePts, 28);
  fuseGeo.rotateX(Math.PI / 2);
  const fuselage = new THREE.Mesh(fuseGeo, aluminumMat);
  fuselage.scale.set(0.92, 1.06, 1);
  fuselage.castShadow = true;
  planeGroup.add(fuselage);

  // Orange Polar Expedition Tail & Nose Stripes
  const noseCone = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.65, 24).rotateX(-Math.PI / 2), expeditionOrangeMat);
  noseCone.position.set(0, 0, -3.15);
  planeGroup.add(noseCone);

  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.46, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), canopyGlassMat);
  canopy.scale.set(0.92, 0.75, 1.85);
  canopy.position.set(0, 0.54, -1.35);
  planeGroup.add(canopy);

  // High Swept Monoplane Wing
  const wingShape = new THREE.Shape();
  wingShape.moveTo(-5.8, -0.35);
  wingShape.lineTo(5.8, -0.35);
  wingShape.lineTo(5.1, 0.95);
  wingShape.lineTo(-5.1, 0.95);
  wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.16, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04 });
  wingGeo.rotateX(Math.PI / 2);
  const wing = new THREE.Mesh(wingGeo, aluminumMat);
  wing.position.set(0, 0.56, -0.35);
  wing.castShadow = true;
  planeGroup.add(wing);

  // Orange Expedition Wingtips
  [-5.35, 5.35].forEach((wx) => {
    const tip = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.9, 8, 12).rotateX(Math.PI / 2), expeditionOrangeMat);
    tip.position.set(wx, 0.52, -0.05);
    planeGroup.add(tip);
  });

  // Tailplane & Vertical Stabilizer Fin
  const hTail = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.1, 12).rotateZ(Math.PI / 2), expeditionOrangeMat);
  hTail.scale.set(1, 0.35, 2.2);
  hTail.position.set(0, 0.22, 3.1);
  planeGroup.add(hTail);

  const vFinShape = new THREE.Shape();
  vFinShape.moveTo(0, 0);
  vFinShape.lineTo(1.15, 0);
  vFinShape.lineTo(0.82, 1.45);
  vFinShape.lineTo(0.25, 1.45);
  vFinShape.closePath();
  const vFinGeo = new THREE.ExtrudeGeometry(vFinShape, { depth: 0.08, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02 });
  vFinGeo.rotateY(Math.PI / 2);
  const vFin = new THREE.Mesh(vFinGeo, expeditionOrangeMat);
  vFin.position.set(-0.04, 0.2, 2.35);
  planeGroup.add(vFin);

  // Twin Wing-Mounted Engine Nacelles + 3-Blade Spinning Propellers + Ski Landing Gear
  const bladeGeo = new THREE.CylinderGeometry(0.035, 0.055, 1.15, 8);
  [-2.05, 2.05].forEach((ex) => {
    const nac = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 1.35, 18).rotateX(Math.PI / 2), aluminumMat);
    nac.position.set(ex, 0.42, -0.88);
    nac.castShadow = true;
    planeGroup.add(nac);

    const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.32, 16).rotateX(-Math.PI / 2), brassMat);
    spinner.position.set(ex, 0.42, -1.68);
    planeGroup.add(spinner);

    // 3-Blade Propeller Hub (rotated live in engine.ts!)
    const propHub = new THREE.Group();
    propHub.position.set(ex, 0.42, -1.62);
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(bladeGeo, darkHullMat);
      blade.rotation.z = (b / 3) * Math.PI * 2;
      blade.position.set(Math.sin(-blade.rotation.z) * 0.45, Math.cos(blade.rotation.z) * 0.45, 0);
      propHub.add(blade);
    }
    planeGroup.add(propHub);
    propellers.push(propHub);

    // Polar Landing Skis & Struts
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.85, 8), darkHullMat);
    strut.position.set(ex * 0.48, -0.45, -0.95);
    planeGroup.add(strut);
    const ski = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 2.1, 8, 12).rotateX(Math.PI / 2), darkHullMat);
    ski.scale.set(1.6, 0.42, 1);
    ski.position.set(ex * 0.48, -0.86, -1.05);
    planeGroup.add(ski);
  });
  beyondIceGroup.add(planeGroup);
  // AREA 15 — an explicitly human-operated research compound in the outer lands.
  // This is a fictional investigation site: hangars, test bays, records rooms and
  // radar equipment; no extraterrestrial props or non-human inhabitants.
  const area15 = new THREE.Group();
  area15.position.set(22.0, 0.02, -16.0);
  area15.rotation.y = -0.18;
  const facilityConcrete = new THREE.MeshStandardMaterial({
    color: 0x858b89, map: textures.travertineMap, normalMap: textures.travertineNormal,
    normalScale: new THREE.Vector2(0.35, 0.35), roughness: 0.88,
  });
  const facilitySteel = new THREE.MeshStandardMaterial({ color: 0x38434a, metalness: 0.72, roughness: 0.42 });
  const facilityPaint = new THREE.MeshStandardMaterial({ color: 0xb8c0bd, metalness: 0.48, roughness: 0.48 });
  const warningPaint = new THREE.MeshStandardMaterial({ color: 0xc56a37, metalness: 0.24, roughness: 0.62 });
  const darkGlass = new THREE.MeshPhysicalMaterial({ color: 0x1b313b, metalness: 0.28, roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.86 });
  const asphalt = new THREE.MeshStandardMaterial({ color: 0x343a3c, roughness: 0.96 });
  const compoundPad = new THREE.Mesh(new THREE.BoxGeometry(32, 0.28, 27), facilityConcrete);
  compoundPad.position.set(0, 0.02, 0);
  compoundPad.receiveShadow = true;
  area15.add(compoundPad);

  // Access road with painted centre and edge markings.
  const accessRoad = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 27).rotateX(-Math.PI / 2), asphalt);
  accessRoad.position.set(-19, 0.19, 2);
  area15.add(accessRoad);
  for (let mark = 0; mark < 9; mark++) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.018, 1.35), facilityPaint);
    dash.position.set(-19, 0.205, -10 + mark * 2.8);
    area15.add(dash);
  }

  // Three aircraft research hangars with curved metal roofs, segmented doors,
  // clerestory windows and service bays.
  for (let h = 0; h < 3; h++) {
    const x = -9.2 + h * 9.2;
    const hangar = new THREE.Group();
    hangar.position.set(x, 0.18, -4.2);
    const shell = new THREE.Mesh(new THREE.BoxGeometry(7.8, 4.9, 10.8), facilitySteel);
    shell.position.y = 2.45;
    shell.castShadow = true;
    shell.receiveShadow = true;
    hangar.add(shell);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(3.9, 3.9, 10.95, 24, 1, true, 0, Math.PI), facilityPaint);
    roof.rotation.x = Math.PI / 2;
    roof.position.y = 4.85;
    roof.scale.set(1, 1, 1);
    roof.castShadow = true;
    hangar.add(roof);
    const door = new THREE.Mesh(new THREE.BoxGeometry(6.7, 4.15, 0.16), darkGlass);
    door.position.set(0, 2.15, 5.48);
    hangar.add(door);
    for (let slat = 0; slat < 9; slat++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(6.72, 0.055, 0.08), facilityPaint);
      rib.position.set(0, 0.3 + slat * 0.45, 5.59);
      hangar.add(rib);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(7.9, 0.28, 0.3), warningPaint);
    lintel.position.set(0, 4.95, 5.55);
    hangar.add(lintel);
    const sideWindow = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 7.4), darkGlass);
    sideWindow.position.set(3.94, 3.55, -0.3);
    hangar.add(sideWindow);
    area15.add(hangar);
  }

  // Operations tower: reinforced base, glazed control room, antenna mast and dishes.
  const tower = new THREE.Group();
  tower.position.set(14.0, 0.18, 6.0);
  const towerBase = new THREE.Mesh(new THREE.BoxGeometry(4.6, 7.6, 4.6), facilityConcrete);
  towerBase.position.y = 3.8;
  towerBase.castShadow = true;
  tower.add(towerBase);
  const controlRoom = new THREE.Mesh(new THREE.BoxGeometry(5.8, 2.25, 5.8), darkGlass);
  controlRoom.position.y = 8.65;
  tower.add(controlRoom);
  const controlRoof = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.32, 6.2), facilitySteel);
  controlRoof.position.y = 9.94;
  tower.add(controlRoof);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.12, 5.8, 12), facilitySteel);
  mast.position.y = 12.9;
  tower.add(mast);
  for (let a = 0; a < 3; a++) {
    const dish = new THREE.Mesh(new THREE.SphereGeometry(1.05, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), facilityPaint);
    dish.position.set(-2.7 + a * 2.7, 11.0 + (a % 2) * 0.8, 0);
    dish.rotation.z = -0.55;
    tower.add(dish);
    const support = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.4, 8), facilitySteel);
    support.position.copy(dish.position);
    support.position.y -= 0.55;
    tower.add(support);
  }
  area15.add(tower);

  // Perimeter fence with concrete plinths, steel uprights, warning panels and gates.
  const fenceMat = new THREE.MeshStandardMaterial({ color: 0x667276, metalness: 0.78, roughness: 0.52 });
  const postGeo = new THREE.BoxGeometry(0.12, 2.25, 0.12);
  const postCount = 50;
  const fencePosts = new THREE.InstancedMesh(postGeo, fenceMat, postCount);
  const fenceDummy = new THREE.Object3D();
  let postIndex = 0;
  const fenceLines: Array<{x:number;z:number;dx:number;dz:number;count:number}> = [
    {x:-16,z:-13,dx:1,dz:0,count:17},
    {x:-16,z:13,dx:1,dz:0,count:17},
    {x:-16,z:-13,dx:0,dz:1,count:8},
    {x:16,z:-13,dx:0,dz:1,count:8},
  ];
  fenceLines.forEach((line) => {
    for (let p = 0; p < line.count; p++) {
      fenceDummy.position.set(line.x + line.dx * p * 2, 1.22, line.z + line.dz * p * 2);
      fenceDummy.updateMatrix();
      fencePosts.setMatrixAt(postIndex++, fenceDummy.matrix);
    }
  });
  fencePosts.count = postIndex;
  fencePosts.instanceMatrix.needsUpdate = true;
  area15.add(fencePosts);
  for (const z of [-13, 13]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(32, 0.075, 0.075), fenceMat);
    rail.position.set(0, 1.75, z);
    area15.add(rail);
    const lowerRail = new THREE.Mesh(new THREE.BoxGeometry(32, 0.075, 0.075), fenceMat);
    lowerRail.position.set(0, 0.62, z);
    area15.add(lowerRail);
  }
  const gate = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.35, 0.18), facilitySteel);
  gate.position.set(-16, 1.2, 0);
  area15.add(gate);
  const gateSign = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.72, 0.18), warningPaint);
  gateSign.position.set(-16, 2.95, 0);
  area15.add(gateSign);

  // Floodlights, camera poles and a restrained red perimeter beacon.
  for (let p = 0; p < 4; p++) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 5.2, 10), facilitySteel);
    pole.position.set(p % 2 ? 15.4 : -15.4, 2.8, p < 2 ? -11.8 : 11.8);
    area15.add(pole);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.22, 0.42), new THREE.MeshBasicMaterial({ color: 0xffe2ae }));
    lamp.position.set(pole.position.x, 5.45, pole.position.z);
    area15.add(lamp);
    const camera = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, 0.38), facilitySteel);
    camera.position.set(pole.position.x * 0.98, 4.8, pole.position.z + 0.3);
    area15.add(camera);
  }
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), new THREE.MeshBasicMaterial({ color: 0xe34d3e }));
  beacon.position.set(14, 11.1, 6);
  area15.add(beacon);

  const facilitySign = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.82, 0.18), facilitySteel);
  facilitySign.position.set(0, 0.72, 13.5);
  area15.add(facilitySign);
  const signStripe = new THREE.Mesh(new THREE.BoxGeometry(5.45, 0.09, 0.2), warningPaint);
  signStripe.position.set(0, 0.38, 13.5);
  area15.add(signStripe);

  beyondIceGroup.add(area15);


  // Vault of Uncharted Lands Library Pavilions
  const iceLibW = buildMassiveLibraryPavilion(pearlMarbleMat, brassMat, 0x7be8f8, 7.8, 6.4, textures, propUniforms, true);
  iceLibW.position.set(-19.4, 0, -13.6);
  iceLibW.rotation.y = Math.PI * 0.28;
  beyondIceGroup.add(iceLibW);

  const iceLibE = buildMassiveLibraryPavilion(pearlMarbleMat, brassMat, 0xf7cf74, 7.8, 6.4, textures, propUniforms, false);
  iceLibE.position.set(19.4, 0, -13.6);
  iceLibE.rotation.y = -Math.PI * 0.28;
  beyondIceGroup.add(iceLibE);

  // Rigging shroud lines on Captain Cook's ship
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x3b2c1d, roughness: 0.9 });
  [
    { z: -2.8, h: 7.4 },
    { z: 0.3, h: 8.8 },
    { z: 3.3, h: 6.8 },
  ].forEach((m) => {
    [-1.4, 1.4].forEach((rx) => {
      const stay = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, m.h * 0.96, 6), ropeMat);
      stay.position.set(rx * 0.5, 1.85 + m.h * 0.45, m.z);
      stay.rotation.z = rx * 0.16;
      shipGroup.add(stay);
    });
  });

  // Warm cabin windows along Byrd's polar aircraft fuselage
  for (let w = 0; w < 3; w++) {
    [-0.56, 0.56].forEach((wx) => {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.18), canopyGlassMat);
      win.position.set(wx, 0.12, -0.5 + w * 0.52);
      win.rotation.y = wx > 0 ? Math.PI / 2 : -Math.PI / 2;
      planeGroup.add(win);
    });
  }

  addGrassMeadowPatch(beyondIceGroup, textures, swayUniforms, 8.6, 15.6, 140, 0xcbe8c8);

  const iceDust = createDust(80, 32, 14, [0x92f2fa, 0xffe4a0], textures.glowSprite);
  beyondIceGroup.add(iceDust);
  dustClouds.push(iceDust);

  // =========================================================================
  // 7. PLACE LECTERNS, WALL MURALS / TREASURES, AND INTERACTIVE TECH STATIONS
  // =========================================================================
  const matForRealm: Record<RealmLayer, THREE.Material> = {
    surface: tartariaStoneMat,
    hidden: tartariaStoneMat,
    beyondIce: pearlMarbleMat,
    atlantis: pearlMarbleMat,
    tartaria: tartariaStoneMat,
    lemuria: lemuriaAlabasterMat,
    shaolin: shaolinStoneMat,
    antiquity: sandstoneMat,
  };

  LIBRARY_LECTERNS.forEach((def, idx) => {
    const lVis = createLibraryLectern(def, matForRealm[def.realm], brassMat, textures, idx * 1.3);
    lecterns.push(lVis);
    if (def.realm === 'surface') surfaceLibraryGroup.add(lVis.group);
    else if (def.realm === 'beyondIce') beyondIceGroup.add(lVis.group);
    else if (def.realm === 'atlantis') atlantisGroup.add(lVis.group);
    else if (def.realm === 'tartaria') tartariaGroup.add(lVis.group);
    else if (def.realm === 'lemuria') lemuriaGroup.add(lVis.group);
    else if (def.realm === 'shaolin') shaolinGroup.add(lVis.group);
    else if (def.realm === 'antiquity') antiquityGroup.add(lVis.group);
  });

  ARTIFACTS.forEach((def, idx) => {
    const artVis = createArtifactVisual(def, matForRealm[def.realm], brassMat, textures, idx * 1.15);
    artifacts.push(artVis);
    artifactsByRealm[def.realm].add(artVis.group);
  });
  beyondIceGroup.add(artifactsByRealm.beyondIce);
  atlantisGroup.add(artifactsByRealm.atlantis);
  tartariaGroup.add(artifactsByRealm.tartaria);
  lemuriaGroup.add(artifactsByRealm.lemuria);
  shaolinGroup.add(artifactsByRealm.shaolin);
  antiquityGroup.add(artifactsByRealm.antiquity);

  TECH_STATIONS.forEach((def) => {
    const techVis = createTechStationVisual(def, matForRealm[def.realm], brassMat, textures);
    techStations.push(techVis);
    techByRealm[def.realm].add(techVis.group);
  });
  beyondIceGroup.add(techByRealm.beyondIce);
  atlantisGroup.add(techByRealm.atlantis);
  tartariaGroup.add(techByRealm.tartaria);
  lemuriaGroup.add(techByRealm.lemuria);
  shaolinGroup.add(techByRealm.shaolin);
  antiquityGroup.add(techByRealm.antiquity);

  beyondIceGroup.visible = false;
  atlantisGroup.visible = false;
  tartariaGroup.visible = false;
  lemuriaGroup.visible = false;
  shaolinGroup.visible = false;
  antiquityGroup.visible = false;

  const dispose = () => {
    const seenGeo = new Set<THREE.BufferGeometry>();
    const seenMat = new Set<THREE.Material>();
    [beyondIceGroup, atlantisGroup, tartariaGroup, lemuriaGroup, shaolinGroup, antiquityGroup, surfaceLibraryGroup].forEach((grp) => {
      grp.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) seenGeo.add(mesh.geometry);
        const m = mesh.material;
        if (m) {
          if (Array.isArray(m)) m.forEach((mm) => seenMat.add(mm));
          else seenMat.add(m);
        }
      });
    });
    seenGeo.forEach((g) => g.dispose());
    seenMat.forEach((m) => m.dispose());
  };

  return {
    beyondIceGroup,
    atlantisGroup,
    tartariaGroup,
    lemuriaGroup,
    shaolinGroup,
    antiquityGroup,
    surfaceLibraryGroup,
    lecterns,
    artifacts,
    techStations,
    artifactsByRealm,
    techByRealm,
    waterUniforms,
    swayUniforms,
    propUniforms,
    dustClouds,
    floatingOrbs,
    propellers,
    dispose,
  };
}
