import * as THREE from 'three';
import { LocationId } from '../data/campusData';
import {
  createAuditoriumSignTexture,
  createBlueRoofTexture,
  createDisciplineSignTexture,
  createDomeCourtTexture,
  createGlowTexture,
  createParkingLotTexture,
  createPinkStripedRoofTexture,
  createRoadTexture,
  createSchoolSignTexture,
  createStreetSignTexture,
  createTerracottaRoofTexture,
  createThaiFlagTexture,
  createTrackFieldTexture,
} from './textures';

export interface AnimatedCar {
  group: THREE.Group;
  laneOffset: number;
  speed: number;
  direction: 1 | -1;
  t: number; // 0..1 progress along road curve
}

export interface NightLightRig {
  windowMaterials: THREE.MeshStandardMaterial[];
  lampBulbMaterials: THREE.MeshStandardMaterial[];
  lampHalos: THREE.Sprite[];
  domeLightMaterials: THREE.MeshStandardMaterial[];
  signMaterials: THREE.MeshStandardMaterial[];
  headlightMaterials: THREE.MeshStandardMaterial[];
  taillightMaterials: THREE.MeshStandardMaterial[];
  streetPointLights: THREE.PointLight[];
  domePointLights: THREE.PointLight[];
  gatePointLight: THREE.PointLight;
  cafeteriaPointLight: THREE.PointLight;
}

export interface CampusBuildResult {
  interactiveGroups: Array<{ id: LocationId; group: THREE.Group }>;
  nightRig: NightLightRig;
  flagMesh: THREE.Mesh;
  flagBasePositions: Float32Array;
  cars: AnimatedCar[];
  roadCurve: THREE.CatmullRomCurve3;
  disposables: Array<THREE.BufferGeometry | THREE.Material | THREE.Texture>;
}

function makeMat(
  disposables: Array<THREE.BufferGeometry | THREE.Material | THREE.Texture>,
  params: THREE.MeshStandardMaterialParameters,
): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial(params);
  disposables.push(m);
  return m;
}

function makeBox(
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  disposables: Array<THREE.BufferGeometry | THREE.Material | THREE.Texture>,
  castShadow = true,
  receiveShadow = true,
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w, h, d);
  disposables.push(geo);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  return mesh;
}

