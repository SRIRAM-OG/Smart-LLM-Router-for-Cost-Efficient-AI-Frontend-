'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RotateCcw } from 'lucide-react';
import { MTROUTER_MODELS, type ModelSpec } from '@/lib/research-data';

interface EmbeddingSpace3DProps {
  selectedModelId: string;
  onSelectModel: (model: ModelSpec) => void;
}

function detectSoftwareGl(): boolean {
  if (typeof document === 'undefined') return true;
  const c = document.createElement('canvas');
  const gl = c.getContext('webgl2') || c.getContext('webgl');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param) || '');
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export function EmbeddingSpace3D({ selectedModelId, onSelectModel }: EmbeddingSpace3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const selectedRef = useRef<string>(selectedModelId);
  const onSelectRef = useRef(onSelectModel);
  const resetCamRef = useRef<(() => void) | null>(null);
  const [webglError, setWebglError] = useState(false);

  useEffect(() => {
    selectedRef.current = selectedModelId;
  }, [selectedModelId]);

  useEffect(() => {
    onSelectRef.current = onSelectModel;
  }, [onSelectModel]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !isSoftwareGl, powerPreference: 'high-performance' });
    } catch {
      queueMicrotask(() => setWebglError(true));
      return;
    }

    const width = Math.max(container.clientWidth, 280);
    const height = Math.max(container.clientHeight, 260);
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setClearColor(0x090f1d, 1);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090f1d);
    scene.fog = new THREE.FogExp2(0x090f1d, 0.032);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    camera.position.set(5.4, 4.4, 7.6);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.2, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.enablePan = false;
    controls.minDistance = 5;
    controls.maxDistance = 14;
    controls.update();

    resetCamRef.current = () => {
      camera.position.set(5.4, 4.4, 7.6);
      controls.target.set(0, 0.2, 0);
      controls.update();
    };

    const hemi = new THREE.HemisphereLight(0xbfdbfe, 0x0f172a, 0.9);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff1dc, 2.2);
    key.position.set(5, 8, 6);
    scene.add(key);

    const disposables: Array<{ dispose: () => void }> = [envTex];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // Base grid plane
    const grid = new THREE.GridHelper(8.4, 12, 0x334155, 0x1e293b);
    grid.position.y = -2.45;
    scene.add(grid);

    // Subtle axes lines
    const axisMat = track(new THREE.LineBasicMaterial({ color: 0x475569 }));
    const makeAxis = (a: [number, number, number], b: [number, number, number]) => {
      const geo = track(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a), new THREE.Vector3(...b)]));
      scene.add(new THREE.Line(geo, axisMat));
    };
    makeAxis([-4.2, -2.45, 0], [4.2, -2.45, 0]);
    makeAxis([0, -2.45, -4.2], [0, -2.45, 4.2]);
    makeAxis([0, -2.45, 0], [0, 3.0, 0]);

    // Model nodes + vertical drop lines + selection ring
    const interactables: THREE.Object3D[] = [];
    const nodeRefs: Array<{
      model: ModelSpec;
      mesh: THREE.Mesh;
      mat: THREE.MeshPhysicalMaterial;
      halo: THREE.Mesh;
      haloMat: THREE.MeshBasicMaterial;
      baseY: number;
    }> = [];

    const sphereGeo = track(new THREE.SphereGeometry(0.42, 28, 28));
    const haloGeo = track(new THREE.TorusGeometry(0.62, 0.035, 10, 36));
    const dropMat = track(new THREE.LineBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.7 }));

    MTROUTER_MODELS.forEach((model) => {
      const [x, y, z] = model.embedPos;
      const color = new THREE.Color(model.color);
      const scale = model.tier === 'frontier' ? 1.18 : model.tier === 'mid' ? 0.94 : 0.8;

      const mat = track(
        new THREE.MeshPhysicalMaterial({
          color,
          emissive: color,
          emissiveIntensity: 0.25,
          roughness: 0.2,
          metalness: 0.25,
          clearcoat: 0.8,
        })
      );
      const mesh = new THREE.Mesh(sphereGeo, mat);
      mesh.position.set(x, y, z);
      mesh.scale.setScalar(scale);
      mesh.userData = { modelId: model.id };
      scene.add(mesh);
      interactables.push(mesh);

      const haloMat = track(
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.2,
        })
      );
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.position.set(x, y, z);
      halo.scale.setScalar(scale);
      halo.rotation.x = Math.PI / 2;
      scene.add(halo);

      // Vertical projection drop line to base plane
      const lineGeo = track(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(x, y, z),
          new THREE.Vector3(x, -2.45, z),
        ])
      );
      scene.add(new THREE.Line(lineGeo, dropMat));

      // Crisp procedural sprite label above node
      const labelCanvas = document.createElement('canvas');
      labelCanvas.width = 256;
      labelCanvas.height = 64;
      const lctx = labelCanvas.getContext('2d');
      if (lctx) {
        lctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        lctx.fillRect(28, 10, 200, 44);
        lctx.strokeStyle = model.color;
        lctx.lineWidth = 3;
        lctx.strokeRect(28, 10, 200, 44);
        lctx.fillStyle = '#F8FAFC';
        lctx.font = '600 22px system-ui, -apple-system, sans-serif';
        lctx.textAlign = 'center';
        lctx.textBaseline = 'middle';
        lctx.fillText(model.shortName, 128, 32);
      }
      const labelTex = track(new THREE.CanvasTexture(labelCanvas));
      labelTex.colorSpace = THREE.SRGBColorSpace;
      const spriteMat = track(
        new THREE.SpriteMaterial({ map: labelTex, transparent: true, depthTest: false })
      );
      const sprite = new THREE.Sprite(spriteMat);
      sprite.position.set(x, y + 0.85 * scale + 0.22, z);
      sprite.scale.set(1.7, 0.42, 1);
      scene.add(sprite);

      nodeRefs.push({ model, mesh, mat, halo, haloMat, baseY: y });
    });

    // Raycast click handler
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const onPointerDown = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactables, false);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData?.modelId as string;
        const found = MTROUTER_MODELS.find((m) => m.id === hitId);
        if (found) onSelectRef.current(found);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    const resizeObserver = new ResizeObserver(() => {
      if (!mountRef.current) return;
      const w = Math.max(mountRef.current.clientWidth, 240);
      const h = Math.max(mountRef.current.clientHeight, 220);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let disposed = false;
    let frameId = 0;
    let elapsed = 0;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 90);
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
          frameId = window.setTimeout(cb, 90);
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

      controls.update();

      for (const n of nodeRefs) {
        const isSelected = n.model.id === selectedRef.current;
        n.mat.emissiveIntensity = isSelected ? 0.72 : 0.2;
        n.haloMat.opacity = isSelected ? 0.95 : 0.18;
        const bob = isSelected ? Math.sin(elapsed * 2.5) * 0.08 : 0;
        n.mesh.position.y = n.baseY + bob;
        n.halo.position.y = n.baseY + bob;
        n.halo.rotation.z = elapsed * (isSelected ? 0.9 : 0.25);
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      controls.dispose();
      for (const item of disposables) item.dispose();
      renderer.dispose();
    };
  }, []);

  if (webglError) {
    return (
      <div className="flex h-[360px] items-center justify-center rounded-xl border border-slate-200 bg-[#090F1D] text-sm text-slate-300 dark:border-slate-800">
        3D embedding viewer unavailable without WebGL.
      </div>
    );
  }

  return (
    <div
      className="relative h-[380px] w-full overflow-hidden rounded-xl border border-slate-800 bg-[#090F1D]"
      data-testid="embedding-3d-viewport"
    >
      <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

      <div className="pointer-events-none absolute left-4 top-4 rounded-lg border border-slate-700/80 bg-[#0F172A]/90 px-3 py-2 text-xs text-slate-200">
        <p className="font-display font-semibold text-white">3D Learned Model Embedding Space</p>
        <p className="mt-0.5 text-[11px] text-slate-400">
          X: Reasoning capability · Y: Cost tier · Click a node to inspect
        </p>
      </div>

      <button
        type="button"
        onClick={() => resetCamRef.current?.()}
        aria-label="Reset embedding camera"
        className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#0F172A]/92 px-2.5 py-1.5 text-[11px] font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        Reset View
      </button>
    </div>
  );
}
