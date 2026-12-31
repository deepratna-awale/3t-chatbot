'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { createFaceRig, type Expression } from './face-rig';

/**
 * Renders a .glb head with three.js. The head turns and its eyes follow the
 * cursor, it blinks, and it shows the expression it is given (see face-rig).
 * Hovering makes it smile; clicking it pulls a face. Everything holds still
 * when the visitor prefers reduced motion.
 * three.js is imported only on the client, after the page has loaded.
 */
export function Avatar3D({
  src,
  className,
  fallback,
  expression = 'neutral',
}: {
  src: string;
  /** What the face shows, such as 'thinking' while the agent works */
  expression?: Expression;
  className?: string;
  /** Shown until the model loads, or if WebGL is unavailable */
  fallback?: React.ReactNode;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const expressionRef = useRef<Expression>(expression);
  expressionRef.current = expression;
  const reactionRef = useRef<{ expression: Expression; until: number } | null>(
    null,
  );
  const hoverRef = useRef(false);
  const pokes = useRef(0);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const THREE = await import('three');
      const { GLTFLoader } = await import(
        'three/examples/jsm/loaders/GLTFLoader.js'
      );
      if (disposed) return;

      let renderer: import('three').WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      } catch {
        return; // no WebGL: keep the fallback
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.NeutralToneMapping;
      el.appendChild(renderer.domElement);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 100);

      scene.add(new THREE.HemisphereLight(0xffffff, 0x404060, 1.6));
      const key = new THREE.DirectionalLight(0xffffff, 2.2);
      key.position.set(2, 3, 4);
      scene.add(key);
      const rim = new THREE.DirectionalLight(0x9db4ff, 1.2);
      rim.position.set(-3, 1, -2);
      scene.add(rim);

      const pivot = new THREE.Group();
      scene.add(pivot);

      const gltf = await new GLTFLoader().loadAsync(src).catch(() => null);
      if (disposed || !gltf) {
        renderer.dispose();
        renderer.domElement.remove();
        return;
      }
      const model = gltf.scene;
      // Soft, slightly glossy "3D emoji" look, keeping the vertex colors
      model.traverse((obj) => {
        const mesh = obj as import('three').Mesh;
        if (!mesh.isMesh) return;
        const hasColors = Boolean(mesh.geometry.getAttribute('color'));
        mesh.geometry.computeVertexNormals();
        mesh.material = new THREE.MeshPhysicalMaterial({
          vertexColors: hasColors,
          roughness: 0.45,
          clearcoat: 0.35,
          clearcoatRoughness: 0.4,
          sheen: 0.3,
        });
      });

      // Center and frame the head
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      model.position.sub(center);
      pivot.add(model);
      scene.updateMatrixWorld(true);
      const rig = createFaceRig(THREE, model);
      const radius = Math.max(size.x, size.y, size.z) / 2;
      const distance =
        (radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2))) * 1.3;
      camera.position.set(0, 0, distance);
      camera.lookAt(0, 0, 0);

      const resize = () => {
        const w = el.clientWidth || 1;
        const h = el.clientHeight || 1;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      resize();
      const observer = new ResizeObserver(resize);
      observer.observe(el);

      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
      const target = { x: 0, y: 0 };
      const onMove = (event: PointerEvent) => {
        const r = el.getBoundingClientRect();
        target.x = Math.max(
          -1,
          Math.min(
            1,
            ((event.clientX - (r.left + r.width / 2)) / window.innerWidth) *
              2.5,
          ),
        );
        target.y = Math.max(
          -1,
          Math.min(
            1,
            ((event.clientY - (r.top + r.height / 2)) / window.innerHeight) *
              2.5,
          ),
        );
      };
      window.addEventListener('pointermove', onMove);

      let visible = true;
      const io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
      });
      io.observe(el);

      let frame = 0;
      const start = performance.now();
      const tick = () => {
        frame = requestAnimationFrame(tick);
        if (!visible) return;
        const t = (performance.now() - start) / 1000;
        const still = reduce.matches;
        const ty = still ? 0 : target.x * 0.6;
        const tx = still ? 0 : target.y * 0.35;
        pivot.rotation.y += (ty - pivot.rotation.y) * 0.08;
        pivot.rotation.x += (tx - pivot.rotation.x) * 0.08;
        pivot.position.y = still ? 0 : Math.sin(t * 1.2) * radius * 0.03;
        const reaction = reactionRef.current;
        const now = performance.now();
        const shown =
          reaction && reaction.until > now
            ? reaction.expression
            : expressionRef.current === 'neutral' && hoverRef.current
              ? 'happy'
              : expressionRef.current;
        rig.update(shown, t, target, still);
        renderer.render(scene, camera);
      };
      tick();
      setReady(true);

      cleanup = () => {
        cancelAnimationFrame(frame);
        observer.disconnect();
        io.disconnect();
        window.removeEventListener('pointermove', onMove);
        model.traverse((obj) => {
          const mesh = obj as import('three').Mesh;
          if (!mesh.isMesh) return;
          mesh.geometry.dispose();
          (mesh.material as import('three').Material).dispose();
        });
        renderer.dispose();
        renderer.domElement.remove();
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, [src]);

  return (
    <div
      onPointerEnter={() => {
        hoverRef.current = true;
      }}
      onPointerLeave={() => {
        hoverRef.current = false;
      }}
      onClick={() => {
        const faces: Expression[] = [
          'surprised',
          'wink',
          'happy',
          'sad',
          'thinking',
        ];
        reactionRef.current = {
          expression: faces[pokes.current++ % faces.length],
          until: performance.now() + 1400,
        };
      }}
      className={cn('relative', className)}
      role="img"
      aria-label="Deep's 3D avatar"
    >
      {!ready && fallback}
      <div ref={host} className="absolute inset-0" />
    </div>
  );
}
