import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CAMPUS_LOCATIONS, CampusLocation, LocationId, OVERVIEW_CAMERA } from '../data/campusData';
import { buildCampus } from './buildings';
import { buildFoliageAndSky } from './foliage';
import { createGrassTexture } from './textures';

export interface LabelScreenPos {
  id: LocationId;
  x: number;
  y: number;
  visible: boolean;
}

export interface SchoolSceneCallbacks {
  onSelectLocation: (id: LocationId) => void;
  onUpdateLabels: (positions: LabelScreenPos[]) => void;
  onWebGLContextLost?: () => void;
  onWebGLContextRestored?: () => void;
}

// Module-scope reusable math helpers (zero GC inside render loop)
const _projVec = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();
const _carPos = new THREE.Vector3();
const _carTan = new THREE.Vector3();
const _carRight = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _skyDay = new THREE.Color(0x9bd3f5);
const _skyGolden = new THREE.Color(0xf6a979);
const _skyTwilight = new THREE.Color(0x3a4273);
const _skyNight = new THREE.Color(0x13203d);
const _tmpColor = new THREE.Color();
const _sunColorDay = new THREE.Color(0xfff4d6);
const _sunColorGolden = new THREE.Color(0xff9c52);
const _sunColorNight = new THREE.Color(0x9bb8f5);
const _hemiSkyDay = new THREE.Color(0xc7e9ff);
const _hemiSkyNight = new THREE.Color(0x395088);
const _hemiGroundDay = new THREE.Color(0x7ca669);
const _hemiGroundNight = new THREE.Color(0x1f2b3a);
const _cloudDay = new THREE.Color(0xffffff);
const _cloudSunset = new THREE.Color(0xffd2b5);
const _cloudNight = new THREE.Color(0x3d4d73);

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class SchoolSceneController {
  private container: HTMLElement;
  private callbacks: SchoolSceneCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;

  private sunLight: THREE.DirectionalLight;
  private fillLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fog: THREE.FogExp2;

  private nightRig: ReturnType<typeof buildCampus>['nightRig'];
  private flagMesh: THREE.Mesh;
  private flagBasePositions: Float32Array;
  private cars: ReturnType<typeof buildCampus>['cars'];
  private roadCurve: THREE.CatmullRomCurve3;
  private interactiveGroups: ReturnType<typeof buildCampus>['interactiveGroups'];
  private clouds: THREE.Group[];
  private starMaterial: THREE.PointsMaterial;
  private cloudMaterials: THREE.MeshStandardMaterial[];
  private moon: THREE.Mesh;
  private moonMaterial: THREE.MeshStandardMaterial;

  private disposables: Array<THREE.BufferGeometry | THREE.Material | THREE.Texture> = [];
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;
  private labelAnchors: Array<{ id: LocationId; pos: THREE.Vector3 }> = [];

  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private pointerDownPos = { x: 0, y: 0 };
  private lastHoverRaycast = 0;

  private targetTimeOfDay = 10.5;
  private currentTimeOfDay = 10.5;
  private cameraTransitionActive = false;
  private frameId = 0;
  private lastFrameTime = performance.now();
  private elapsedSec = 0;
  private disposed = false;

  constructor(container: HTMLElement, callbacks: SchoolSceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    container.appendChild(this.renderer.domElement);

    // Scene & Fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x9bd3f5);
    this.fog = new THREE.FogExp2(0x9bd3f5, 0.0044);
    this.scene.fog = this.fog;

    // Studio RoomEnvironment reflection map
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRenderTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    this.scene.environmentIntensity = 0.55;
    pmrem.dispose();

    // Camera
    const aspect = (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(42, aspect, 0.5, 500);
    this.camera.position.set(...OVERVIEW_CAMERA.position);

    // OrbitControls (smooth 360 rotation, zoom & pan)
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...OVERVIEW_CAMERA.target);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.enableRotate = true;
    this.controls.enableZoom = true;
    this.controls.enablePan = true;
    this.controls.minDistance = 12;
    this.controls.maxDistance = 155;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.04;
    this.controls.minPolarAngle = 0.14;
    this.controls.update();

    this.controls.addEventListener('start', () => {
      // Cancel scripted transition immediately when user interacts
      this.cameraTransitionActive = false;
    });

    // Balanced 3-point + hemisphere outdoor lighting rig
    this.hemiLight = new THREE.HemisphereLight(0xc7e9ff, 0x7ca669, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff4d6, 1.85);
    this.sunLight.position.set(54, 72, 46);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 220;
    const d = 68;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.04;
    this.scene.add(this.sunLight);

    this.fillLight = new THREE.DirectionalLight(0xb8d4f8, 0.48);
    this.fillLight.position.set(-55, 36, -42);
    this.scene.add(this.fillLight);

    // Extended surrounding natural grass terrain (prevents floating box void)
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const grassTex = createGrassTexture(maxAniso);
    const groundGeo = new THREE.PlaneGeometry(520, 520);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshStandardMaterial({
      map: grassTex,
      roughness: 0.96,
      metalness: 0.0,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.receiveShadow = true;
    this.scene.add(ground);
    this.disposables.push(grassTex, groundGeo, groundMat);

    // Subtle campus inner lawn slightly elevated tint
    const campusPadGeo = new THREE.PlaneGeometry(88, 86);
    campusPadGeo.rotateX(-Math.PI / 2);
    const campusPadMat = new THREE.MeshStandardMaterial({
      color: 0x77bf65,
      roughness: 0.94,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const campusPad = new THREE.Mesh(campusPadGeo, campusPadMat);
    campusPad.position.set(-8, 0.015, 3);
    campusPad.receiveShadow = true;
    this.scene.add(campusPad);
    this.disposables.push(campusPadGeo, campusPadMat);

    // Build all Samphran Witthaya School buildings, track, dome, gate & Sukhaphiban 10
    const campus = buildCampus(this.scene, maxAniso);
    this.nightRig = campus.nightRig;
    this.flagMesh = campus.flagMesh;
    this.flagBasePositions = campus.flagBasePositions;
    this.cars = campus.cars;
    this.roadCurve = campus.roadCurve;
    this.interactiveGroups = campus.interactiveGroups;
    this.disposables.push(...campus.disposables);

    // Build instanced foliage, blossom trees, hedges, clouds, stars & moon
    const foliage = buildFoliageAndSky(this.scene);
    this.clouds = foliage.clouds;
    this.starMaterial = foliage.starMaterial;
    this.cloudMaterials = foliage.cloudMaterials;
    this.moon = foliage.moon;
    this.moonMaterial = foliage.moonMaterial;
    this.disposables.push(...foliage.disposables);

    // Precompute label anchors
    this.labelAnchors = CAMPUS_LOCATIONS.filter((l) => l.showLabel && l.labelPosition).map((l) => ({
      id: l.id,
      pos: new THREE.Vector3(...(l.labelPosition as [number, number, number])),
    }));

    // Initial lighting state
    this.applyTimeOfDayLighting(this.currentTimeOfDay);

    // Pre-compile shaders on real GPU
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind events
    this.bindEvents();

    // Kick off render loop
    this.tick();
  }

  public setTimeOfDay(hour: number) {
    this.targetTimeOfDay = THREE.MathUtils.clamp(hour, 0, 24);
  }

  public focusLocation(location: CampusLocation) {
    _targetCamPos.set(...location.cameraPosition);
    _targetLookAt.set(...location.cameraTarget);
    this.cameraTransitionActive = true;
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.handlePointerDown);
    dom.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('pointermove', this.handlePointerMove);
    dom.addEventListener('webglcontextlost', this.handleContextLost, false);
    dom.addEventListener('webglcontextrestored', this.handleContextRestored, false);
  }

  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.updateLabelProjections();
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDownPos.x = e.clientX;
    this.pointerDownPos.y = e.clientY;
  };

  private handlePointerUp = (e: PointerEvent) => {
    // Only treat as click if pointer barely moved (not an orbit drag)
    const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (dist > 6) return;

    const hitId = this.raycastBuilding(e.clientX, e.clientY);
    if (hitId) {
      this.callbacks.onSelectLocation(hitId);
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    const now = performance.now();
    if (now - this.lastHoverRaycast < 90) return;
    this.lastHoverRaycast = now;

    const hitId = this.raycastBuilding(e.clientX, e.clientY);
    this.renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
  };

  private raycastBuilding(clientX: number, clientY: number): LocationId | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    const groups = this.interactiveGroups.map((g) => g.group);
    const hits = this.raycaster.intersectObjects(groups, true);
    if (hits.length === 0) return null;

    let obj: THREE.Object3D | null = hits[0].object;
    while (obj) {
      const match = this.interactiveGroups.find((g) => g.group === obj);
      if (match) return match.id;
      obj = obj.parent;
    }
    return null;
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.callbacks.onWebGLContextLost?.();
  };

  private handleContextRestored = () => {
    this.callbacks.onWebGLContextRestored?.();
    this.lastFrameTime = performance.now();
    this.tick();
  };

  /**
   * Computes smooth atmospheric daylight / golden-hour / twilight / night interpolation.
   */
  private applyTimeOfDayLighting(hour: number) {
    // Sun elevation factor (-1 midnight .. 0 sunrise/sunset .. +1 noon)
    const dayAngle = ((hour - 6) / 12) * Math.PI; // 0 at 6:00, PI/2 at 12:00, PI at 18:00
    const sunSin = Math.sin(dayAngle);
    const sunCos = Math.cos(dayAngle);

    // NightFactor: 0 during bright day, smoothly ramps 0 -> 1 between 17:15..19:15 and 04:45..06:45
    const dayStrength = THREE.MathUtils.smoothstep(sunSin, -0.18, 0.36);
    const nightFactor = 1 - dayStrength;
    // Golden sunset/sunrise warmth near horizon
    const goldenFactor = Math.max(0, 1 - Math.abs(sunSin - 0.08) / 0.32) * (sunSin > -0.32 ? 1 : 0);

    // Sky & Fog color blend
    _tmpColor.copy(_skyNight).lerp(_skyTwilight, THREE.MathUtils.smoothstep(sunSin, -0.38, -0.02));
    _tmpColor.lerp(_skyDay, THREE.MathUtils.smoothstep(sunSin, -0.02, 0.42));
    _tmpColor.lerp(_skyGolden, goldenFactor * 0.72);
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.copy(_tmpColor);
    }
    this.fog.color.copy(_tmpColor);
    this.fog.density = THREE.MathUtils.lerp(0.0052, 0.0038, dayStrength);

    // Sun position arcing East (+X) to West (-X)
    if (sunSin > -0.15) {
      this.sunLight.position.set(sunCos * 75, Math.max(12, sunSin * 85), 42);
      this.sunLight.color.copy(_sunColorDay).lerp(_sunColorGolden, goldenFactor * 0.85);
      this.sunLight.intensity = THREE.MathUtils.lerp(0.25, 1.9, dayStrength);
    } else {
      // Soft cool moonlight key at night so low-poly forms stay crisp & charming
      this.sunLight.position.set(-64, 58, -50);
      this.sunLight.color.copy(_sunColorNight);
      this.sunLight.intensity = 0.78;
    }

    // Hemisphere & fill light balance
    this.hemiLight.color.copy(_hemiSkyNight).lerp(_hemiSkyDay, dayStrength);
    this.hemiLight.groundColor.copy(_hemiGroundNight).lerp(_hemiGroundDay, dayStrength);
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.55, 0.88, dayStrength);
    this.fillLight.intensity = THREE.MathUtils.lerp(0.22, 0.48, dayStrength);

    // Environment intensity & tone exposure
    this.scene.environmentIntensity = THREE.MathUtils.lerp(0.24, 0.56, dayStrength);
    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(0.96, 1.08, dayStrength);

    // Night-reactive campus & Soi Sukhaphiban 10 lighting!
    const lampOn = THREE.MathUtils.smoothstep(nightFactor, 0.18, 0.68);

    for (const m of this.nightRig.windowMaterials) {
      m.emissiveIntensity = lampOn * 1.45;
      m.color.setHex(lampOn > 0.5 ? 0xf6d88b : 0x7da4c4);
    }
    for (const m of this.nightRig.lampBulbMaterials) {
      m.emissiveIntensity = THREE.MathUtils.lerp(0.08, 2.8, lampOn);
    }
    for (const halo of this.nightRig.lampHalos) {
      (halo.material as THREE.SpriteMaterial).opacity = lampOn * 0.78;
    }
    for (const m of this.nightRig.domeLightMaterials) {
      m.emissiveIntensity = THREE.MathUtils.lerp(0.08, 2.4, lampOn);
    }
    for (const m of this.nightRig.signMaterials) {
      m.emissiveIntensity = THREE.MathUtils.lerp(0.06, 0.95, lampOn);
    }
    for (const m of this.nightRig.headlightMaterials) {
      m.emissiveIntensity = THREE.MathUtils.lerp(0.1, 3.0, lampOn);
    }
    for (const m of this.nightRig.taillightMaterials) {
      m.emissiveIntensity = THREE.MathUtils.lerp(0.15, 2.2, lampOn);
    }
    for (const pl of this.nightRig.streetPointLights) {
      pl.intensity = lampOn * 28;
    }
    for (const pl of this.nightRig.domePointLights) {
      pl.intensity = lampOn * 32;
    }
    this.nightRig.gatePointLight.intensity = lampOn * 26;
    this.nightRig.cafeteriaPointLight.intensity = lampOn * 24;

    // Clouds tint
    for (const cm of this.cloudMaterials) {
      cm.color.copy(_cloudNight).lerp(_cloudDay, dayStrength).lerp(_cloudSunset, goldenFactor * 0.65);
      cm.opacity = THREE.MathUtils.lerp(0.32, 0.9, dayStrength);
    }

    // Stars & moon visibility
    const starVis = THREE.MathUtils.smoothstep(nightFactor, 0.45, 0.92);
    this.starMaterial.opacity = starVis * 0.95;
    this.moonMaterial.opacity = starVis;
    this.moon.visible = starVis > 0.01;
  }

  private updateLabelProjections() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const results: LabelScreenPos[] = this.labelAnchors.map(({ id, pos }) => {
      _projVec.copy(pos);
      _projVec.project(this.camera);
      const inFront = _projVec.z >= -1 && _projVec.z <= 1;
      const x = ((_projVec.x + 1) / 2) * w;
      const y = ((-_projVec.y + 1) / 2) * h;
      const onScreen = inFront && x > -80 && x < w + 80 && y > -40 && y < h + 40;
      return { id, x, y, visible: onScreen };
    });
    this.callbacks.onUpdateLabels(results);
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!sync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        gl.deleteSync(sync);
        return;
      }
      const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min((now - this.lastFrameTime) / 1000, 0.1);
    this.lastFrameTime = now;
    this.elapsedSec += dt;

    // Smooth time-of-day lighting interpolation
    if (Math.abs(this.targetTimeOfDay - this.currentTimeOfDay) > 0.005) {
      this.currentTimeOfDay = THREE.MathUtils.damp(
        this.currentTimeOfDay,
        this.targetTimeOfDay,
        6.5,
        dt,
      );
      this.applyTimeOfDayLighting(this.currentTimeOfDay);
    }

    // Smooth camera focus transition
    if (this.cameraTransitionActive) {
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _targetCamPos.x, 4.8, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _targetCamPos.y, 4.8, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _targetCamPos.z, 4.8, dt);

      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, _targetLookAt.x, 5.2, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, _targetLookAt.y, 5.2, dt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, _targetLookAt.z, 5.2, dt);

      if (
        this.camera.position.distanceToSquared(_targetCamPos) < 0.04 &&
        this.controls.target.distanceToSquared(_targetLookAt) < 0.04
      ) {
        this.cameraTransitionActive = false;
      }
    }

    this.controls.update();

    // Gentle Thai flag wave animation
    const flagAttr = this.flagMesh.geometry.attributes.position as THREE.BufferAttribute;
    const base = this.flagBasePositions;
    for (let i = 0; i < flagAttr.count; i++) {
      const bx = base[i * 3];
      const by = base[i * 3 + 1];
      const waveAmp = (bx / 3.2) * 0.22;
      const zOff = Math.sin(bx * 2.1 - this.elapsedSec * 4.2 + by * 0.6) * waveAmp;
      flagAttr.setZ(i, zOff);
    }
    flagAttr.needsUpdate = true;

    // Animated cars gliding smoothly along curved Soi Sukhaphiban 10
    for (const car of this.cars) {
      car.t += car.direction * car.speed * dt;
      if (car.t > 0.96) car.t = 0.04;
      if (car.t < 0.04) car.t = 0.96;

      this.roadCurve.getPointAt(car.t, _carPos);
      this.roadCurve.getTangentAt(car.t, _carTan).normalize();
      _carRight.crossVectors(_carTan, _upAxis).normalize();

      car.group.position.set(
        _carPos.x + _carRight.x * car.laneOffset,
        0.09,
        _carPos.z + _carRight.z * car.laneOffset,
      );
      const yaw = Math.atan2(_carTan.x * car.direction, _carTan.z * car.direction);
      car.group.rotation.y = yaw;
    }

    // Drifting low-poly clouds
    for (let i = 0; i < this.clouds.length; i++) {
      const cloud = this.clouds[i];
      cloud.position.x += (0.55 + i * 0.14) * dt;
      if (cloud.position.x > 88) cloud.position.x = -88;
    }

    this.renderer.render(this.scene, this.camera);
    this.updateLabelProjections();

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    dom.removeEventListener('pointerup', this.handlePointerUp);
    dom.removeEventListener('pointermove', this.handlePointerMove);
    dom.removeEventListener('webglcontextlost', this.handleContextLost);
    dom.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.controls.dispose();
    if (this.envRenderTarget) {
      this.envRenderTarget.dispose();
    }
    for (const item of this.disposables) {
      item.dispose();
    }
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
