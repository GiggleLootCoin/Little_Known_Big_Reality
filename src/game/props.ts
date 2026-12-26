import * as THREE from 'three';
import { ProceduralTexturePack } from './textures';

export interface AnimatedPropUniforms {
  uTime: { value: number };
}

export function createBeeswaxFlameMaterial(phase = 0): {
  material: THREE.ShaderMaterial;
  uniforms: AnimatedPropUniforms;
} {
  const uniforms = { uTime: { value: 0 }, uPhase: { value: phase } };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float uTime;
      uniform float uPhase;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float tip = smoothstep(0.15, 1.0, uv.y);
        p.x += sin(uTime * 6.4 + uPhase + uv.y * 4.5) * 0.016 * tip;
        p.z += cos(uTime * 5.2 + uPhase * 1.3 + uv.y * 3.8) * 0.012 * tip;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uPhase;
      varying vec2 vUv;
      void main() {
        vec2 c = vec2((vUv.x - 0.5) * 2.0, vUv.y);
        float widthAtY = mix(0.62, 0.06, pow(vUv.y, 1.25));
        float dist = abs(c.x) / max(widthAtY, 0.02);
        float body = smoothstep(1.0, 0.12, dist) * smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
        float flicker = 0.88 + 0.12 * sin(uTime * 11.0 + uPhase * 3.1) * cos(uTime * 7.3 + uPhase);
        vec3 core = vec3(1.0, 0.98, 0.85);
        vec3 mid = vec3(1.0, 0.74, 0.24);
        vec3 edge = vec3(1.0, 0.42, 0.08);
        vec3 col = mix(edge, mid, smoothstep(0.15, 0.55, body));
        col = mix(col, core, smoothstep(0.55, 0.92, body) * (1.0 - vUv.y * 0.45));
        gl_FragColor = vec4(col * 1.65 * flicker, clamp(body * 0.96, 0.0, 1.0));
      }
    `,
  });
  return { material, uniforms: { uTime: uniforms.uTime } };
}

export function createSteamWispMaterial(phase = 0): {
  material: THREE.ShaderMaterial;
  uniforms: AnimatedPropUniforms;
} {
  const uniforms = { uTime: { value: 0 }, uPhase: { value: phase } };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float uTime;
      uniform float uPhase;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        p.x += sin(uTime * 1.45 + uPhase + uv.y * 6.0) * 0.055 * uv.y;
        p.z += cos(uTime * 1.15 + uPhase + uv.y * 5.0) * 0.04 * uv.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uPhase;
      varying vec2 vUv;
      void main() {
        float w1 = sin(vUv.y * 10.0 - uTime * 2.2 + uPhase) * 0.22;
        float dist = abs((vUv.x - 0.5) * 2.0 + w1);
        float ribbon = smoothstep(0.58, 0.05, dist);
        float vert = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
        float alpha = ribbon * vert * 0.34;
        gl_FragColor = vec4(vec3(0.95, 0.92, 0.86), alpha);
      }
    `,
  });
  return { material, uniforms: { uTime: uniforms.uTime } };
}

