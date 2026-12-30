'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import { DUAL_LOCAL_MODELS, MTROUTER_MODELS, type RouterMode } from '@/lib/research-data';

type CameraPreset = 'iso' | 'front' | 'top';

interface RouterScene3DProps {
  mode: RouterMode;
  activeModelId: string;
  onModeChange?: (mode: RouterMode) => void;
  heightClass?: string;
  compact?: boolean;
  caption?: string;
}

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  iso: { pos: [0.4, 5.9, 11.4], target: [0.1, 0.55, 0] },
  front: { pos: [0, 2.5, 12.2], target: [0, 0.8, 0] },
  top: { pos: [0, 12.4, 3.0], target: [0, 0.35, 0] },
};

// Reusable scratch vectors to avoid GC inside animation loop
const _tmpVec = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  if (typeof document === 'undefined') return true;
  const probeCanvas = document.createElement('canvas');
  const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param) || '');
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

function createFloorGridTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0E1526';
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    const step = size / 16;
    for (let i = 0; i <= 16; i += 1) {
      const p = i * step;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
    }

    // Concentric subtle radar calibration rings
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.22)';
    ctx.lineWidth = 1.5;
    for (const r of [90, 168, 232]) {
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAniso;
  return texture;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(2, 6, 23, 0.65)');
    grad.addColorStop(0.55, 'rgba(2, 6, 23, 0.22)');
    grad.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  return new THREE.CanvasTexture(canvas);
}

interface NodeVisual {
  id: string;
  group: THREE.Group;
  capMaterial: THREE.MeshStandardMaterial;
  ringMaterial: THREE.MeshStandardMaterial;
  tubeMaterial: THREE.MeshStandardMaterial;
  curve: THREE.CatmullRomCurve3;
  color: THREE.Color;
  baseY: number;
}

