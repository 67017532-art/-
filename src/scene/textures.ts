import * as THREE from 'three';

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  isColor = true,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = maxAnisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Football field & oval terracotta running track texture (oriented NORTH-SOUTH tall!).
 */
export function createTrackFieldTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 680;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Surrounding lush green lawn
  ctx.fillStyle = '#6db660';
  ctx.fillRect(0, 0, w, h);

  const cx = w / 2;
  const cy = h / 2;
  const outerRx = 310;
  const outerRy = 486;
  const trackWidth = 64;

  // Concrete rim curb
  ctx.beginPath();
  drawVerticalStadium(ctx, cx, cy, outerRx + 8, outerRy + 8);
  ctx.fillStyle = '#ddd7cb';
  ctx.fill();

  // Outer terracotta-red running track
  ctx.beginPath();
  drawVerticalStadium(ctx, cx, cy, outerRx, outerRy);
  ctx.fillStyle = '#cb6646';
  ctx.fill();

  // Subtle alternate lane shading
  const lanes = 6;
  for (let i = 0; i < lanes; i++) {
    const inset = (i / lanes) * trackWidth;
    ctx.beginPath();
    drawVerticalStadium(ctx, cx, cy, outerRx - inset, outerRy - inset);
    ctx.fillStyle = i % 2 === 1 ? '#bf5b3c' : '#d16d4c';
    ctx.fill();
  }

  // Crisp white running lane markings
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i <= lanes; i++) {
    const inset = (i / lanes) * trackWidth;
    ctx.beginPath();
    drawVerticalStadium(ctx, cx, cy, outerRx - inset, outerRy - inset);
    ctx.stroke();
  }

  // Start / finish line on east straight
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx + outerRx - trackWidth, cy);
  ctx.lineTo(cx + outerRx, cy);
  ctx.stroke();

  // Inner football turf cutout
  const innerRx = outerRx - trackWidth - 10;
  const innerRy = outerRy - trackWidth - 10;
  ctx.save();
  ctx.beginPath();
  drawVerticalStadium(ctx, cx, cy, innerRx, innerRy);
  ctx.clip();

  // Striped mowed lawn (horizontal stripes running across field)
  const stripeCount = 16;
  const topEdge = cy - innerRy;
  const totalH = innerRy * 2;
  const stripeH = totalH / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#57ad4c' : '#4a9f41';
    ctx.fillRect(cx - innerRx, topEdge + i * stripeH, innerRx * 2, stripeH + 1);
  }
  ctx.restore();

  // White inner curb
  ctx.beginPath();
  drawVerticalStadium(ctx, cx, cy, innerRx + 3, innerRy + 3);
  ctx.strokeStyle = '#e8e3d9';
  ctx.lineWidth = 5;
  ctx.stroke();

  // Football pitch markings (North-South)
  const pW = 396;
  const pH = 668;
  const px = cx - pW / 2;
  const py = cy - pH / 2;

  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 4;
  ctx.strokeRect(px, py, pW, pH);

  // Halfway line
  ctx.beginPath();
  ctx.moveTo(px, cy);
  ctx.lineTo(px + pW, cy);
  ctx.stroke();

  // Center circle & spot
  ctx.beginPath();
  ctx.arc(cx, cy, 52, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  // North & South penalty areas
  const penW = 216;
  const penH = 92;
  const goalBoxW = 104;
  const goalBoxH = 34;
  // North penalty box
  ctx.strokeRect(cx - penW / 2, py, penW, penH);
  ctx.strokeRect(cx - goalBoxW / 2, py, goalBoxW, goalBoxH);
  // South penalty box
  ctx.strokeRect(cx - penW / 2, py + pH - penH, penW, penH);
  ctx.strokeRect(cx - goalBoxW / 2, py + pH - goalBoxH, goalBoxW, goalBoxH);

  // Penalty arcs
  ctx.beginPath();
  ctx.arc(cx, py + 62, 46, Math.PI * 0.18, Math.PI * 0.82);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, py + pH - 62, 46, -Math.PI * 0.82, -Math.PI * 0.18);
  ctx.stroke();

  return finalizeTexture(canvas, maxAnisotropy, true);
}

function drawVerticalStadium(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
) {
  const straightHalf = Math.max(0, ry - rx);
  ctx.moveTo(cx - rx, cy - straightHalf);
  ctx.arc(cx, cy - straightHalf, rx, Math.PI, 0);
  ctx.lineTo(cx + rx, cy + straightHalf);
  ctx.arc(cx, cy + straightHalf, rx, 0, Math.PI);
  ctx.closePath();
}