export function createCandleUnit(options: {
  height: number;
  brassMat: THREE.Material;
  textures: ProceduralTexturePack;
  uniformsOut: AnimatedPropUniforms[];
  phase?: number;
  addPointLight?: boolean;
  lightIntensity?: number;
  lightDistance?: number;
  scale?: number;
}): THREE.Group {
  const {
    height,
    brassMat,
    textures,
    uniformsOut,
    phase = 0,
    addPointLight = false,
    lightIntensity = 5.5,
    lightDistance = 11,
    scale = 1,
  } = options;

  const g = new THREE.Group();

  // Turned brass candlestick saucer + pedestal base
  const holderGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.095, 0),
      new THREE.Vector2(0.088, 0.018),
      new THREE.Vector2(0.032, 0.035),
      new THREE.Vector2(0.024, 0.09),
      new THREE.Vector2(0.068, 0.12),
      new THREE.Vector2(0.072, 0.135),
      new THREE.Vector2(0.001, 0.135),
    ],
    18
  );
  const holder = new THREE.Mesh(holderGeo, brassMat);
  g.add(holder);

  const waxMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4e3bd,
    roughness: 0.42,
    clearcoat: 0.25,
    sheen: 0.35,
    sheenColor: new THREE.Color(0xffdba0),
    emissive: 0xffa63d,
    emissiveIntensity: 0.18,
  });

  const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.038, height, 14), waxMat);
  wax.position.y = 0.13 + height * 0.5;
  g.add(wax);

  // Subtle melted beeswax drip beads running down side
  for (let d = 0; d < 3; d++) {
    const da = d * 2.1 + phase;
    const dripLen = height * (0.28 + (d % 2) * 0.18);
    const drip = new THREE.Mesh(new THREE.CapsuleGeometry(0.007, dripLen, 4, 6), waxMat);
    drip.position.set(
      Math.cos(da) * 0.034,
      0.13 + height - dripLen * 0.52,
      Math.sin(da) * 0.034
    );
    g.add(drip);
  }

  const wick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0025, 0.003, 0.024, 6),
    new THREE.MeshBasicMaterial({ color: 0x1e140c })
  );
  wick.position.y = 0.13 + height + 0.01;
  g.add(wick);

  const flame = createBeeswaxFlameMaterial(phase);
  uniformsOut.push(flame.uniforms);
  const flameGeo = new THREE.PlaneGeometry(0.068, 0.145, 4, 8);
  flameGeo.translate(0, 0.072, 0);
  const fA = new THREE.Mesh(flameGeo, flame.material);
  fA.position.y = 0.13 + height + 0.008;
  fA.renderOrder = 4;
  const fB = new THREE.Mesh(flameGeo, flame.material);
  fB.position.y = 0.13 + height + 0.008;
  fB.rotation.y = Math.PI * 0.5;
  fB.renderOrder = 4;
  g.add(fA, fB);

  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.glowSprite,
      color: 0xffb84d,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  glow.position.y = 0.13 + height + 0.075;
  glow.scale.set(0.45, 0.45, 1);
  g.add(glow);

  if (addPointLight) {
    const pt = new THREE.PointLight(0xffa43d, lightIntensity, lightDistance, 1.75);
    pt.position.y = 0.13 + height + 0.14;
    g.add(pt);
  }

  g.scale.setScalar(scale);
  return g;
}