export function RouterScene3D({
  mode,
  activeModelId,
  onModeChange,
  heightClass = 'h-[430px] sm:h-[460px]',
  compact = false,
  caption,
}: RouterScene3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const modeRef = useRef<RouterMode>(mode);
  const activeIdRef = useRef<string>(activeModelId);
  const cameraPresetRef = useRef<CameraPreset>('iso');
  const transitionActiveRef = useRef<boolean>(false);

  const [preset, setPreset] = useState<CameraPreset>('iso');
  const [dockOpen, setDockOpen] = useState<boolean>(!compact);
  const [webglError, setWebglError] = useState<boolean>(false);

  const pool = mode === 'dual-local' ? DUAL_LOCAL_MODELS : MTROUTER_MODELS;
  const activeModel = pool.find((m) => m.id === activeModelId) ?? pool[0];

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    activeIdRef.current = activeModelId;
  }, [activeModelId]);

  const applyPreset = (next: CameraPreset) => {
    cameraPresetRef.current = next;
    transitionActiveRef.current = true;
    setPreset(next);
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      queueMicrotask(() => setWebglError(true));
      return;
    }

    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 260);
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x090f1d, 1);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const handleContextRestored = () => setWebglError(false);
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090f1d);
    scene.fog = new THREE.FogExp2(0x090f1d, 0.036);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 80);
    camera.position.set(...CAMERA_PRESETS.iso.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.iso.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 6.2;
    controls.maxDistance = 15.5;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.minPolarAngle = 0.22;
    controls.update();

    const cancelTransitionOnInteract = () => {
      transitionActiveRef.current = false;
    };
    controls.addEventListener('start', cancelTransitionOnInteract);

    // 3-Point warm/cool studio lighting rig
    const hemiLight = new THREE.HemisphereLight(0xbfdbfe, 0x0f172a, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.35);
    keyLight.position.set(6, 11, 7);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 28;
    const d = 7.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 1.15);
    rimLight.position.set(-7, 5, -6);
    scene.add(rimLight);

    const disposables: Array<{ dispose: () => void }> = [envTexture];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // Ground floor architectural plinth
    const floorTex = track(createFloorGridTexture(renderer.capabilities.getMaxAnisotropy()));
    const shadowTex = track(createContactShadowTexture());

    const baseGeo = track(new THREE.CylinderGeometry(5.6, 5.9, 0.28, 64));
    const baseMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: floorTex,
        roughness: 0.72,
        metalness: 0.22,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    const basePlinth = new THREE.Mesh(baseGeo, baseMat);
    basePlinth.position.y = -0.14;
    basePlinth.receiveShadow = true;
    scene.add(basePlinth);

    const rimRingGeo = track(new THREE.TorusGeometry(5.62, 0.04, 12, 96));
    const rimRingMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x334155,
        metalness: 0.85,
        roughness: 0.25,
      })
    );
    const rimRing = new THREE.Mesh(rimRingGeo, rimRingMat);
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = 0.01;
    scene.add(rimRing);

    const shadowDiscGeo = track(new THREE.CircleGeometry(1.3, 32));
    const createShadowDisc = (x: number, z: number, scale = 1) => {
      const m = track(
        new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
        })
      );
      const disc = new THREE.Mesh(shadowDiscGeo, m);
      disc.rotation.x = -Math.PI / 2;
      disc.position.set(x, 0.015, z);
      disc.scale.setScalar(scale);
      scene.add(disc);
      return disc;
    };

    // Shared PBR Materials
    const brushedMetalMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        metalness: 0.82,
        roughness: 0.28,
      })
    );
    const titaniumTrimMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        metalness: 0.9,
        roughness: 0.2,
      })
    );
    const matteChassisMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        metalness: 0.2,
        roughness: 0.78,
      })
    );

    // -----------------------------------------
    // 1. HISTORY INPUT TOWER (Left: h_t context)
    // -----------------------------------------
    const inputGroup = new THREE.Group();
    inputGroup.position.set(-3.9, 0, 0);
    createShadowDisc(-3.9, 0, 1.05);

    const inBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.85, 0.95, 0.24, 6)), matteChassisMat);
    inBase.position.y = 0.12;
    inBase.castShadow = true;
    inBase.receiveShadow = true;
    inputGroup.add(inBase);

    const inCol = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.2, 1.9, 16)), brushedMetalMat);
    inCol.position.y = 1.05;
    inputGroup.add(inCol);

    const slabGeo = track(new THREE.BoxGeometry(1.18, 0.14, 1.18));
    const slabMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.28,
        roughness: 0.14,
        metalness: 0.1,
        clearcoat: 1.0,
        transparent: true,
        opacity: isSoftwareGl ? 0.72 : 0.82,
      })
    );
    const slabs: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i += 1) {
      const slab = new THREE.Mesh(slabGeo, slabMat);
      slab.position.y = 0.56 + i * 0.34;
      slab.rotation.y = Math.PI / 6;
      slab.castShadow = true;
      inputGroup.add(slab);
      slabs.push(slab);
    }

    const inCap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.55, 0.72, 0.16, 6)), titaniumTrimMat);
    inCap.position.y = 2.02;
    inputGroup.add(inCap);
    scene.add(inputGroup);

    // -----------------------------------------
    // 2. ROUTER CORE (Center: Joint Estimator)
    // -----------------------------------------
    const coreGroup = new THREE.Group();
    coreGroup.position.set(-0.35, 0, 0);
    createShadowDisc(-0.35, 0, 1.35);

    const corePedestal = new THREE.Mesh(track(new THREE.CylinderGeometry(1.1, 1.32, 0.32, 8)), matteChassisMat);
    corePedestal.position.y = 0.16;
    corePedestal.castShadow = true;
    corePedestal.receiveShadow = true;
    coreGroup.add(corePedestal);

    const coreCollar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.86, 0.96, 0.2, 32)), titaniumTrimMat);
    coreCollar.position.y = 0.42;
    coreGroup.add(coreCollar);

    const coreInnerRing = new THREE.Mesh(track(new THREE.TorusGeometry(1.12, 0.055, 16, 64)), brushedMetalMat);
    coreInnerRing.position.y = 1.68;
    coreGroup.add(coreInnerRing);

    const coreOuterRing = new THREE.Mesh(track(new THREE.TorusGeometry(1.36, 0.038, 16, 64)), titaniumTrimMat);
    coreOuterRing.position.y = 1.68;
    coreOuterRing.rotation.x = Math.PI / 3;
    coreGroup.add(coreOuterRing);

    const coreCrystalMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0x3b82f6,
        emissive: 0x1d4ed8,
        emissiveIntensity: 0.45,
        roughness: 0.1,
        metalness: 0.15,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        ior: 1.75,
        transmission: isSoftwareGl ? 0 : 0.45,
        transparent: true,
        opacity: isSoftwareGl ? 0.86 : 0.96,
      })
    );
    const coreCrystal = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.66, 0)), coreCrystalMat);
    coreCrystal.position.y = 1.68;
    coreCrystal.castShadow = true;
    coreGroup.add(coreCrystal);

    // Input conduit spline (History -> Core)
    const inputCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-3.3, 1.35, 0),
      new THREE.Vector3(-2.15, 1.85, 0),
      new THREE.Vector3(-1.05, 1.68, 0),
    ]);
    const inputTubeMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.65,
        roughness: 0.25,
        metalness: 0.5,
      })
    );
    const inputTube = new THREE.Mesh(track(new THREE.TubeGeometry(inputCurve, 28, 0.045, 10, false)), inputTubeMat);
    scene.add(inputTube);
    scene.add(coreGroup);

    // Incoming packet meshes
    const packetGeo = track(new THREE.SphereGeometry(0.085, 12, 12));
    const inputPackets = [0, 0.33, 0.66].map((offset) => {
      const m = new THREE.Mesh(
        packetGeo,
        track(
          new THREE.MeshBasicMaterial({
            color: 0x7dd3fc,
          })
        )
      );
      scene.add(m);
      return { mesh: m, offset };
    });

    // Dynamic Model Pool Group
    const modelsGroup = new THREE.Group();
    scene.add(modelsGroup);

    let builtMode: RouterMode | null = null;
    let nodeVisuals: NodeVisual[] = [];
    let outPackets: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; offset: number }> = [];
    let dynamicDisposables: Array<{ dispose: () => void }> = [];

    const clearDynamicPool = () => {
      while (modelsGroup.children.length > 0) {
        modelsGroup.remove(modelsGroup.children[0]);
      }
      for (const dItem of dynamicDisposables) {
        dItem.dispose();
      }
      dynamicDisposables = [];
      nodeVisuals = [];
      outPackets = [];
    };

    const buildModelPool = (targetMode: RouterMode) => {
      clearDynamicPool();
      builtMode = targetMode;
      const list = targetMode === 'dual-local' ? DUAL_LOCAL_MODELS : MTROUTER_MODELS;
      const count = list.length;

      list.forEach((model, idx) => {
        const angleSpread = targetMode === 'dual-local' ? 1.15 : 1.98;
        const t = count === 1 ? 0.5 : idx / (count - 1);
        const angle = (t - 0.5) * angleSpread;
        const radius = targetMode === 'dual-local' ? 3.85 : 4.25;
        const x = -0.35 + Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius * 0.92;

        const isFrontier = model.tier === 'frontier';
        const isMid = model.tier === 'mid';
        const pillarHeight = targetMode === 'dual-local'
          ? isFrontier ? 2.45 : 1.25
          : isFrontier ? 2.45 : isMid ? 1.65 : 1.05;
        const pillarRadius = targetMode === 'dual-local'
          ? isFrontier ? 0.72 : 0.56
          : isFrontier ? 0.5 : 0.4;

        const nodeGroup = new THREE.Group();
        nodeGroup.position.set(x, 0, z);

        // Contact shadow
        const shMat = new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          opacity: 0.48,
          depthWrite: false,
        });
        dynamicDisposables.push(shMat);
        const sh = new THREE.Mesh(shadowDiscGeo, shMat);
        sh.rotation.x = -Math.PI / 2;
        sh.position.y = 0.016;
        sh.scale.setScalar(targetMode === 'dual-local' ? 0.95 : 0.68);
        nodeGroup.add(sh);

        // Part 1: Pedestal plinth
        const pedGeo = new THREE.CylinderGeometry(pillarRadius * 1.12, pillarRadius * 1.28, 0.24, 6);
        dynamicDisposables.push(pedGeo);
        const ped = new THREE.Mesh(pedGeo, matteChassisMat);
        ped.position.y = 0.12;
        ped.castShadow = true;
        ped.receiveShadow = true;
        nodeGroup.add(ped);

        // Part 2: Primary body
        const bodyGeo = new THREE.CylinderGeometry(pillarRadius * 0.88, pillarRadius * 0.94, pillarHeight, 6);
        dynamicDisposables.push(bodyGeo);
        const body = new THREE.Mesh(bodyGeo, brushedMetalMat);
        body.position.y = 0.24 + pillarHeight / 2;
        body.castShadow = true;
        nodeGroup.add(body);

        // Part 3: Brushed collar band
        const bandGeo = new THREE.CylinderGeometry(pillarRadius * 0.96, pillarRadius * 0.96, 0.1, 6);
        dynamicDisposables.push(bandGeo);
        const band = new THREE.Mesh(bandGeo, titaniumTrimMat);
        band.position.y = 0.24 + pillarHeight * 0.45;
        nodeGroup.add(band);

        // Part 4: Colored capability cap prism
        const color = new THREE.Color(model.color);
        const capMat = new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: 0.22,
          roughness: 0.2,
          metalness: 0.3,
        });
        dynamicDisposables.push(capMat);
        const capGeo = new THREE.CylinderGeometry(pillarRadius * 0.56, pillarRadius * 0.82, 0.26, 6);
        dynamicDisposables.push(capGeo);
        const cap = new THREE.Mesh(capGeo, capMat);
        cap.position.y = 0.24 + pillarHeight + 0.13;
        cap.castShadow = true;
        nodeGroup.add(cap);

        // Part 5: Active indicator halo ring
        const ringMat = new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: 0.2,
          roughness: 0.22,
          metalness: 0.5,
        });
        dynamicDisposables.push(ringMat);
        const ringGeo = new THREE.TorusGeometry(pillarRadius * 1.18, 0.032, 10, 32);
        dynamicDisposables.push(ringGeo);
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.28 + pillarHeight * 0.86;
        nodeGroup.add(ring);

        // Curved routing conduit spline from Core -> Model Node
        const midX = (-0.35 + x) * 0.5;
        const midZ = z * 0.52;
        const midY = 1.95 + (isFrontier ? 0.55 : 0.2);
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.25, 1.68, 0),
          new THREE.Vector3(midX, midY, midZ),
          new THREE.Vector3(x - Math.cos(angle) * (pillarRadius * 0.72), 0.24 + pillarHeight * 0.85, z - Math.sin(angle) * (pillarRadius * 0.72)),
        ]);

        const tubeMat = new THREE.MeshStandardMaterial({
          color: 0x334155,
          emissive: color,
          emissiveIntensity: 0.08,
          roughness: 0.35,
          metalness: 0.45,
          transparent: true,
          opacity: 0.55,
        });
        dynamicDisposables.push(tubeMat);
        const tubeGeo = new THREE.TubeGeometry(curve, 32, 0.032, 8, false);
        dynamicDisposables.push(tubeGeo);
        const tube = new THREE.Mesh(tubeGeo, tubeMat);
        modelsGroup.add(tube);
        modelsGroup.add(nodeGroup);

        nodeVisuals.push({
          id: model.id,
          group: nodeGroup,
          capMaterial: capMat,
          ringMaterial: ringMat,
          tubeMaterial: tubeMat,
          curve,
          color,
          baseY: 0,
        });
      });

      // Output pulse packets flying along active route
      for (let i = 0; i < 4; i += 1) {
        const pMat = new THREE.MeshBasicMaterial({ color: 0x60a5fa });
        dynamicDisposables.push(pMat);
        const pMesh = new THREE.Mesh(packetGeo, pMat);
        modelsGroup.add(pMesh);
        outPackets.push({ mesh: pMesh, mat: pMat, offset: i * 0.25 });
      }
    };

    buildModelPool(modeRef.current);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const handleResize = () => {
      if (!mountRef.current) return;
      const w = Math.max(mountRef.current.clientWidth, 240);
      const h = Math.max(mountRef.current.clientHeight, 220);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Animation loop with software WebGL afterDraw pacing
    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 85);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 85);
        }
      };
      frameId = window.setTimeout(poll, 6);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      if (builtMode !== modeRef.current) {
        buildModelPool(modeRef.current);
      }

      // Smooth camera preset transition
      if (transitionActiveRef.current) {
        const cfg = CAMERA_PRESETS[cameraPresetRef.current];
        _targetCamPos.set(...cfg.pos);
        _targetLook.set(...cfg.target);
        const alpha = 1 - Math.exp(-5.5 * dt);
        camera.position.lerp(_targetCamPos, alpha);
        controls.target.lerp(_targetLook, alpha);
        if (camera.position.distanceTo(_targetCamPos) < 0.04) {
          camera.position.copy(_targetCamPos);
          controls.target.copy(_targetLook);
          transitionActiveRef.current = false;
        }
      }

      controls.update();

      // Core crystal & gimbal motion
      coreCrystal.rotation.y += dt * 0.65;
      coreCrystal.position.y = 1.68 + Math.sin(elapsed * 1.9) * 0.06;
      coreInnerRing.rotation.x = elapsed * 0.45;
      coreInnerRing.rotation.y = elapsed * 0.28;
      coreOuterRing.rotation.z = -elapsed * 0.35;

      // Subtle input slab hover
      slabs.forEach((slab, idx) => {
        slab.rotation.y = Math.PI / 6 + Math.sin(elapsed * 0.7 + idx * 0.6) * 0.05;
      });

      // Animate incoming packets along History -> Core spline
      for (const pkt of inputPackets) {
        const u = (elapsed * 0.42 + pkt.offset) % 1;
        inputCurve.getPointAt(u, _tmpVec);
        pkt.mesh.position.copy(_tmpVec);
      }

      // Highlight active routed node & animate outgoing packets
      const currentActive = nodeVisuals.find((n) => n.id === activeIdRef.current) ?? nodeVisuals[0];
      for (const nv of nodeVisuals) {
        const isActive = currentActive && nv.id === currentActive.id;
        nv.capMaterial.emissiveIntensity = isActive ? 0.85 + Math.sin(elapsed * 3.2) * 0.16 : 0.16;
        nv.ringMaterial.emissiveIntensity = isActive ? 0.9 : 0.12;
        nv.tubeMaterial.emissiveIntensity = isActive ? 0.95 : 0.04;
        nv.tubeMaterial.opacity = isActive ? 0.95 : 0.28;
        nv.tubeMaterial.color.set(isActive ? nv.color : 0x334155);
        nv.group.position.y = nv.baseY + (isActive ? 0.08 + Math.sin(elapsed * 2.4) * 0.035 : 0);
      }

      if (currentActive) {
        coreCrystalMat.color.copy(currentActive.color);
        coreCrystalMat.emissive.copy(currentActive.color);
        for (const op of outPackets) {
          const u = (elapsed * 0.58 + op.offset) % 1;
          currentActive.curve.getPointAt(u, _tmpVec);
          op.mesh.position.copy(_tmpVec);
          op.mat.color.copy(currentActive.color);
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', cancelTransitionOnInteract);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      clearDynamicPool();
      for (const dItem of disposables) {
        dItem.dispose();
      }
      renderer.dispose();
    };
  }, []);

  if (webglError) {
    return (
      <div
        className={`relative flex w-full flex-col items-center justify-center rounded-xl border border-slate-200 bg-[#0B1222] px-6 text-center text-slate-200 dark:border-slate-800 ${heightClass}`}
      >
        <p className="font-display text-base font-semibold">Interactive 3D Router Schematic</p>
        <p className="mt-1 max-w-md text-sm text-slate-400">
          WebGL is unavailable in this browser session. Active route: {activeModel.name}.
        </p>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border border-slate-800 bg-[#090F1D] ${heightClass}`}
      data-testid="router-3d-viewport"
      data-active-model={activeModel.id}
      data-mode={mode}
    >
      {/* Dedicated empty canvas mount outside React overlays */}
      <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

      {/* Minimal top-left overlay (solid translucent, zero backdrop-blur over WebGL) */}
      <div className="pointer-events-none absolute left-4 top-4 z-10 max-w-[300px] rounded-lg border border-slate-700/80 bg-[#0F172A]/90 px-3.5 py-2.5 text-slate-100">
        <div className="flex items-center gap-2 text-[11px] font-medium text-slate-400">
          <span>Active Route</span>
          <span aria-hidden="true">·</span>
          <span>{mode === 'dual-local' ? 'Dual Local' : 'MTRouter 6-Pool'}</span>
        </div>
        <div className="mt-0.5 flex items-center gap-2">
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 shrink-0 rounded-sm"
            style={{ backgroundColor: activeModel.color }}
          />
          <span className="truncate font-display text-sm font-semibold text-white">
            {activeModel.shortName}
          </span>
        </div>
        {caption && <p className="mt-1 text-[11px] leading-snug text-slate-400">{caption}</p>}
      </div>

      {/* Collapsible bottom control dock — zero left/right viewport occlusion */}
      <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex flex-col items-center px-3">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          aria-expanded={dockOpen}
          className="pointer-events-auto mb-1.5 inline-flex items-center gap-1 rounded-md border border-slate-700/80 bg-[#0F172A]/92 px-2.5 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white whitespace-nowrap"
        >
          {dockOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          {dockOpen ? 'Hide Controls' : 'Show Controls'}
        </button>

        {dockOpen && (
          <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-2 rounded-lg border border-slate-700/80 bg-[#0F172A]/94 px-3 py-2 text-xs text-slate-200">
            {onModeChange && (
              <div className="flex items-center gap-1 rounded-md bg-slate-900 p-0.5">
                <button
                  type="button"
                  onClick={() => onModeChange('dual-local')}
                  className={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    mode === 'dual-local'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  Dual Local (2)
                </button>
                <button
                  type="button"
                  onClick={() => onModeChange('mtrouter-6')}
                  className={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    mode === 'mtrouter-6'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  MTRouter (6)
                </button>
              </div>
            )}

            <span className="hidden h-4 w-px bg-slate-700 sm:block" aria-hidden="true" />

            <div className="flex items-center gap-1">
              {(['iso', 'front', 'top'] as CameraPreset[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className={`rounded px-2.5 py-1 text-[11px] font-medium capitalize transition-colors whitespace-nowrap ${
                    preset === p
                      ? 'bg-slate-700 text-white'
                      : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
                  }`}
                >
                  {p === 'iso' ? 'Isometric' : p}
                </button>
              ))}
              <button
                type="button"
                onClick={() => applyPreset('iso')}
                aria-label="Reset camera view"
                className="ml-0.5 rounded p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