/**
 * Building 1 white roof with soft horizontal pink stripes (matching user prompt).
 */
export function createPinkStripedRoofTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8f5f7';
  ctx.fillRect(0, 0, 512, 256);

  const stripePositions = [22, 68, 116, 164, 210];
  for (const y of stripePositions) {
    ctx.fillStyle = '#f2adc6';
    ctx.fillRect(0, y, 512, 22);
    ctx.fillStyle = '#f8cdda';
    ctx.fillRect(0, y + 4, 512, 6);
  }

  ctx.strokeStyle = 'rgba(175, 145, 160, 0.25)';
  ctx.lineWidth = 2;
  for (let x = 0; x < 512; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }

  return finalizeTexture(canvas, maxAnisotropy, true);
}

/**
 * Ribbed terracotta orange roof texture for Dome & Buildings 3 / West Wing.
 */
export function createTerracottaRoofTexture(
  maxAnisotropy: number,
  baseColor = '#d46342',
  ribColor = '#b4492d',
  repeatX = 3,
  repeatY = 1,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = 'rgba(255, 225, 200, 0.12)';
    ctx.fillRect(0, y, 256, 8);
    ctx.fillStyle = ribColor;
    ctx.fillRect(0, y + 28, 256, 4);
  }

  ctx.fillStyle = 'rgba(95, 32, 16, 0.18)';
  for (let x = 0; x < 256; x += 16) {
    ctx.fillRect(x, 0, 2, 256);
  }

  return finalizeTexture(canvas, maxAnisotropy, true, repeatX, repeatY);
}

/**
 * Blue/slate metal roof for Building 2.
 */
export function createBlueRoofTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#5a7896';
  ctx.fillRect(0, 0, 256, 256);

  for (let x = 0; x < 256; x += 22) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fillRect(x, 0, 6, 256);
    ctx.fillStyle = 'rgba(24, 42, 64, 0.22)';
    ctx.fillRect(x + 18, 0, 4, 256);
  }
  for (let y = 0; y < 256; y += 64) {
    ctx.fillStyle = 'rgba(24, 42, 64, 0.16)';
    ctx.fillRect(0, y, 256, 3);
  }

  return finalizeTexture(canvas, maxAnisotropy, true, 2, 1);
}

/**
 * Asphalt road texture for Soi Sukhaphiban 10 (East road).
 */