export function createScholarlyDeskEnsemble(options: {
  textures: ProceduralTexturePack;
  brassMat: THREE.Material;
  uniformsOut: AnimatedPropUniforms[];
  withLight?: boolean;
}): THREE.Group {
  const { textures, brassMat, uniformsOut, withLight = true } = options;
  const g = new THREE.Group();

  const walnutMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.walnutWoodMap,
    normalMap: textures.walnutWoodNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: textures.walnutWoodRoughness,
    roughness: 0.46,
    metalness: 0.06,
  });

  // Heavy Carved Walnut Table Top with beveled edges
  const topShape = new THREE.Shape();
  topShape.moveTo(-1.12, -0.58);
  topShape.lineTo(1.12, -0.58);
  topShape.lineTo(1.12, 0.58);
  topShape.lineTo(-1.12, 0.58);
  topShape.closePath();

  const topGeo = new THREE.ExtrudeGeometry(topShape, {
    depth: 0.07,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.03,
    bevelSegments: 3,
  });
  topGeo.rotateX(Math.PI / 2);
  const top = new THREE.Mesh(topGeo, walnutMat);
  top.position.y = 0.86;
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  const apron = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.12, 0.98), walnutMat);
  apron.position.y = 0.75;
  apron.castShadow = true;
  g.add(apron);

  // 4 Lathe-Turned Baluster Legs
  const legGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.07, 0),
      new THREE.Vector2(0.048, 0.12),
      new THREE.Vector2(0.078, 0.34),
      new THREE.Vector2(0.052, 0.56),
      new THREE.Vector2(0.074, 0.74),
      new THREE.Vector2(0.001, 0.74),
    ],
    18
  );
  [
    [-0.92, -0.42],
    [0.92, -0.42],
    [-0.92, 0.42],
    [0.92, 0.42],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, walnutMat);
    leg.position.set(lx, 0, lz);
    leg.castShadow = true;
    g.add(leg);
  });

  // Centerpiece Open Illuminated Manuscript Tome (curved parchment pages!)
  const bookG = new THREE.Group();
  bookG.position.set(0, 0.89, 0.1);
  const leatherCover = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.025, 0.48),
    new THREE.MeshStandardMaterial({ color: 0x451b14, roughness: 0.72 })
  );
  bookG.add(leatherCover);

  // Gently arched open manuscript spread
  const pageGeo = new THREE.PlaneGeometry(0.62, 0.42, 24, 2);
  const pp = pageGeo.attributes.position;
  for (let i = 0; i < pp.count; i++) {
    const x = pp.getX(i);
    const nx = x / 0.31; // -1..1
    const arch = Math.sin(Math.abs(nx) * Math.PI) * 0.028 + (1 - Math.abs(nx)) * -0.008;
    pp.setZ(i, arch);
  }
  pageGeo.computeVertexNormals();
  pageGeo.rotateX(-Math.PI / 2);
  const pageMat = new THREE.MeshStandardMaterial({
    map: textures.art.manuscriptPageMap,
    roughness: 0.74,
    emissive: 0x3b2610,
    emissiveIntensity: 0.14,
  });
  const pages = new THREE.Mesh(pageGeo, pageMat);
  pages.position.y = 0.024;
  bookG.add(pages);
  g.add(bookG);

  // Brass-Rimmed Magnifying Lens resting diagonally across manuscript
  const magG = new THREE.Group();
  magG.position.set(0.22, 0.94, 0.18);
  magG.rotation.set(0.18, -0.55, 0.05);
  const magRim = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.01, 10, 32).rotateX(Math.PI / 2), brassMat);
  magG.add(magRim);
  const magGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.078, 0.078, 0.008, 24),
    new THREE.MeshPhysicalMaterial({
      color: 0xdff5ff,
      roughness: 0.04,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.48,
    })
  );
  magG.add(magGlass);
  const magHandle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.011, 0.014, 0.18, 10).rotateX(Math.PI / 2),
    walnutMat
  );
  magHandle.position.z = 0.16;
  magG.add(magHandle);
  g.add(magG);

  // Articulated Brass Armillary Sphere on right side of desk
  const armG = new THREE.Group();
  armG.position.set(0.68, 0.89, -0.05);
  const armFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.11, 0.12, 20), brassMat);
  armFoot.position.y = 0.06;
  armG.add(armFoot);
  const armCenter = new THREE.Vector3(0, 0.34, 0);
  [
    [0.2, 0, 0.3, 0],
    [0.17, 0.8, 0, 0.6],
    [0.14, 0.3, 1.1, 0.2],
  ].forEach(([rad, rx, ry, rz]) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.011, 10, 40), brassMat);
    ring.position.copy(armCenter);
    ring.rotation.set(rx, ry, rz);
    armG.add(ring);
  });
  const armOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 18, 16),
    new THREE.MeshPhysicalMaterial({
      color: 0x7be6f4,
      emissive: 0x3ec6d8,
      emissiveIntensity: 0.42,
      roughness: 0.1,
      clearcoat: 1.0,
    })
  );
  armOrb.position.copy(armCenter);
  armG.add(armOrb);
  g.add(armG);

  // Engraved Brass Astrolabe standing on left side
  const astG = new THREE.Group();
  astG.position.set(-0.56, 0.89, -0.1);
  astG.rotation.y = 0.42;
  const astStand = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.04, 18), brassMat);
  astStand.position.y = 0.02;
  astG.add(astStand);
  const astDisk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.018, 32).rotateX(Math.PI / 2), brassMat);
  astDisk.position.y = 0.21;
  astDisk.rotation.x = -0.18;
  astG.add(astDisk);
  const astRing = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.012, 10, 36), brassMat);
  astRing.position.y = 0.21;
  astRing.rotation.x = -0.18;
  astG.add(astRing);
  g.add(astG);

  // Iridescent Crystal Prism catching candlelight
  const prism = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.065, 0.18, 3).rotateZ(Math.PI / 2),
    new THREE.MeshPhysicalMaterial({
      color: 0xe6f8ff,
      roughness: 0.05,
      metalness: 0.08,
      clearcoat: 1.0,
      iridescence: 1.0,
      transparent: true,
      opacity: 0.78,
    })
  );
  prism.position.set(-0.34, 0.93, 0.22);
  prism.rotation.y = 0.55;
  g.add(prism);

  // Inkwell & Curved Feather Quill
  const inkwell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.042, 0.06, 14),
    new THREE.MeshPhysicalMaterial({ color: 0x1e2630, roughness: 0.22, clearcoat: 0.8 })
  );
  inkwell.position.set(0.42, 0.92, -0.18);
  g.add(inkwell);
  const quill = new THREE.Mesh(
    new THREE.ConeGeometry(0.018, 0.28, 6),
    new THREE.MeshStandardMaterial({ color: 0xf4ecd8, roughness: 0.58 })
  );
  quill.position.set(0.45, 1.04, -0.18);
  quill.rotation.set(0.18, 0, -0.35);
  g.add(quill);

  // Warm Ceramic Mug with Animated Rising Steam Ribbon
  const mug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.054, 0.046, 0.11, 16),
    new THREE.MeshStandardMaterial({ color: 0xc2b298, roughness: 0.55 })
  );
  mug.position.set(-0.18, 0.94, -0.26);
  g.add(mug);

  const steam = createSteamWispMaterial(0.4);
  uniformsOut.push(steam.uniforms);
  const steamGeo = new THREE.PlaneGeometry(0.18, 0.48, 4, 12);
  steamGeo.translate(0, 0.24, 0);
  const sA = new THREE.Mesh(steamGeo, steam.material);
  sA.position.set(-0.18, 1.0, -0.26);
  sA.renderOrder = 4;
  g.add(sA);

  // 3 Melted Beeswax Candlesticks framing the Scholarly Desk
  const c1 = createCandleUnit({
    height: 0.26,
    brassMat,
    textures,
    uniformsOut,
    phase: 0.2,
    addPointLight: withLight,
    lightIntensity: 6.8,
    lightDistance: 12,
  });
  c1.position.set(-0.78, 0.88, 0.16);
  g.add(c1);

  const c2 = createCandleUnit({
    height: 0.18,
    brassMat,
    textures,
    uniformsOut,
    phase: 1.9,
  });
  c2.position.set(-0.62, 0.88, 0.26);
  g.add(c2);

  const c3 = createCandleUnit({
    height: 0.24,
    brassMat,
    textures,
    uniformsOut,
    phase: 3.4,
  });
  c3.position.set(0.84, 0.88, 0.22);
  g.add(c3);

  return g;
}

