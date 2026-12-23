import * as THREE from 'three';

export interface FoliageResult {
  clouds: THREE.Group[];
  stars: THREE.Points;
  starMaterial: THREE.PointsMaterial;
  cloudMaterials: THREE.MeshStandardMaterial[];
  moon: THREE.Mesh;
  moonMaterial: THREE.MeshStandardMaterial;
  disposables: Array<THREE.BufferGeometry | THREE.Material | THREE.Texture>;
}

/**
 * Populates instanced composite low-poly trees aligned with Samphran Witthaya's
 * real tree rows (north of field, east fence promenade, west edge of field,
 * behind Building 3, around the northern pond, and surrounding green canopy).
 */
export function buildFoliageAndSky(scene: THREE.Scene): FoliageResult {
  const disposables: Array<THREE.BufferGeometry | THREE.Material | THREE.Texture> = [];

  let seed = 424291;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const treeCoords: Array<{ x: number; z: number; scale: number; kind: 'round' | 'blossom' | 'pine' }> = [];

  // Lush trees framing the north edge of the football field (clear of parking lot & ห้องปกครอง!)
  for (let x = -4; x <= 2; x += 3.8) {
    treeCoords.push({ x, z: -21.6 + (rand() - 0.5) * 0.4, scale: 0.85 + rand() * 0.2, kind: rand() > 0.72 ? 'blossom' : 'round' });
  }
  // Accent rain trees framing the upper-west courtyard between Building 1, Cafeteria & Football field
  treeCoords.push({ x: -12.5, z: -20.0, scale: 1.35, kind: 'round' });
  treeCoords.push({ x: -17.5, z: -18.5, scale: 1.15, kind: 'blossom' });
  treeCoords.push({ x: -24.5, z: -29.0, scale: 1.15, kind: 'round' });

  // Shaded row along EAST fence between football field/dome & Soi Sukhaphiban 10
  for (let z = -19; z <= 38; z += 4.8) {
    treeCoords.push({ x: 22.8 + (rand() - 0.5) * 0.5, z, scale: 0.85 + rand() * 0.22, kind: rand() > 0.75 ? 'blossom' : 'round' });
  }

  // Row along WEST edge of football field & dome (next to tall West Orange building)
  for (let z = -15; z <= 14; z += 5.0) {
    if (Math.abs(z - 1) < 3.2) continue; // Keep clear of small yellow sala
    treeCoords.push({ x: -7.2 + (rand() - 0.5) * 0.5, z, scale: 0.82 + rand() * 0.2, kind: rand() > 0.75 ? 'blossom' : 'round' });
  }
  // Trees flanking Dome west corner
  treeCoords.push({ x: -7.8, z: 20.5, scale: 0.95, kind: 'round' });
  treeCoords.push({ x: -7.8, z: 29.0, scale: 0.92, kind: 'round' });

  // Trees along SOUTH edge behind Building 3
  for (let x = -17; x <= 21; x += 5.0) {
    treeCoords.push({ x, z: 50.6 + (rand() - 0.5) * 0.6, scale: 0.86 + rand() * 0.22, kind: rand() > 0.72 ? 'blossom' : 'round' });
  }

  // Lush trees framing the northern pond behind Building 1
  const pondTrees: Array<[number, number, number]> = [
    [-28, -46, 1.25],
    [-24, -56, 1.35],
    [-14, -57, 1.2],
    [-5, -54, 1.3],
    [1, -48, 1.05],
    [18, -46, 1.15],
    [27, -45, 1.1],
    [-38, -40, 1.2],
  ];
  for (const [x, z, scale] of pondTrees) {
    treeCoords.push({ x, z, scale, kind: 'round' });
  }

  // Outer lush surrounding Thailand greenery (leaving road corridors clear)
  for (let i = 0; i < 66; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = 70 + rand() * 72;
    const tx = Math.cos(angle) * dist;
    const tz = Math.sin(angle) * dist;
    if (tx > 22 && tx < 50) continue;
    if (tx > 48 && tx < 62 && tz > -30) continue;
    treeCoords.push({
      x: tx,
      z: tz,
      scale: 1.05 + rand() * 0.65,
      kind: rand() > 0.72 ? 'pine' : 'round',
    });
  }

  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.38, 2.2, 6);
  const canopyRoundGeo = new THREE.DodecahedronGeometry(1.65, 0);
  const canopyUpperGeo = new THREE.DodecahedronGeometry(1.15, 0);
  const pineLowerGeo = new THREE.ConeGeometry(1.8, 2.8, 6);
  const pineUpperGeo = new THREE.ConeGeometry(1.25, 2.2, 6);
  disposables.push(trunkGeo, canopyRoundGeo, canopyUpperGeo, pineLowerGeo, pineUpperGeo);

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7c5338, roughness: 0.92, metalness: 0.0 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0.0 });
  const pineMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, metalness: 0.0 });
  disposables.push(trunkMat, leafMat, pineMat);

  const roundList = treeCoords.filter((t) => t.kind === 'round' || t.kind === 'blossom');
  const pineList = treeCoords.filter((t) => t.kind === 'pine');

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
  trunks.castShadow = true;
  trunks.receiveShadow = true;
  treeCoords.forEach((t, i) => {
    dummy.position.set(t.x, 1.1 * t.scale, t.z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.setScalar(t.scale);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
  });
  trunks.computeBoundingSphere();
  scene.add(trunks);

  const greenPalette = [0x3c9e48, 0x4ca94f, 0x338641, 0x5db656, 0x4c9644];
  const blossomPalette = [0xf6a9c4, 0xf9bfd4, 0xee8fb2];

  const mainCrowns = new THREE.InstancedMesh(canopyRoundGeo, leafMat, roundList.length);
  const topCrowns = new THREE.InstancedMesh(canopyUpperGeo, leafMat, roundList.length);
  mainCrowns.castShadow = true;
  topCrowns.castShadow = true;

  roundList.forEach((t, i) => {
    const yaw = rand() * Math.PI * 2;
    dummy.position.set(t.x, 2.9 * t.scale, t.z);
    dummy.rotation.set(rand() * 0.2, yaw, rand() * 0.2);
    dummy.scale.set(t.scale * 1.1, t.scale * 0.88, t.scale);
    dummy.updateMatrix();
    mainCrowns.setMatrixAt(i, dummy.matrix);

    dummy.position.set(t.x + (rand() - 0.5) * 0.4, 3.85 * t.scale, t.z + (rand() - 0.5) * 0.4);
    dummy.rotation.set(rand() * 0.3, yaw + 1.2, rand() * 0.3);
    dummy.scale.setScalar(t.scale);
    dummy.updateMatrix();
    topCrowns.setMatrixAt(i, dummy.matrix);

    const pal = t.kind === 'blossom' ? blossomPalette : greenPalette;
    color.setHex(pal[Math.floor(rand() * pal.length)]);
    mainCrowns.setColorAt(i, color);
    color.offsetHSL(0, 0.02, 0.05);
    topCrowns.setColorAt(i, color);
  });
  mainCrowns.computeBoundingSphere();
  topCrowns.computeBoundingSphere();
  if (mainCrowns.instanceColor) mainCrowns.instanceColor.needsUpdate = true;
  if (topCrowns.instanceColor) topCrowns.instanceColor.needsUpdate = true;
  scene.add(mainCrowns, topCrowns);

  const pineLower = new THREE.InstancedMesh(pineLowerGeo, pineMat, pineList.length);
  const pineUpper = new THREE.InstancedMesh(pineUpperGeo, pineMat, pineList.length);
  pineLower.castShadow = true;
  pineUpper.castShadow = true;

  pineList.forEach((t, i) => {
    const yaw = rand() * Math.PI * 2;
    dummy.position.set(t.x, 2.6 * t.scale, t.z);
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.setScalar(t.scale);
    dummy.updateMatrix();
    pineLower.setMatrixAt(i, dummy.matrix);

    dummy.position.set(t.x, 4.1 * t.scale, t.z);
    dummy.rotation.set(0, yaw + 0.5, 0);
    dummy.scale.setScalar(t.scale);
    dummy.updateMatrix();
    pineUpper.setMatrixAt(i, dummy.matrix);

    color.setHex(rand() > 0.5 ? 0x2d7f4b : 0x3b9154);
    pineLower.setColorAt(i, color);
    color.offsetHSL(0, 0.02, 0.06);
    pineUpper.setColorAt(i, color);
  });
  pineLower.computeBoundingSphere();
  pineUpper.computeBoundingSphere();
  if (pineLower.instanceColor) pineLower.instanceColor.needsUpdate = true;
  if (pineUpper.instanceColor) pineUpper.instanceColor.needsUpdate = true;
  scene.add(pineLower, pineUpper);

  // Ornamental shrubs around Flagpole & along Building 1 front seating area
  const bushGeo = new THREE.DodecahedronGeometry(0.65, 0);
  const bushMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 });
  disposables.push(bushGeo, bushMat);
  const bushCoords: Array<[number, number, number]> = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    bushCoords.push([7 + Math.cos(a) * 3.1, 35.0 + Math.sin(a) * 3.1, 0.62]);
  }
  for (let x = -18; x <= 2; x += 4.2) {
    bushCoords.push([x, -29.8, 0.52]);
  }
  // Cute flower hedge separating parking lot from football field north curb
  for (let x = 3.5; x <= 16.5; x += 3.2) {
    bushCoords.push([x, -21.2, 0.55]);
  }
  const bushes = new THREE.InstancedMesh(bushGeo, bushMat, bushCoords.length);
  bushCoords.forEach(([x, z, s], i) => {
    dummy.position.set(x, s * 0.55, z);
    dummy.rotation.set(0, rand() * Math.PI, 0);
    dummy.scale.set(s * 1.35, s * 0.8, s * 1.1);
    dummy.updateMatrix();
    bushes.setMatrixAt(i, dummy.matrix);
    color.setHex(i % 4 === 0 ? 0xf472b6 : i % 6 === 0 ? 0xfbbf24 : 0x45a34e);
    bushes.setColorAt(i, color);
  });
  bushes.computeBoundingSphere();
  if (bushes.instanceColor) bushes.instanceColor.needsUpdate = true;
  scene.add(bushes);

  // Drifting low-poly clouds
  const clouds: THREE.Group[] = [];
  const cloudMaterials: THREE.MeshStandardMaterial[] = [];
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.95,
    transparent: true,
    opacity: 0.9,
  });
  cloudMaterials.push(cloudMat);
  const puffGeo = new THREE.DodecahedronGeometry(3.8, 0);
  disposables.push(cloudMat, puffGeo);

  const cloudSeeds: Array<[number, number, number, number]> = [
    [-46, 38, -32, 1.1],
    [22, 42, -44, 1.2],
    [52, 36, 12, 0.95],
    [-26, 40, 42, 1.0],
    [6, 44, -2, 1.15],
  ];
  for (const [cx, cy, cz, cs] of cloudSeeds) {
    const cloud = new THREE.Group();
    cloud.position.set(cx, cy, cz);
    for (const [ox, oy, oz, os] of [
      [0, 0, 0, 1.0],
      [-3.5, -0.5, 0.5, 0.72],
      [3.6, -0.4, -0.4, 0.78],
      [1.2, 1.0, 0.8, 0.65],
    ]) {
      const puff = new THREE.Mesh(puffGeo, cloudMat);
      puff.position.set(ox, oy, oz);
      puff.scale.set(os * 1.2, os * 0.72, os);
      cloud.add(puff);
    }
    cloud.scale.setScalar(cs);
    scene.add(cloud);
    clouds.push(cloud);
  }

  // Night starfield & moon
  const starCount = 420;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 165 + rand() * 80;
    const theta = rand() * Math.PI * 2;
    const phi = 0.08 + rand() * (Math.PI * 0.44);
    starPos[i * 3] = Math.cos(theta) * Math.cos(phi) * r;
    starPos[i * 3 + 1] = Math.sin(phi) * r;
    starPos[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMaterial = new THREE.PointsMaterial({
    color: 0xfef9c3,
    size: 1.5,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  disposables.push(starGeo, starMaterial);
  const stars = new THREE.Points(starGeo, starMaterial);
  scene.add(stars);

  const moonGeo = new THREE.SphereGeometry(4.2, 16, 12);
  const moonMaterial = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfde68a,
    emissiveIntensity: 0.9,
    roughness: 0.9,
    transparent: true,
    opacity: 0.0,
  });
  disposables.push(moonGeo, moonMaterial);
  const moon = new THREE.Mesh(moonGeo, moonMaterial);
  moon.position.set(-70, 52, -75);
  scene.add(moon);

  return {
    clouds,
    stars,
    starMaterial,
    cloudMaterials,
    moon,
    moonMaterial,
    disposables,
  };
}