function makeGableRoof(
  lengthX: number,
  depthZ: number,
  ridgeHeight: number,
  mat: THREE.Material,
  disposables: Array<THREE.BufferGeometry | THREE.Material | THREE.Texture>,
): THREE.Mesh {
  const halfZ = depthZ / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-halfZ, 0);
  shape.lineTo(0, ridgeHeight);
  shape.lineTo(halfZ, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth: lengthX, bevelEnabled: false });
  geo.rotateY(Math.PI / 2);
  geo.translate(-lengthX / 2, 0, 0);

  const pos = geo.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = (pos.getX(i) + lengthX / 2) / lengthX;
    uv[i * 2 + 1] = (pos.getZ(i) + halfZ) / depthZ;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  disposables.push(geo);

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeHippedRoof(
  w: number,
  d: number,
  h: number,
  ridgeRatio: number,
  mat: THREE.Material,
  disposables: Array<THREE.BufferGeometry | THREE.Material | THREE.Texture>,
): THREE.Mesh {
  const hw = w / 2;
  const hd = d / 2;
  const rw = Math.max(0.4, hw * ridgeRatio);
  const rd = Math.max(0.15, hd * 0.02);

  const vertices = new Float32Array([
    -hw, 0, hd, hw, 0, hd, rw, h, rd,
    -hw, 0, hd, rw, h, rd, -rw, h, rd,
    hw, 0, -hd, -hw, 0, -hd, -rw, h, -rd,
    hw, 0, -hd, -rw, h, -rd, rw, h, -rd,
    -hw, 0, -hd, -hw, 0, hd, -rw, h, rd,
    -hw, 0, -hd, -rw, h, rd, -rw, h, -rd,
    hw, 0, hd, hw, 0, -hd, rw, h, -rd,
    hw, 0, hd, rw, h, -rd, rw, h, rd,
    -hw, 0, -hd, hw, 0, -hd, hw, 0, hd,
    -hw, 0, -hd, hw, 0, hd, -hw, 0, hd,
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  const uv = new Float32Array((vertices.length / 3) * 2);
  for (let i = 0; i < vertices.length / 3; i++) {
    uv[i * 2] = (vertices[i * 3] + hw) / w;
    uv[i * 2 + 1] = (vertices[i * 3 + 2] + hd) / d;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  disposables.push(geo);

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function addWindowRow(
  parent: THREE.Group,
  count: number,
  spacingX: number,
  y: number,
  x: number,
  z: number,
  winW: number,
  winH: number,
  rotY: number,
  frameMat: THREE.Material,
  glassMat: THREE.Material,
  disposables: Array<THREE.BufferGeometry | THREE.Material | THREE.Texture>,
) {
  const rowGroup = new THREE.Group();
  rowGroup.position.set(x, y, z);
  rowGroup.rotation.y = rotY;
  const startX = -((count - 1) * spacingX) / 2;

  for (let i = 0; i < count; i++) {
    const lx = startX + i * spacingX;
    const frame = makeBox(winW + 0.22, winH + 0.18, 0.15, frameMat, disposables, false, false);
    frame.position.set(lx, 0, 0);
    rowGroup.add(frame);

    const pane = makeBox(winW, winH, 0.21, glassMat, disposables, false, false);
    pane.position.set(lx, 0, 0.02);
    rowGroup.add(pane);
  }
  parent.add(rowGroup);
}

function createStreetLamp(
  height: number,
  poleMat: THREE.Material,
  bulbMat: THREE.Material,
  glowTex: THREE.Texture,
  armDirX: number,
  disposables: Array<THREE.BufferGeometry | THREE.Material | THREE.Texture>,
  lampHalos: THREE.Sprite[],
): THREE.Group {
  const lamp = new THREE.Group();
  const baseGeo = new THREE.CylinderGeometry(0.18, 0.24, 0.45, 6);
  const poleGeo = new THREE.CylinderGeometry(0.07, 0.12, height, 6);
  const armGeo = new THREE.BoxGeometry(Math.abs(armDirX) * 1.0 + 0.18, 0.09, 0.09);
  const headGeo = new THREE.BoxGeometry(0.6, 0.16, 0.3);
  const bulbGeo = new THREE.BoxGeometry(0.5, 0.11, 0.22);
  disposables.push(baseGeo, poleGeo, armGeo, headGeo, bulbGeo);

  const base = new THREE.Mesh(baseGeo, poleMat);
  base.position.y = 0.22;
  lamp.add(base);

  const pole = new THREE.Mesh(poleGeo, poleMat);
  pole.position.y = height / 2;
  pole.castShadow = true;
  lamp.add(pole);

  const arm = new THREE.Mesh(armGeo, poleMat);
  arm.position.set(armDirX * 0.45, height - 0.1, 0);
  lamp.add(arm);

  const head = new THREE.Mesh(headGeo, poleMat);
  head.position.set(armDirX * 0.88, height - 0.05, 0);
  lamp.add(head);

  const bulb = new THREE.Mesh(bulbGeo, bulbMat);
  bulb.position.set(armDirX * 0.88, height - 0.14, 0);
  lamp.add(bulb);

  const spriteMat = new THREE.SpriteMaterial({
    map: glowTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.push(spriteMat);
  const halo = new THREE.Sprite(spriteMat);
  halo.position.set(armDirX * 0.88, height - 0.2, 0);
  halo.scale.set(4.8, 4.8, 1);
  lamp.add(halo);
  lampHalos.push(halo);

  return lamp;
}

function createLowPolyCar(
  color: number,
  disposables: Array<THREE.BufferGeometry | THREE.Material | THREE.Texture>,
  headlightMat: THREE.Material,
  taillightMat: THREE.Material,
  isVan = false,
): THREE.Group {
  const car = new THREE.Group();
  const bodyMat = makeMat(disposables, { color, roughness: 0.4, metalness: 0.18 });
  const cabinMat = makeMat(disposables, { color: isVan ? color : 0xf1f5f9, roughness: 0.36, metalness: 0.15 });
  const glassMat = makeMat(disposables, { color: 0x334155, roughness: 0.16, metalness: 0.55 });
  const wheelMat = makeMat(disposables, { color: 0x1e293b, roughness: 0.85, metalness: 0.05 });

  const len = isVan ? 3.8 : 3.2;
  const chassis = makeBox(1.55, 0.58, len, bodyMat, disposables, true, false);
  chassis.position.y = 0.54;
  car.add(chassis);

  const cabinLen = isVan ? 3.2 : 1.7;
  const cabinH = isVan ? 0.72 : 0.52;
  const cabin = makeBox(1.38, cabinH, cabinLen, cabinMat, disposables, true, false);
  cabin.position.set(0, 0.82 + cabinH / 2, isVan ? -0.15 : -0.12);
  car.add(cabin);

  const win = makeBox(1.42, cabinH * 0.68, cabinLen - 0.2, glassMat, disposables, false, false);
  win.position.set(0, 0.82 + cabinH / 2, isVan ? -0.15 : -0.12);
  car.add(win);

  const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.22, 8);
  wheelGeo.rotateZ(Math.PI / 2);
  disposables.push(wheelGeo);
  for (const [wx, wz] of [
    [-0.78, len * 0.3],
    [0.78, len * 0.3],
    [-0.78, -len * 0.3],
    [0.78, -len * 0.3],
  ]) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(wx, 0.28, wz);
    car.add(w);
  }

  const lGeo = new THREE.BoxGeometry(0.28, 0.16, 0.1);
  disposables.push(lGeo);
  const hlL = new THREE.Mesh(lGeo, headlightMat);
  hlL.position.set(-0.5, 0.56, len / 2);
  const hlR = new THREE.Mesh(lGeo, headlightMat);
  hlR.position.set(0.5, 0.56, len / 2);
  const tlL = new THREE.Mesh(lGeo, taillightMat);
  tlL.position.set(-0.5, 0.56, -len / 2);
  const tlR = new THREE.Mesh(lGeo, taillightMat);
  tlR.position.set(0.5, 0.56, -len / 2);
  car.add(hlL, hlR, tlL, tlR);

  return car;
}

/**
 * Generates a ribbon road geometry following a CatmullRomCurve3 along XZ ground.
 */
function buildRoadRibbon(
  curve: THREE.CatmullRomCurve3,
  width: number,
  segments: number,
  y: number,
  uvRepeatY: number,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  const hw = width / 2;

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, up).normalize();

    const pL = p.clone().addScaledVector(right, -hw);
    const pR = p.clone().addScaledVector(right, hw);

    positions.push(pL.x, y, pL.z, pR.x, y, pR.z);
    uvs.push(0, t * uvRepeatY, 1, t * uvRepeatY);

    if (i < segments) {
      const idx = i * 2;
      indices.push(idx, idx + 1, idx + 2, idx + 1, idx + 3, idx + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildCampus(
  scene: THREE.Scene,
  maxAnisotropy: number,
): CampusBuildResult {
  const disposables: Array<THREE.BufferGeometry | THREE.Material | THREE.Texture> = [];
  const interactiveGroups: Array<{ id: LocationId; group: THREE.Group }> = [];

  const windowMaterials: THREE.MeshStandardMaterial[] = [];
  const lampBulbMaterials: THREE.MeshStandardMaterial[] = [];
  const lampHalos: THREE.Sprite[] = [];
  const domeLightMaterials: THREE.MeshStandardMaterial[] = [];
  const signMaterials: THREE.MeshStandardMaterial[] = [];
  const headlightMaterials: THREE.MeshStandardMaterial[] = [];
  const taillightMaterials: THREE.MeshStandardMaterial[] = [];
  const streetPointLights: THREE.PointLight[] = [];
  const domePointLights: THREE.PointLight[] = [];

  // Shared PBR materials
  const wallCream = makeMat(disposables, { color: 0xf4ecd9, roughness: 0.78, metalness: 0.02 });
  const wallPeach = makeMat(disposables, { color: 0xeec9a9, roughness: 0.74, metalness: 0.02 });
  const wallWhite = makeMat(disposables, { color: 0xf8fafc, roughness: 0.72, metalness: 0.02 });
  const wallYellow = makeMat(disposables, { color: 0xf2cf5d, roughness: 0.7, metalness: 0.02 });
  const trimPink = makeMat(disposables, { color: 0xf2a8c2, roughness: 0.65, metalness: 0.04 });
  const trimBlue = makeMat(disposables, { color: 0x3b6998, roughness: 0.6, metalness: 0.1 });
  const trimOrange = makeMat(disposables, { color: 0xd0623a, roughness: 0.64, metalness: 0.06 });
  const trimRed = makeMat(disposables, { color: 0xc24943, roughness: 0.62, metalness: 0.06 });
  const trimGreen = makeMat(disposables, { color: 0x2f7c62, roughness: 0.62, metalness: 0.06 });
  const trimGray = makeMat(disposables, { color: 0x525d6b, roughness: 0.68, metalness: 0.12 });
  const concretePlinth = makeMat(disposables, { color: 0xcfc9bd, roughness: 0.88, metalness: 0.02 });
  const pathwayMat = makeMat(disposables, {
    color: 0xe3ddd1,
    roughness: 0.9,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const metalPole = makeMat(disposables, { color: 0x475569, roughness: 0.38, metalness: 0.68 });
  const metalLight = makeMat(disposables, { color: 0xdce2ea, roughness: 0.34, metalness: 0.6 });
  const goldMat = makeMat(disposables, { color: 0xf4c44e, roughness: 0.25, metalness: 0.85 });
  const yellowRoofMat = makeMat(disposables, { color: 0xe9cf5c, roughness: 0.6, metalness: 0.08 });
  const coolGrayRoofMat = makeMat(disposables, { color: 0x8ea0b2, roughness: 0.56, metalness: 0.18 });
  const darkGrayRoofMat = makeMat(disposables, { color: 0x484542, roughness: 0.62, metalness: 0.16 });
  const tealRoofMat = makeMat(disposables, { color: 0x26928c, roughness: 0.52, metalness: 0.15 });
  const redRoofMat = makeMat(disposables, { color: 0xc8554f, roughness: 0.56, metalness: 0.1 });

  const makeWindowMat = (tint: number) => {
    const m = makeMat(disposables, {
      color: 0x7398ba,
      emissive: tint,
      emissiveIntensity: 0.0,
      roughness: 0.22,
      metalness: 0.34,
    });
    windowMaterials.push(m);
    return m;
  };
  const winWarmA = makeWindowMat(0xffd27a);
  const winWarmB = makeWindowMat(0xffb85c);

  const lampBulbMat = makeMat(disposables, {
    color: 0xfef3c7,
    emissive: 0xffd166,
    emissiveIntensity: 0.1,
    roughness: 0.2,
  });
  lampBulbMaterials.push(lampBulbMat);

  const domeBulbMat = makeMat(disposables, {
    color: 0xfffbeb,
    emissive: 0xffe4a0,
    emissiveIntensity: 0.1,
    roughness: 0.2,
  });
  domeLightMaterials.push(domeBulbMat);

  const headlightMat = makeMat(disposables, {
    color: 0xffffff,
    emissive: 0xfff3c4,
    emissiveIntensity: 0.15,
    roughness: 0.15,
  });
  headlightMaterials.push(headlightMat);

  const taillightMat = makeMat(disposables, {
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.2,
    roughness: 0.25,
  });
  taillightMaterials.push(taillightMat);

  // Textures
  const pinkRoofTex = createPinkStripedRoofTexture(maxAnisotropy);
  const blueRoofTex = createBlueRoofTexture(maxAnisotropy);
  const terraRoofTex = createTerracottaRoofTexture(maxAnisotropy, '#cf6240', '#ad472b', 3, 1);
  const terraDomeTex = createTerracottaRoofTexture(maxAnisotropy, '#d86643', '#b34b2e', 2, 1);
  const trackTex = createTrackFieldTexture(maxAnisotropy);
  const roadTex = createRoadTexture(maxAnisotropy);
  const signTex = createSchoolSignTexture(maxAnisotropy);
  const audSignTex = createAuditoriumSignTexture(maxAnisotropy);
  const flagTex = createThaiFlagTexture(maxAnisotropy);
  const courtTex = createDomeCourtTexture(maxAnisotropy);
  const streetSignTex = createStreetSignTexture(maxAnisotropy);
  const disciplineSignTex = createDisciplineSignTexture(maxAnisotropy);
  const parkingTex = createParkingLotTexture(maxAnisotropy);
  const glowTex = createGlowTexture();
  disposables.push(
    pinkRoofTex,
    blueRoofTex,
    terraRoofTex,
    terraDomeTex,
    trackTex,
    roadTex,
    signTex,
    audSignTex,
    flagTex,
    courtTex,
    streetSignTex,
    disciplineSignTex,
    parkingTex,
    glowTex,
  );

  const pinkRoofMat = makeMat(disposables, { map: pinkRoofTex, roughness: 0.55, metalness: 0.08 });
  const blueRoofMat = makeMat(disposables, { map: blueRoofTex, roughness: 0.48, metalness: 0.22 });
  const terraRoofMat = makeMat(disposables, { map: terraRoofTex, roughness: 0.62, metalness: 0.06 });
  const terraDomeMat = makeMat(disposables, {
    map: terraDomeTex,
    roughness: 0.54,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });

  // =========================================================================
  // 0. CAMPUS PAVING & CURVED DRIVEWAY PLAZA
  // =========================================================================
  const pathsGroup = new THREE.Group();
  const addWalkway = (x: number, z: number, w: number, d: number, y = 0.04) => {
    const slab = makeBox(w, 0.08, d, pathwayMat, disposables, false, true);
    slab.position.set(x, y, z);
    pathsGroup.add(slab);
  };
  // North promenade & driveway apron in front of extended Building 1
  addWalkway(2, -28.0, 52, 6.2, 0.05);
  // Central courtyard between Cafeteria / Auditorium & Football field
  addWalkway(-16, -6, 20, 30, 0.04);
  // Walkway west side of football field
  addWalkway(-7.5, 4, 4.2, 42, 0.04);
  // Walkway east side of football field
  addWalkway(23.5, 6, 4.2, 66, 0.04);
  // South courtyard between Dome & Building 3 (parking & flagpole)
  addWalkway(4, 36.8, 36, 9.2, 0.05);
  scene.add(pathsGroup);

  // Small natural retention pond behind Building 1 & Building 2 (seen in aerial photo!)
  const pondShape = new THREE.Shape();
  pondShape.absellipse(0, 0, 12.5, 5.8, 0, Math.PI * 2, false, 0);
  const pondGeo = new THREE.ShapeGeometry(pondShape, 24);
  pondGeo.rotateX(-Math.PI / 2);
  disposables.push(pondGeo);
  const pondMat = makeMat(disposables, {
    color: 0x5c806c,
    roughness: 0.16,
    metalness: 0.35,
  });
  const pondMesh = new THREE.Mesh(pondGeo, pondMat);
  pondMesh.position.set(-16, 0.04, -49);
  pondMesh.rotation.y = 0.18;
  pondMesh.receiveShadow = true;
  scene.add(pondMesh);

  // =========================================================================
  // 1. BUILDING 1 (อาคารเรียน 1) — Long sweeping north wing reaching almost to Cafeteria!
  //    White roof with soft horizontal pink stripes + outdoor seating in front!
  // =========================================================================
  const b1 = new THREE.Group();
  b1.position.set(2, 0, -35);
  {
    const base = makeBox(49, 0.6, 9.2, concretePlinth, disposables);
    base.position.y = 0.3;
    b1.add(base);

    const body = makeBox(48, 9.0, 8.4, wallCream, disposables);
    body.position.y = 5.1;
    b1.add(body);

    // Cream-peach stairwell towers for rhythmic Thai school facade
    for (const tx of [-17.5, -2.5]) {
      const tower = makeBox(4.4, 9.5, 9.1, wallPeach, disposables);
      tower.position.set(tx, 5.15, 0.2);
      b1.add(tower);
    }

    // Horizontal pink accent bands
    for (const fy of [2.9, 5.2, 7.5, 9.5]) {
      const band = makeBox(48.4, 0.34, 8.8, trimPink, disposables);
      band.position.y = fy;
      b1.add(band);
    }

    // Ground porch canopies along front
    for (let i = 0; i < 8; i++) {
      const pCanopy = makeBox(2.5, 0.24, 1.4, wallWhite, disposables);
      pCanopy.position.set(-14 + i * 4.8, 2.75, 4.9);
      b1.add(pCanopy);
    }

    // Rows of windows along front (south) & back (north)
    for (let fl = 0; fl < 3; fl++) {
      const wy = 1.9 + fl * 2.3;
      addWindowRow(b1, 16, 2.6, wy, 0.6, 4.28, 1.5, 1.15, 0, trimPink, fl === 1 ? winWarmB : winWarmA, disposables);
      addWindowRow(b1, 16, 2.6, wy, 0.6, -4.28, 1.5, 1.15, Math.PI, trimPink, winWarmA, disposables);
    }

    // Iconic white roof with horizontal soft pink stripes
    const roof = makeGableRoof(50.2, 10.4, 3.0, pinkRoofMat, disposables);
    roof.position.y = 9.6;
    b1.add(roof);

    const ridge = makeBox(50.4, 0.26, 0.36, wallWhite, disposables);
    ridge.position.y = 12.62;
    b1.add(ridge);

    // Outdoor student seating sets in front of Building 1 (หน้าอาคาร 1 มีที่นั่ง!)
    const woodMat = makeMat(disposables, { color: 0xba834f, roughness: 0.8 });
    const umbColors = [0xf4a6c2, 0x7dd3fc, 0xfde047, 0x86efac];
    for (let i = 0; i < 5; i++) {
      const sx = -18.2 + i * 3.8;
      const seatSet = new THREE.Group();
      seatSet.position.set(sx, 0.08, 7.6);

      // Table + legs
      const tableTop = makeBox(1.9, 0.14, 1.1, wallWhite, disposables, true, true);
      tableTop.position.y = 0.78;
      const tPed = makeBox(0.32, 0.72, 0.6, concretePlinth, disposables);
      tPed.position.y = 0.36;
      seatSet.add(tableTop, tPed);

      // Two benches flanking the table
      for (const bz of [-0.92, 0.92]) {
        const benchTop = makeBox(1.9, 0.12, 0.42, woodMat, disposables, true, true);
        benchTop.position.set(0, 0.48, bz);
        const legL = makeBox(0.14, 0.44, 0.36, concretePlinth, disposables);
        legL.position.set(-0.68, 0.22, bz);
        const legR = makeBox(0.14, 0.44, 0.36, concretePlinth, disposables);
        legR.position.set(0.68, 0.22, bz);
        seatSet.add(benchTop, legL, legR);
      }

      // Cute pastel shade umbrella on alternate tables
      if (i % 2 === 0) {
        const uPoleGeo = new THREE.CylinderGeometry(0.05, 0.05, 2.2, 6);
        const uTopGeo = new THREE.ConeGeometry(1.45, 0.55, 8);
        disposables.push(uPoleGeo, uTopGeo);
        const uPole = new THREE.Mesh(uPoleGeo, metalPole);
        uPole.position.y = 1.85;
        const uMat = makeMat(disposables, { color: umbColors[i % umbColors.length], roughness: 0.72 });
        const uTop = new THREE.Mesh(uTopGeo, uMat);
        uTop.position.y = 2.95;
        uTop.castShadow = true;
        seatSet.add(uPole, uTop);
      }

      b1.add(seatSet);
    }

    // Small white utility shed behind Building 1
    const rearShed = makeBox(12, 3.2, 5.2, wallWhite, disposables);
    rearShed.position.set(4, 1.6, -7.8);
    const rearRoof = makeBox(12.6, 0.4, 5.8, coolGrayRoofMat, disposables);
    rearRoof.position.set(4, 3.3, -7.8);
    b1.add(rearShed, rearRoof);
  }
  scene.add(b1);
  interactiveGroups.push({ id: 'building1', group: b1 });

  // =========================================================================
  // 2. ห้องปกครอง (Student Affairs Office) — Directly on LEFT as you enter gate!
  // =========================================================================
  const disciplineOffice = new THREE.Group();
  disciplineOffice.position.set(21.5, 0, -24.5);
  {
    const base = makeBox(8.2, 0.42, 5.4, concretePlinth, disposables);
    base.position.y = 0.21;
    disciplineOffice.add(base);

    const body = makeBox(7.4, 3.2, 4.6, wallPeach, disposables);
    body.position.y = 2.0;
    disciplineOffice.add(body);

    const porch = makeBox(1.8, 0.28, 3.2, wallCream, disposables);
    porch.position.set(4.1, 2.75, 0);
    disciplineOffice.add(porch);

    // Warm windows
    addWindowRow(disciplineOffice, 2, 2.2, 2.05, 0, 2.36, 1.35, 1.1, 0, trimOrange, winWarmA, disposables);
    addWindowRow(disciplineOffice, 2, 2.2, 2.05, 0, -2.36, 1.35, 1.1, Math.PI, trimOrange, winWarmB, disposables);

    const roof = makeHippedRoof(8.9, 6.2, 2.1, 0.52, terraRoofMat, disposables);
    roof.position.y = 3.6;
    disciplineOffice.add(roof);

    // Crisp signboard reading "ห้องปกครอง" facing the entrance driveway (+X / -Z)
    const dSignMat = makeMat(disposables, {
      map: disciplineSignTex,
      emissiveMap: disciplineSignTex,
      emissive: 0xfff3c4,
      emissiveIntensity: 0.08,
      roughness: 0.38,
    });
    signMaterials.push(dSignMat);
    const dBoard = makeBox(0.18, 1.1, 4.4, dSignMat, disposables);
    dBoard.position.set(3.85, 3.2, 0);
    disciplineOffice.add(dBoard);

    const officeLight = new THREE.PointLight(0xffdca0, 0, 14, 1.5);
    officeLight.position.set(4.6, 2.6, 0);
    disciplineOffice.add(officeLight);
    streetPointLights.push(officeLight);
  }
  scene.add(disciplineOffice);
  interactiveGroups.push({ id: 'disciplineOffice', group: disciplineOffice });

  // =========================================================================
  // 2B. ที่จอดรถหลังห้องปกครอง (Parking lot directly behind/west of ห้องปกครอง!)
  // =========================================================================
  const parkingGroup = new THREE.Group();
  parkingGroup.position.set(10.0, 0, -24.5);
  {
    const lotGeo = new THREE.PlaneGeometry(13.6, 5.4);
    lotGeo.rotateX(-Math.PI / 2);
    disposables.push(lotGeo);
    const lotMat = makeMat(disposables, {
      map: parkingTex,
      roughness: 0.9,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const lotMesh = new THREE.Mesh(lotGeo, lotMat);
    lotMesh.position.y = 0.08;
    lotMesh.receiveShadow = true;
    parkingGroup.add(lotMesh);

    // Parked low-poly cars neatly inside the stalls
    const lotCars: Array<{ x: number; color: number }> = [
      { x: -4.2, color: 0xf8fafc },
      { x: -1.6, color: 0x3b82f6 },
      { x: 1.0, color: 0xef4444 },
      { x: 3.6, color: 0xeab308 },
    ];
    for (const lc of lotCars) {
      const car = createLowPolyCar(lc.color, disposables, headlightMat, taillightMat);
      car.position.set(lc.x, 0.08, 0.72);
      car.scale.setScalar(0.8);
      parkingGroup.add(car);
    }

    // Small blue P sign pole beside entrance to lot
    const pPole = makeBox(0.12, 2.5, 0.12, metalPole, disposables);
    pPole.position.set(6.4, 1.25, -2.4);
    const pSign = makeBox(0.7, 0.7, 0.12, makeMat(disposables, { color: 0x2563eb, roughness: 0.4 }), disposables);
    pSign.position.set(6.4, 2.5, -2.4);
    parkingGroup.add(pPole, pSign);
  }
  scene.add(parkingGroup);
  interactiveGroups.push({ id: 'parking', group: parkingGroup });

  // Small covered walkway connector at upper-west beside Cafeteria
  const auxNW = new THREE.Group();
  auxNW.position.set(-34, 0, -32.5);
  auxNW.rotation.y = 0.4;
  {
    const b = makeBox(10.5, 2.8, 4.0, wallCream, disposables);
    b.position.y = 1.4;
    const r = makeHippedRoof(11.4, 5.0, 1.5, 0.65, terraRoofMat, disposables);
    r.position.y = 2.8;
    auxNW.add(b, r);
  }
  scene.add(auxNW);

  // =========================================================================
  // 3. FOOTBALL FIELD & RUNNING TRACK (NORTH-SOUTH orientation!)
  // =========================================================================
  const fieldGroup = new THREE.Group();
  fieldGroup.position.set(8, 0, -2);
  {
    const fieldGeo = new THREE.PlaneGeometry(27, 36);
    fieldGeo.rotateX(-Math.PI / 2);
    disposables.push(fieldGeo);
    const fieldMat = makeMat(disposables, {
      map: trackTex,
      roughness: 0.92,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const fieldMesh = new THREE.Mesh(fieldGeo, fieldMat);
    fieldMesh.position.y = 0.08;
    fieldMesh.receiveShadow = true;
    fieldGroup.add(fieldMesh);

    // 3D Football goals on NORTH (-Z) & SOUTH (+Z) ends!
    const netMat = makeMat(disposables, {
      color: 0xffffff,
      roughness: 0.85,
      transparent: true,
      opacity: 0.58,
      side: THREE.DoubleSide,
    });
    for (const gz of [-12.2, 12.2]) {
      const goal = new THREE.Group();
      goal.position.set(0, 0.08, gz);
      const sideSign = gz < 0 ? -1 : 1;

      const postGeo = new THREE.CylinderGeometry(0.08, 0.08, 1.7, 6);
      const barGeo = new THREE.CylinderGeometry(0.08, 0.08, 4.4, 6);
      barGeo.rotateZ(Math.PI / 2);
      disposables.push(postGeo, barGeo);

      const postL = new THREE.Mesh(postGeo, wallWhite);
      postL.position.set(-2.2, 0.85, 0);
      const postR = new THREE.Mesh(postGeo, wallWhite);
      postR.position.set(2.2, 0.85, 0);
      const crossbar = new THREE.Mesh(barGeo, wallWhite);
      crossbar.position.set(0, 1.7, 0);

      const backNet = makeBox(4.35, 1.65, 0.08, netMat, disposables, false, false);
      backNet.position.set(0, 0.82, sideSign * 0.85);
      const topNet = makeBox(4.35, 0.08, 0.85, netMat, disposables, false, false);
      topNet.position.set(0, 1.66, sideSign * 0.42);
      goal.add(postL, postR, crossbar, backNet, topNet);
      fieldGroup.add(goal);
    }
  }
  scene.add(fieldGroup);
  interactiveGroups.push({ id: 'football', group: fieldGroup });

  // =========================================================================
  // 4. MULTIPURPOSE DOME (โดมอเนกประสงค์หลังคาโค้งสีส้มอิฐขนาดใหญ่)
  // =========================================================================
  const dome = new THREE.Group();
  dome.position.set(7, 0, 25.5);
  {
    const courtGeo = new THREE.PlaneGeometry(25.2, 14.2);
    courtGeo.rotateX(-Math.PI / 2);
    disposables.push(courtGeo);
    const courtMat = makeMat(disposables, {
      map: courtTex,
      roughness: 0.72,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const baseSlab = makeBox(26.6, 0.35, 15.4, concretePlinth, disposables, false, true);
    baseSlab.position.y = 0.17;
    dome.add(baseSlab);
    const courtMesh = new THREE.Mesh(courtGeo, courtMat);
    courtMesh.position.y = 0.36;
    courtMesh.receiveShadow = true;
    dome.add(courtMesh);

    const colPositionsX = [-12, -6, 0, 6, 12];
    for (const cx of colPositionsX) {
      for (const cz of [-6.9, 6.9]) {
        const col = makeBox(0.5, 6.6, 0.5, metalPole, disposables);
        col.position.set(cx, 3.5, cz);
        dome.add(col);
      }
      const archCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(cx, 6.5, -7.2),
        new THREE.Vector3(cx, 12.2, 0),
        new THREE.Vector3(cx, 6.5, 7.2),
      );
      const archGeo = new THREE.TubeGeometry(archCurve, 18, 0.2, 6, false);
      disposables.push(archGeo);
      dome.add(new THREE.Mesh(archGeo, metalLight));
    }

    // Large curved barrel-vault terracotta roof
    const archRadius = 8.4;
    const roofShape = new THREE.Shape();
    const segs = 22;
    for (let i = 0; i <= segs; i++) {
      const a = Math.PI * 0.12 + (i / segs) * Math.PI * 0.76;
      const x = Math.cos(a) * archRadius;
      const y = Math.sin(a) * 5.8;
      if (i === 0) roofShape.moveTo(x, y);
      else roofShape.lineTo(x, y);
    }
    for (let i = segs; i >= 0; i--) {
      const a = Math.PI * 0.12 + (i / segs) * Math.PI * 0.76;
      roofShape.lineTo(Math.cos(a) * (archRadius + 0.42), Math.sin(a) * 5.8 + 0.42);
    }
    roofShape.closePath();

    const domeGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 27.6, bevelEnabled: false });
    domeGeo.rotateY(Math.PI / 2);
    domeGeo.translate(-13.8, 3.9, 0);
    const dp = domeGeo.attributes.position;
    const duv = new Float32Array(dp.count * 2);
    for (let i = 0; i < dp.count; i++) {
      duv[i * 2] = (dp.getX(i) + 13.8) / 27.6;
      duv[i * 2 + 1] = (dp.getZ(i) + 8.6) / 17.2;
    }
    domeGeo.setAttribute('uv', new THREE.BufferAttribute(duv, 2));
    domeGeo.computeVertexNormals();
    disposables.push(domeGeo);

    const roofMesh = new THREE.Mesh(domeGeo, terraDomeMat);
    roofMesh.castShadow = true;
    roofMesh.receiveShadow = true;
    dome.add(roofMesh);

    // Night floodlight strips under dome roof
    for (const lx of [-8, 0, 8]) {
      const fixture = makeBox(1.8, 0.22, 0.8, domeBulbMat, disposables, false, false);
      fixture.position.set(lx, 8.8, 0);
      dome.add(fixture);
    }

    const dLight1 = new THREE.PointLight(0xffdfb0, 0, 28, 1.5);
    dLight1.position.set(-7, 7.6, 0);
    const dLight2 = new THREE.PointLight(0xffdfb0, 0, 28, 1.5);
    dLight2.position.set(7, 7.6, 0);
    dome.add(dLight1, dLight2);
    domePointLights.push(dLight1, dLight2);
  }
  scene.add(dome);
  interactiveGroups.push({ id: 'dome', group: dome });

  // =========================================================================
  // 5. FLAGPOLE PLAZA (เสาธงชาติหน้าโดม — South plaza between Dome & Building 3!)
  // =========================================================================
  const flagGroup = new THREE.Group();
  let flagMesh!: THREE.Mesh;
  let flagBasePositions!: Float32Array;
  flagGroup.position.set(7, 0, 35.0);
  {
    const p1Geo = new THREE.CylinderGeometry(2.1, 2.4, 0.36, 8);
    const p2Geo = new THREE.CylinderGeometry(1.25, 1.5, 0.42, 8);
    const poleGeo = new THREE.CylinderGeometry(0.07, 0.16, 12.2, 10);
    const finialGeo = new THREE.SphereGeometry(0.22, 10, 8);
    disposables.push(p1Geo, p2Geo, poleGeo, finialGeo);

    const p1 = new THREE.Mesh(p1Geo, concretePlinth);
    p1.position.y = 0.18;
    p1.receiveShadow = true;
    const p2 = new THREE.Mesh(p2Geo, wallWhite);
    p2.position.y = 0.56;
    const pole = new THREE.Mesh(poleGeo, metalLight);
    pole.position.y = 6.7;
    pole.castShadow = true;
    const finial = new THREE.Mesh(finialGeo, goldMat);
    finial.position.y = 12.88;
    flagGroup.add(p1, p2, pole, finial);

    const flagGeo = new THREE.PlaneGeometry(3.0, 1.9, 14, 6);
    flagGeo.translate(1.5, 0, 0);
    disposables.push(flagGeo);
    flagBasePositions = new Float32Array(flagGeo.attributes.position.array);
    const flagMat = makeMat(disposables, {
      map: flagTex,
      roughness: 0.72,
      side: THREE.DoubleSide,
    });
    flagMesh = new THREE.Mesh(flagGeo, flagMat);
    flagMesh.position.set(0.08, 11.6, 0);
    flagMesh.castShadow = true;
    flagGroup.add(flagMesh);
  }
  scene.add(flagGroup);
  interactiveGroups.push({ id: 'flagpole', group: flagGroup });

  // Parked cars & little red kiosk beside flagpole plaza (matches the real diorama photo!)
  const parkedConfigs: Array<{ x: number; z: number; color: number }> = [
    { x: -3.2, z: 34.4, color: 0xf8fafc },
    { x: -0.9, z: 34.4, color: 0xdc2626 },
    { x: 1.4, z: 34.4, color: 0x334155 },
    { x: 3.7, z: 34.4, color: 0x94a3b8 },
  ];
  for (const pc of parkedConfigs) {
    const parked = createLowPolyCar(pc.color, disposables, headlightMat, taillightMat);
    parked.position.set(pc.x, 0.08, pc.z);
    parked.scale.setScalar(0.84);
    scene.add(parked);
  }
  // Small red kiosk under dome SW corner
  const kiosk = makeBox(3.4, 2.2, 2.2, trimRed, disposables);
  kiosk.position.set(2.5, 1.1, 31.8);
  scene.add(kiosk);

  // =========================================================================
  // 6. BUILDING 3 (อาคารเรียน 3 — Long terracotta orange roof along southern edge)
  // =========================================================================
  const b3 = new THREE.Group();
  b3.position.set(2, 0, 44.5);
  {
    const base = makeBox(42, 0.55, 8.2, concretePlinth, disposables);
    base.position.y = 0.27;
    b3.add(base);

    const body = makeBox(41, 7.2, 7.4, wallCream, disposables);
    body.position.y = 4.15;
    b3.add(body);

    for (const fy of [2.5, 4.9, 7.45]) {
      const band = makeBox(41.4, 0.34, 7.8, trimOrange, disposables);
      band.position.y = fy;
      b3.add(band);
    }

    for (let fl = 0; fl < 3; fl++) {
      const wy = 1.65 + fl * 2.3;
      addWindowRow(b3, 14, 2.65, wy, 0, -3.76, 1.45, 1.05, Math.PI, trimOrange, fl % 2 === 0 ? winWarmA : winWarmB, disposables);
      addWindowRow(b3, 14, 2.65, wy, 0, 3.76, 1.45, 1.05, 0, trimOrange, winWarmA, disposables);
    }

    const roof = makeHippedRoof(43.2, 9.2, 3.0, 0.85, terraRoofMat, disposables);
    roof.position.y = 7.75;
    b3.add(roof);

    // East entrance red porch facing Soi Sukhaphiban 10 (seen in diorama!)
    const eastPorch = makeBox(6.2, 3.4, 4.2, wallPeach, disposables);
    eastPorch.position.set(17.5, 1.7, -4.6);
    const eastPorchRoof = makeHippedRoof(7.0, 5.0, 1.3, 0.55, terraRoofMat, disposables);
    eastPorchRoof.position.set(17.5, 3.4, -4.6);
    b3.add(eastPorch, eastPorchRoof);

    // West connector salmon-orange flat roof toward West Orange Building
    const westConn = makeBox(8.2, 5.4, 6.2, wallPeach, disposables);
    westConn.position.set(-16.0, 2.7, -6.4);
    const westConnRoof = makeHippedRoof(9.0, 7.0, 1.4, 0.6, terraDomeMat, disposables);
    westConnRoof.position.set(-16.0, 5.4, -6.4);
    b3.add(westConn, westConnRoof);
  }
  scene.add(b3);
  interactiveGroups.push({ id: 'building3', group: b3 });

  // =========================================================================
  // 7. CAFETERIA (โรงอาหาร — Upper West near extended end of Building 1!)
  // =========================================================================
  const cafe = new THREE.Group();
  cafe.position.set(-30, 0, -20.5);
  {
    const floor = makeBox(17.2, 0.4, 11.2, concretePlinth, disposables, false, true);
    floor.position.y = 0.2;
    cafe.add(floor);

    // Back wall (stalls along west edge) + open airy canteen front
    const backWall = makeBox(2.2, 3.8, 10.4, wallCream, disposables);
    backWall.position.set(-7.1, 2.1, 0);
    cafe.add(backWall);

    const counter = makeBox(1.2, 1.15, 9.6, trimOrange, disposables);
    counter.position.set(-5.4, 0.78, 0);
    cafe.add(counter);

    for (const cx of [-7.0, -1.6, 3.2, 7.2]) {
      for (const cz of [-4.6, 4.6]) {
        const col = makeBox(0.38, 4.2, 0.38, metalLight, disposables);
        col.position.set(cx, 2.3, cz);
        cafe.add(col);
      }
    }

    // Colorful low-poly canteen tables visible inside
    const tableColors = [0xf97316, 0x38bdf8, 0xfacc15, 0x34d399];
    let tIdx = 0;
    for (const tx of [-2.2, 1.4, 5.0]) {
      for (const tz of [-2.8, 0.4, 3.4]) {
        const tMat = makeMat(disposables, { color: tableColors[tIdx % tableColors.length], roughness: 0.6 });
        const top = makeBox(1.9, 0.14, 1.2, tMat, disposables, false, true);
        top.position.set(tx, 0.9, tz);
        const leg = makeBox(1.3, 0.52, 0.75, metalPole, disposables, false, false);
        leg.position.set(tx, 0.55, tz);
        cafe.add(top, leg);
        tIdx++;
      }
    }

    const roof = makeHippedRoof(18.6, 12.2, 3.0, 0.72, coolGrayRoofMat, disposables);
    roof.position.y = 4.2;
    cafe.add(roof);

    // Warm interior ceiling lights at night
    for (const lz of [-2.2, 2.2]) {
      const bulb = makeBox(3.0, 0.16, 0.5, domeBulbMat, disposables, false, false);
      bulb.position.set(0.8, 4.05, lz);
      cafe.add(bulb);
    }

    const cafeLight = new THREE.PointLight(0xffd28a, 0, 24, 1.5);
    cafeLight.position.set(1.0, 3.5, 0);
    cafe.add(cafeLight);
    (cafe as unknown as { __cafeLight: THREE.PointLight }).__cafeLight = cafeLight;
  }
  const cafeteriaPointLight = (cafe as unknown as { __cafeLight: THREE.PointLight }).__cafeLight;
  scene.add(cafe);
  interactiveGroups.push({ id: 'cafeteria', group: cafe });

  // =========================================================================
  // 8. AUDITORIUM (หอประชุมสามพรานวิทยา — CENTER WEST, dark gray roof!)
  // =========================================================================
  const aud = new THREE.Group();
  aud.position.set(-29, 0, -3.5);
  {
    const base = makeBox(19.6, 0.65, 13.6, concretePlinth, disposables);
    base.position.y = 0.32;
    aud.add(base);

    const body = makeBox(18.6, 7.6, 12.6, wallCream, disposables);
    body.position.y = 4.45;
    aud.add(body);

    // Green-trimmed entrance canopy facing EAST toward football field
    const eastEntry = makeBox(2.4, 4.2, 5.8, wallPeach, disposables);
    eastEntry.position.set(10.0, 2.1, 0);
    const eastEntryRoof = makeGableRoof(3.4, 6.6, 1.5, trimGreen, disposables);
    eastEntryRoof.position.set(10.0, 4.2, 0);
    aud.add(eastEntry, eastEntryRoof);

    // Side green awning facing south courtyard
    const greenPorch = makeBox(17.2, 0.48, 2.0, trimGreen, disposables);
    greenPorch.position.set(0, 3.8, 7.0);
    aud.add(greenPorch);

    // Side red canopy along west edge
    const sideRed = makeBox(2.2, 4.2, 11.4, wallCream, disposables);
    sideRed.position.set(-10.1, 2.1, 0);
    const sideRedRoof = makeBox(2.6, 0.38, 12.2, redRoofMat, disposables);
    sideRedRoof.position.set(-10.1, 4.35, 0);
    aud.add(sideRed, sideRedRoof);

    // Tall windows on south & north facades
    addWindowRow(aud, 5, 3.1, 5.4, 0, 6.38, 1.4, 2.1, 0, trimGray, winWarmA, disposables);
    addWindowRow(aud, 5, 3.1, 4.8, 0, -6.38, 1.4, 3.2, Math.PI, trimGray, winWarmB, disposables);

    // Dark gray hipped roof
    const roof = makeHippedRoof(21.0, 14.8, 4.4, 0.72, darkGrayRoofMat, disposables);
    roof.position.y = 8.25;
    aud.add(roof);

    // Roof plaque reading "สามพรานวิทยา"
    const audSignMat = makeMat(disposables, {
      map: audSignTex,
      emissiveMap: audSignTex,
      emissive: 0xfff3c4,
      emissiveIntensity: 0.06,
      roughness: 0.4,
    });
    signMaterials.push(audSignMat);
    const plaque = makeBox(9.2, 0.3, 2.2, audSignMat, disposables, false, false);
    plaque.position.set(0, 10.9, 2.9);
    plaque.rotation.x = 0.52;
    aud.add(plaque);
  }
  scene.add(aud);
  interactiveGroups.push({ id: 'auditorium', group: aud });

  // =========================================================================
  // 9. WEST ORANGE-ROOF BUILDING (อาคารเรียน 3 แนวยาวหลังคาสีส้มอิฐฝั่งตะวันตก)
  // =========================================================================
  const westWing = new THREE.Group();
  westWing.position.set(-14, 0, 19);
  {
    const base = makeBox(10.0, 0.55, 31.8, concretePlinth, disposables);
    base.position.y = 0.27;
    westWing.add(base);

    const body = makeBox(9.2, 7.8, 31, wallPeach, disposables);
    body.position.y = 4.45;
    westWing.add(body);

    for (const fy of [2.6, 5.0, 7.4]) {
      const band = makeBox(9.6, 0.34, 31.4, trimOrange, disposables);
      band.position.y = fy;
      westWing.add(band);
    }

    // Windows facing East (football field & dome) and West
    for (let fl = 0; fl < 3; fl++) {
      const wy = 1.75 + fl * 2.4;
      addWindowRow(westWing, 10, 2.7, wy, 4.66, 0, 1.5, 1.15, Math.PI / 2, trimOrange, fl === 1 ? winWarmB : winWarmA, disposables);
      addWindowRow(westWing, 10, 2.7, wy, -4.66, 0, 1.5, 1.15, -Math.PI / 2, trimOrange, winWarmA, disposables);
    }

    const roof = makeHippedRoof(33.2, 11.2, 3.2, 0.85, terraRoofMat, disposables);
    roof.rotation.y = Math.PI / 2;
    roof.position.y = 8.35;
    westWing.add(roof);
  }
  scene.add(westWing);
  interactiveGroups.push({ id: 'westBuilding', group: westWing });

  // Cute small yellow-roofed pavilion between West Orange wing & Football field
  const smallYellowSala = new THREE.Group();
  smallYellowSala.position.set(-6.2, 0, 1);
  {
    const base = makeBox(4.4, 0.35, 5.4, concretePlinth, disposables);
    base.position.y = 0.17;
    const cols = [
      [-1.7, -2.1],
      [1.7, -2.1],
      [-1.7, 2.1],
      [1.7, 2.1],
    ];
    for (const [cx, cz] of cols) {
      const c = makeBox(0.28, 2.6, 0.28, wallCream, disposables);
      c.position.set(cx, 1.5, cz);
      smallYellowSala.add(c);
    }
    const r = makeHippedRoof(5.4, 6.4, 1.5, 0.45, yellowRoofMat, disposables);
    r.position.y = 2.8;
    smallYellowSala.add(base, r);
  }
  scene.add(smallYellowSala);

  // =========================================================================
  // 10. YELLOW-ROOFED BUILDINGS CLUSTER (กลุ่มอาคารสีเหลือง)
  // =========================================================================
  const yellowGroup = new THREE.Group();
  yellowGroup.position.set(-29, 0, 16.5);
  {
    // North yellow hall
    const bA = makeBox(7.2, 4.2, 10.4, wallYellow, disposables);
    bA.position.set(0, 2.1, -4.0);
    const rA = makeGableRoof(12.2, 8.2, 1.9, yellowRoofMat, disposables);
    rA.rotation.y = Math.PI / 2;
    rA.position.set(0, 4.2, -4.0);
    addWindowRow(yellowGroup, 3, 2.8, 2.1, 3.66, -4.0, 1.4, 1.2, Math.PI / 2, wallWhite, winWarmA, disposables);
    yellowGroup.add(bA, rA);

    // Middle yellow wing connecting west
    const bB = makeBox(11.6, 4.0, 5.8, wallCream, disposables);
    bB.position.set(-2.2, 2.0, 4.8);
    const rB = makeGableRoof(12.6, 6.8, 1.7, yellowRoofMat, disposables);
    rB.position.set(-2.2, 4.0, 4.8);
    addWindowRow(yellowGroup, 3, 2.8, 2.1, -2.2, 7.75, 1.4, 1.2, 0, wallWhite, winWarmB, disposables);
    yellowGroup.add(bB, rB);

    // South slim yellow building
    const bC = makeBox(5.6, 4.2, 11.5, wallCream, disposables);
    bC.position.set(0.4, 2.1, 17.5);
    const rC = makeGableRoof(12.6, 6.6, 1.7, yellowRoofMat, disposables);
    rC.rotation.y = Math.PI / 2;
    rC.position.set(0.4, 4.2, 17.5);
    yellowGroup.add(bC, rC);
  }
  scene.add(yellowGroup);
  interactiveGroups.push({ id: 'yellowBuilding', group: yellowGroup });

  // =========================================================================
  // 11. CURVED SOI SUKHAPHIBAN 10 (ถนนซอยสุขาภิบาล 10 โค้งที่มุมขวาบน)
  // =========================================================================
  const roadCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(29, 0, 108),
    new THREE.Vector3(29, 0, 62),
    new THREE.Vector3(29, 0, 22),
    new THREE.Vector3(29, 0, -14),
    new THREE.Vector3(31.5, 0, -28),
    new THREE.Vector3(39.5, 0, -39),
    new THREE.Vector3(44, 0, -76),
  ]);

  const roadGroup = new THREE.Group();
  {
    const mainRoadGeo = buildRoadRibbon(roadCurve, 8.8, 84, 0.08, 1);
    disposables.push(mainRoadGeo);
    const roadMat = makeMat(disposables, {
      map: roadTex,
      roughness: 0.9,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const roadMesh = new THREE.Mesh(mainRoadGeo, roadMat);
    roadMesh.receiveShadow = true;
    roadGroup.add(roadMesh);

    // Sidewalks flanking the curved road
    const leftSideGeo = buildRoadRibbon(roadCurve, 11.4, 84, 0.05, 1);
    disposables.push(leftSideGeo);
    const sideMesh = new THREE.Mesh(leftSideGeo, concretePlinth);
    sideMesh.receiveShadow = true;
    roadGroup.add(sideMesh);

    // Cross East-West road at top-right T-intersection
    const topRoadGeo = new THREE.PlaneGeometry(110, 7.6);
    topRoadGeo.rotateX(-Math.PI / 2);
    disposables.push(topRoadGeo);
    const topRoad = new THREE.Mesh(topRoadGeo, makeMat(disposables, { color: 0x484f59, roughness: 0.9 }));
    topRoad.position.set(78, 0.07, -38.5);
    topRoad.receiveShadow = true;
    roadGroup.add(topRoad);

    // Parallel secondary east residential alley (seen clearly on far right of aerial photo!)
    const alleyGeo = new THREE.PlaneGeometry(4.2, 160);
    alleyGeo.rotateX(-Math.PI / 2);
    disposables.push(alleyGeo);
    const alley = new THREE.Mesh(alleyGeo, makeMat(disposables, { color: 0x5c6470, roughness: 0.92 }));
    alley.position.set(54, 0.06, 20);
    alley.receiveShadow = true;
    roadGroup.add(alley);

    // Street name sign post ("ซอยสุขาภิบาล 10")
    const sPole = makeBox(0.16, 4.0, 0.16, metalPole, disposables);
    sPole.position.set(24.6, 2.0, -22.5);
    roadGroup.add(sPole);
    const sSignMat = makeMat(disposables, {
      map: streetSignTex,
      emissiveMap: streetSignTex,
      emissive: 0xbfdbfe,
      emissiveIntensity: 0.06,
      roughness: 0.4,
    });
    signMaterials.push(sSignMat);
    const sBoard = makeBox(0.12, 0.85, 3.2, sSignMat, disposables);
    sBoard.position.set(24.6, 3.9, -22.5);
    roadGroup.add(sBoard);

    // Street lamps along Soi Sukhaphiban 10 (glow brightly at night!)
    const lampTs = [0.22, 0.34, 0.46, 0.58, 0.7, 0.82];
    const up = new THREE.Vector3(0, 1, 0);
    lampTs.forEach((t, idx) => {
      const pt = roadCurve.getPointAt(t);
      const tan = roadCurve.getTangentAt(t).normalize();
      const right = new THREE.Vector3().crossVectors(tan, up).normalize();
      const side = idx % 2 === 0 ? -1 : 1;
      const lampPos = pt.clone().addScaledVector(right, side * 5.0);

      const lamp = createStreetLamp(6.6, metalPole, lampBulbMat, glowTex, -side, disposables, lampHalos);
      lamp.position.set(lampPos.x, 0.12, lampPos.z);
      roadGroup.add(lamp);

      const pLight = new THREE.PointLight(0xffcb78, 0, 26, 1.5);
      pLight.position.set(pt.x, 5.8, pt.z);
      roadGroup.add(pLight);
      streetPointLights.push(pLight);
    });

    // Inside campus walkway lamps
    for (const [lx, lz, dir] of [
      [-6, -24, 1],
      [10, -24, 1],
      [-7.5, 10, 1],
      [23.5, 18, -1],
      [12, 34, -1],
    ] as Array<[number, number, number]>) {
      const cl = createStreetLamp(4.8, metalPole, lampBulbMat, glowTex, dir, disposables, lampHalos);
      cl.position.set(lx, 0, lz);
      scene.add(cl);
    }
  }
  scene.add(roadGroup);
  interactiveGroups.push({ id: 'road', group: roadGroup });

  // =========================================================================
  // 12. PERIMETER FENCE, GATE & SCHOOL SIGN (มุมขวาบน)
  // =========================================================================
  const fenceGroup = new THREE.Group();
  const addFenceSpan = (x1: number, z1: number, x2: number, z2: number, segments: number) => {
    const dx = (x2 - x1) / segments;
    const dz = (z2 - z1) / segments;
    const spanLen = Math.hypot(dx, dz);
    const angle = Math.atan2(dz, dx);
    for (let i = 0; i <= segments; i++) {
      const px = x1 + dx * i;
      const pz = z1 + dz * i;
      const pillar = makeBox(0.5, 2.2, 0.5, wallWhite, disposables);
      pillar.position.set(px, 1.1, pz);
      fenceGroup.add(pillar);
      if (i < segments) {
        const mx = px + dx / 2;
        const mz = pz + dz / 2;
        const wall = makeBox(spanLen - 0.2, 1.5, 0.24, wallCream, disposables);
        wall.position.set(mx, 0.75, mz);
        wall.rotation.y = -angle;
        fenceGroup.add(wall);
      }
    }
  };
  addFenceSpan(24.0, -24, 24.0, 49, 12);
  addFenceSpan(-36, 49, 24.0, 49, 10);
  addFenceSpan(-45, -36, -45, 49, 12);
  scene.add(fenceGroup);

  const gateGroup = new THREE.Group();
  gateGroup.position.set(30.2, 0, -33.2);
  gateGroup.rotation.y = -0.35;
  {
    for (const gz of [-4.2, 4.2]) {
      const pillar = makeBox(1.5, 4.8, 1.5, wallWhite, disposables);
      pillar.position.set(0, 2.4, gz);
      gateGroup.add(pillar);
      const cap = makeBox(1.8, 0.42, 1.8, goldMat, disposables);
      cap.position.set(0, 4.85, gz);
      gateGroup.add(cap);
    }
    const archBeam = makeBox(1.2, 0.95, 10.0, trimBlue, disposables);
    archBeam.position.set(0, 5.1, 0);
    gateGroup.add(archBeam);

    const signMat = makeMat(disposables, {
      map: signTex,
      emissiveMap: signTex,
      emissive: 0xfff3c4,
      emissiveIntensity: 0.08,
      roughness: 0.35,
    });
    signMaterials.push(signMat);
    const signBoard = makeBox(0.28, 2.15, 8.6, signMat, disposables);
    signBoard.position.set(0.3, 6.2, 0);
    gateGroup.add(signBoard);

    // Guardhouse (ป้อมยาม)
    const guard = makeBox(2.4, 2.6, 2.4, wallCream, disposables);
    guard.position.set(-2.2, 1.3, -5.2);
    const guardRoof = makeHippedRoof(3.0, 3.0, 0.9, 0.4, blueRoofMat, disposables);
    guardRoof.position.set(-2.2, 2.6, -5.2);
    gateGroup.add(guard, guardRoof);
  }
  const gatePointLight = new THREE.PointLight(0xffe19c, 0, 24, 1.5);
  gatePointLight.position.set(2.8, 5.0, 0);
  gateGroup.add(gatePointLight);
  scene.add(gateGroup);
  interactiveGroups.push({ id: 'gate', group: gateGroup });

  // =========================================================================
  // 13. NEIGHBORING HOUSES (East across road, West edge & South edge — just like the model!)
  // =========================================================================
  const houseWalls = [0xfef3c7, 0xe2e8f0, 0xf5e8d6, 0xede9fe, 0xdcfce7, 0xfce7f3];
  const houseRoofs = [0x6b7280, 0x7c533c, 0x5c7ea3, 0x475569, 0x8d4a3a, 0x3f6b7d];
  const addNeighborhoodHouse = (x: number, z: number, w: number, d: number, h: number, rotY: number, idx: number) => {
    const hGroup = new THREE.Group();
    hGroup.position.set(x, 0, z);
    hGroup.rotation.y = rotY;
    const body = makeBox(w, h, d, makeMat(disposables, { color: houseWalls[idx % houseWalls.length], roughness: 0.8 }), disposables);
    body.position.y = h / 2;
    const win = makeBox(w * 0.45, h * 0.35, 0.2, idx % 2 === 0 ? winWarmA : winWarmB, disposables, false, false);
    win.position.set(0, h * 0.55, d / 2 + 0.02);
    const roof = makeHippedRoof(w + 1.1, d + 1.1, 2.0, 0.55, makeMat(disposables, { color: houseRoofs[idx % houseRoofs.length], roughness: 0.65 }), disposables);
    roof.position.y = h;
    hGroup.add(body, win, roof);
    scene.add(hGroup);
  };

  // East row between Soi Sukhaphiban 10 & parallel alley (X ~ 42)
  const eastHouses: Array<[number, number, number, number, number]> = [
    [42.5, -20, 7.5, 7.5, 3.8],
    [42.5, -10, 8.2, 6.8, 3.6],
    [42.5, 0, 8.8, 7.6, 4.2],
    [42.5, 11, 8.2, 8.5, 3.8],
    [42.5, 22, 8.6, 7.4, 3.6],
    [42.5, 32, 7.8, 7.2, 3.8],
    [42.5, 42, 8.2, 8.0, 3.8],
    [42.5, 53, 8.4, 7.4, 3.6],
  ];
  eastHouses.forEach(([x, z, w, d, h], i) => addNeighborhoodHouse(x, z, w, d, h, 0, i));

  // Far east houses beyond alley
  for (let i = 0; i < 6; i++) {
    addNeighborhoodHouse(65, -22 + i * 14, 9.5, 8.5, 4.0, 0, i + 3);
  }

  // West slim red-roofed low building + small neighborhood homes
  const slimRed = new THREE.Group();
  slimRed.position.set(-41, 0, 16);
  {
    const b = makeBox(4.0, 3.2, 22, wallCream, disposables);
    b.position.y = 1.6;
    const r = makeHippedRoof(23, 4.8, 1.4, 0.85, redRoofMat, disposables);
    r.rotation.y = Math.PI / 2;
    r.position.y = 3.2;
    slimRed.add(b, r);
  }
  scene.add(slimRed);

  const westHomes: Array<[number, number, number, number, number]> = [
    [-35, 28, 7.2, 6.4, 3.4],
    [-35, 37, 8.0, 6.8, 3.4],
    [-34, 46, 6.8, 6.2, 3.2],
    [-25, 44, 6.2, 7.2, 3.2],
    [-36, 12, 6.6, 5.8, 3.4],
    [-35, 6, 7.0, 5.4, 3.2],
    [-16, 57, 8.0, 7.2, 3.5],
    [-4, 58, 8.4, 6.8, 3.6],
    [10, 58, 7.8, 7.2, 3.4],
  ];
  westHomes.forEach(([x, z, w, d, h], i) => addNeighborhoodHouse(x, z, w, d, h, 0, i + 1));

  // Two cute parked white vans near east-side house yard (seen in bottom-right of diorama!)
  for (const vx of [41.0, 43.2]) {
    const van = createLowPolyCar(0xf8fafc, disposables, headlightMat, taillightMat, true);
    van.position.set(vx, 0.08, 49.5);
    van.scale.setScalar(0.84);
    scene.add(van);
  }

  // =========================================================================
  // 14. ANIMATED LOW-POLY CARS ON CURVED SOI SUKHAPHIBAN 10
  // =========================================================================
  const cars: AnimatedCar[] = [];
  const carConfigs: Array<{ laneOffset: number; t: number; speed: number; dir: 1 | -1; color: number }> = [
    { laneOffset: -2.1, t: 0.12, speed: 0.042, dir: 1, color: 0xf8fafc },
    { laneOffset: -2.1, t: 0.48, speed: 0.036, dir: 1, color: 0xfacc15 },
    { laneOffset: 2.1, t: 0.72, speed: 0.044, dir: -1, color: 0x3b82f6 },
    { laneOffset: 2.1, t: 0.28, speed: 0.038, dir: -1, color: 0x1e293b },
  ];
  for (const cfg of carConfigs) {
    const car = createLowPolyCar(cfg.color, disposables, headlightMat, taillightMat);
    car.scale.setScalar(0.88);
    scene.add(car);
    cars.push({
      group: car,
      laneOffset: cfg.laneOffset,
      speed: cfg.speed,
      direction: cfg.dir,
      t: cfg.t,
    });
  }

  return {
    interactiveGroups,
    nightRig: {
      windowMaterials,
      lampBulbMaterials,
      lampHalos,
      domeLightMaterials,
      signMaterials,
      headlightMaterials,
      taillightMaterials,
      streetPointLights,
      domePointLights,
      gatePointLight,
      cafeteriaPointLight,
    },
    flagMesh,
    flagBasePositions,
    cars,
    roadCurve,
    disposables,
  };
}