export function createGlowingLotus(options: {
  colorHex: number;
  emissiveHex: number;
  textures: ProceduralTexturePack;
  uniformsOut: AnimatedPropUniforms[];
  phase?: number;
  scale?: number;
  withRipple?: boolean;
}): THREE.Group {
  const { colorHex, emissiveHex, textures, uniformsOut, phase = 0, scale = 1, withRipple = true } = options;
  const g = new THREE.Group();

  const petalGeo = new THREE.SphereGeometry(0.085, 8, 8);
  petalGeo.scale(0.62, 1.45, 0.28);

  const petalMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    emissive: emissiveHex,
    emissiveIntensity: 1.35,
    roughness: 0.24,
    clearcoat: 0.4,
    sheen: 0.8,
  });

  // Outer 8 petals
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const p = new THREE.Mesh(petalGeo, petalMat);
    p.position.set(Math.cos(a) * 0.11, 0.045, Math.sin(a) * 0.11);
    p.rotation.order = 'YXZ';
    p.rotation.y = -a + Math.PI * 0.5;
    p.rotation.x = 0.82;
    g.add(p);
  }
  // Inner 6 upright petals
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.25;
    const p = new THREE.Mesh(petalGeo, petalMat);
    p.scale.setScalar(0.75);
    p.position.set(Math.cos(a) * 0.06, 0.075, Math.sin(a) * 0.06);
    p.rotation.order = 'YXZ';
    p.rotation.y = -a + Math.PI * 0.5;
    p.rotation.x = 0.45;
    g.add(p);
  }

  const stamen = new THREE.Mesh(
    new THREE.SphereGeometry(0.052, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xfff3c8 })
  );
  stamen.position.y = 0.08;
  g.add(stamen);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.glowSprite,
      color: emissiveHex,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  halo.position.y = 0.08;
  halo.scale.set(0.95, 0.95, 1);
  g.add(halo);

  if (withRipple) {
    const rUniforms = {
      uTime: { value: 0 },
      uPhase: { value: phase },
      uColor: { value: new THREE.Color(emissiveHex) },
    };
    uniformsOut.push({ uTime: rUniforms.uTime });
    const rippleMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 1.75).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        uniforms: rUniforms,
        transparent: true,
        depthWrite: false,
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
          uniform float uPhase;
          uniform vec3 uColor;
          varying vec2 vUv;
          void main() {
            float d = length(vUv - 0.5) * 2.0;
            if (d > 1.0) discard;
            float t = fract(uTime * 0.28 + uPhase);
            float r1 = smoothstep(0.06, 0.0, abs(d - t));
            float r2 = smoothstep(0.05, 0.0, abs(d - fract(t + 0.5)));
            float fade = (1.0 - d) * 0.65;
            float alpha = (r1 * (1.0 - t) + r2 * (1.0 - fract(t + 0.5))) * fade;
            gl_FragColor = vec4(uColor, clamp(alpha, 0.0, 0.55));
          }
        `,
      })
    );
    rippleMesh.position.y = 0.008;
    rippleMesh.renderOrder = 3;
    g.add(rippleMesh);
  }

  g.scale.setScalar(scale);
  return g;
}

export function createBalustradeArc(options: {
  radius: number;
  startAngle: number;
  endAngle: number;
  balusterCount: number;
  stoneMat: THREE.Material;
  brassMat?: THREE.Material;
}): THREE.Group {
  const { radius, startAngle, endAngle, balusterCount, stoneMat, brassMat } = options;
  const g = new THREE.Group();

  const span = endAngle - startAngle;
  const ptsLow: THREE.Vector3[] = [];
  const ptsTop: THREE.Vector3[] = [];
  const segs = Math.max(12, balusterCount * 2);
  for (let i = 0; i <= segs; i++) {
    const a = startAngle + span * (i / segs);
    ptsLow.push(new THREE.Vector3(Math.cos(a) * radius, 0.09, Math.sin(a) * radius));
    ptsTop.push(new THREE.Vector3(Math.cos(a) * radius, 0.86, Math.sin(a) * radius));
  }

  const plinthGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsLow), segs, 0.14, 10, false);
  plinthGeo.scale(1, 0.62, 1);
  const plinth = new THREE.Mesh(plinthGeo, stoneMat);
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  g.add(plinth);

  const railGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsTop), segs, 0.135, 12, false);
  railGeo.scale(1, 0.55, 1);
  const rail = new THREE.Mesh(railGeo, stoneMat);
  rail.position.y = 0.86 * (1 - 0.55);
  rail.castShadow = true;
  rail.receiveShadow = true;
  g.add(rail);

  const balusterGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.085, 0),
      new THREE.Vector2(0.055, 0.12),
      new THREE.Vector2(0.092, 0.34),
      new THREE.Vector2(0.048, 0.58),
      new THREE.Vector2(0.085, 0.72),
      new THREE.Vector2(0.001, 0.72),
    ],
    14
  );
  const inst = new THREE.InstancedMesh(balusterGeo, stoneMat, balusterCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < balusterCount; i++) {
    const a = startAngle + span * ((i + 0.5) / balusterCount);
    dummy.position.set(Math.cos(a) * radius, 0.12, Math.sin(a) * radius);
    dummy.rotation.set(0, a, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  inst.castShadow = true;
  inst.receiveShadow = true;
  g.add(inst);

  // Carved Corner Newel Piers at arc endpoints
  const pierGeo = new THREE.CylinderGeometry(0.18, 0.22, 1.05, 8);
  [startAngle, endAngle].forEach((a) => {
    const px = Math.cos(a) * radius;
    const pz = Math.sin(a) * radius;
    const pier = new THREE.Mesh(pierGeo, stoneMat);
    pier.position.set(px, 0.525, pz);
    pier.castShadow = true;
    pier.receiveShadow = true;
    g.add(pier);
    if (brassMat) {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 12), brassMat);
      cap.position.set(px, 1.12, pz);
      g.add(cap);
    }
  });

  return g;
}

export function createDramaticMountainRing(options: {
  innerRadius: number;
  outerRadius: number;
  maxHeight: number;
  baseColorHex: number;
  peakColorHex: number;
  valleyMistHex: number;
  seed?: number;
}): THREE.Mesh {
  const {
    innerRadius,
    outerRadius,
    maxHeight,
    baseColorHex,
    peakColorHex,
    valleyMistHex,
    seed = 17,
  } = options;

  const radialSegs = 128;
  const ringSegs = 6;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const baseC = new THREE.Color(baseColorHex);
  const peakC = new THREE.Color(peakColorHex);
  const valleyC = new THREE.Color(valleyMistHex);
  const cTmp = new THREE.Color();

  const ridgeNoise = (a: number, rFrac: number) => {
    const n1 = Math.abs(Math.sin(a * 5 + seed * 0.7) * Math.cos(a * 3 - seed * 0.3));
    const n2 = Math.abs(Math.sin(a * 11 + seed * 1.4)) * 0.55;
    const n3 = Math.abs(Math.cos(a * 23 - seed * 2.1)) * 0.28;
    const env = Math.sin(rFrac * Math.PI);
    return Math.pow(n1 + n2 + n3, 1.25) * env;
  };

  for (let ri = 0; ri <= ringSegs; ri++) {
    const rf = ri / ringSegs;
    const r = innerRadius + (outerRadius - innerRadius) * rf;
    for (let ai = 0; ai <= radialSegs; ai++) {
      const a = (ai / radialSegs) * Math.PI * 2;
      const hNorm = rf === 0 || rf === 1 ? 0 : ridgeNoise(a, rf);
      const y = rf === 0 || rf === 1 ? -1.4 : -0.6 + hNorm * maxHeight;
      positions.push(Math.cos(a) * r, y, Math.sin(a) * r);

      const tPeak = THREE.MathUtils.clamp((hNorm - 0.15) * 1.15, 0, 1);
      cTmp.copy(valleyC).lerp(baseC, THREE.MathUtils.clamp(hNorm * 1.8, 0, 1));
      cTmp.lerp(peakC, Math.pow(tPeak, 1.5));
      colors.push(cTmp.r, cTmp.g, cTmp.b);
    }
  }

  const stride = radialSegs + 1;
  for (let ri = 0; ri < ringSegs; ri++) {
    for (let ai = 0; ai < radialSegs; ai++) {
      const a = ri * stride + ai;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.04,
  });

  return new THREE.Mesh(geo, mat);
}