export function createRoadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#484f59';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 4200; i++) {
    const gx = Math.random() * 512;
    const gy = Math.random() * 512;
    const shade = 64 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgb(${shade},${shade + 4},${shade + 8})`;
    ctx.fillRect(gx, gy, 2, 2);
  }

  // White edge lines
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(26, 0, 9, 512);
  ctx.fillRect(477, 0, 9, 512);

  // Dashed center lines (matching Thai soi markings)
  ctx.fillStyle = '#f8fafc';
  for (let y = 24; y < 512; y += 128) {
    ctx.fillRect(250, y, 12, 62);
  }

  return finalizeTexture(canvas, maxAnisotropy, true, 1, 7);
}

/**
 * Auditorium roof emblem / facade sign ("สามพรานวิทยา")
 */
export function createAuditoriumSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 112;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#fefbf2';
  ctx.fillRect(0, 0, 512, 112);
  ctx.strokeStyle = '#6b4f2b';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 104);

  ctx.fillStyle = '#18345e';
  ctx.font = 'bold 50px "Prompt", "Anuphan", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('สามพรานวิทยา', 256, 58);

  return finalizeTexture(canvas, maxAnisotropy, true);
}

/**
 * Thai school entrance sign texture.
 */
export function createSchoolSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#18345e';
  ctx.fillRect(0, 0, 768, 192);

  ctx.strokeStyle = '#f5c451';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 748, 172);

  ctx.strokeStyle = '#f4a6c2';
  ctx.lineWidth = 3;
  ctx.strokeRect(22, 22, 724, 148);

  ctx.beginPath();
  ctx.arc(90, 96, 44, 0, Math.PI * 2);
  ctx.fillStyle = '#f5c451';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(90, 96, 36, 0, Math.PI * 2);
  ctx.fillStyle = '#1e4278';
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 28px "Prompt", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('สว', 90, 98);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 54px "Prompt", "Anuphan", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('โรงเรียนสามพรานวิทยา', 426, 78);

  ctx.fillStyle = '#fde68a';
  ctx.font = '600 24px "Prompt", sans-serif';
  ctx.fillText('SAMPHRAN WITTHAYA SCHOOL', 426, 134);

  return finalizeTexture(canvas, maxAnisotropy, true);
}

/**
 * Thai tricolor flag (ธงไตรรงค์).
 */
export function createThaiFlagTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 180;
  const ctx = canvas.getContext('2d')!;

  const stripeH = 180 / 6;
  ctx.fillStyle = '#d32f2f';
  ctx.fillRect(0, 0, 256, stripeH);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, stripeH, 256, stripeH);
  ctx.fillStyle = '#1d3c78';
  ctx.fillRect(0, stripeH * 2, 256, stripeH * 2);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, stripeH * 4, 256, stripeH);
  ctx.fillStyle = '#d32f2f';
  ctx.fillRect(0, stripeH * 5, 256, stripeH);

  return finalizeTexture(canvas, maxAnisotropy, true);
}

/**
 * Multipurpose dome court texture.
 */
export function createDomeCourtTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#cbc6bc';
  ctx.fillRect(0, 0, 512, 320);

  ctx.fillStyle = '#4a8e8d';
  ctx.fillRect(34, 28, 444, 264);

  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 4;
  ctx.strokeRect(34, 28, 444, 264);

  ctx.beginPath();
  ctx.moveTo(256, 28);
  ctx.lineTo(256, 292);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(256, 160, 34, 0, Math.PI * 2);
  ctx.fillStyle = '#d66642';
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#d66642';
  ctx.fillRect(34, 108, 86, 104);
  ctx.strokeRect(34, 108, 86, 104);
  ctx.fillRect(392, 108, 86, 104);
  ctx.strokeRect(392, 108, 86, 104);

  return finalizeTexture(canvas, maxAnisotropy, true);
}

/**
 * Road signage texture for Soi Sukhaphiban 10.
 */
export function createStreetSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(0, 0, 384, 96);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 372, 84);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px "Prompt", "Anuphan", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ซอยสุขาภิบาล 10', 192, 50);

  return finalizeTexture(canvas, maxAnisotropy, true);
}

/**
 * Soft radial glow sprite texture for night lamps.
 */
export function createGlowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    2,
    size / 2,
    size / 2,
    size / 2,
  );
  grad.addColorStop(0, 'rgba(255, 240, 185, 0.95)');
  grad.addColorStop(0.35, 'rgba(255, 210, 120, 0.45)');
  grad.addColorStop(0.7, 'rgba(255, 180, 80, 0.12)');
  grad.addColorStop(1, 'rgba(255, 170, 60, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Subtle lawn grass texture.
 */
export function createGrassTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#7bbf68';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 650; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const w = 6 + Math.random() * 14;
    const h = 4 + Math.random() * 10;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(98, 170, 82, 0.25)' : 'rgba(150, 212, 118, 0.22)';
    ctx.fillRect(x, y, w, h);
  }

  return finalizeTexture(canvas, maxAnisotropy, true, 16, 16);
}

/**
 * Signboard texture for ห้องปกครอง (Student Affairs Office).
 */
export function createDisciplineSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#18345e';
  ctx.fillRect(0, 0, 384, 96);
  ctx.strokeStyle = '#f5c451';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 372, 84);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px "Prompt", "Anuphan", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ห้องปกครอง', 192, 50);

  return finalizeTexture(canvas, maxAnisotropy, true);
}

/**
 * Painted asphalt parking lot texture with crisp white stall markings & P icon.
 */
export function createParkingLotTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#4e5662';
  ctx.fillRect(0, 0, 512, 256);

  // Subtle surface grain
  for (let i = 0; i < 1600; i++) {
    const gx = Math.random() * 512;
    const gy = Math.random() * 256;
    const shade = 70 + Math.floor(Math.random() * 24);
    ctx.fillStyle = `rgb(${shade},${shade + 4},${shade + 8})`;
    ctx.fillRect(gx, gy, 2, 2);
  }

  // Outer perimeter line
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 492, 236);

  // 5 parking stall dividers along the south side
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 5;
  const stalls = 5;
  const stallW = 492 / stalls;
  for (let i = 1; i < stalls; i++) {
    const x = 10 + i * stallW;
    ctx.beginPath();
    ctx.moveTo(x, 82);
    ctx.lineTo(x, 246);
    ctx.stroke();
  }

  // Painted yellow P emblem on drive aisle
  ctx.fillStyle = 'rgba(250, 204, 21, 0.85)';
  ctx.font = 'bold 42px "Prompt", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('P', 44, 48);

  return finalizeTexture(canvas, maxAnisotropy, true);
}

