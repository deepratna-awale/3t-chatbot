'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

/**
 * A stylized 3D-emoji face of the site owner, drawn as SVG (no photos).
 * It turns toward the cursor. Swap the drawing in <FaceArt> for your own.
 */
export function Avatar({
  className,
  src,
}: {
  className?: string;
  /** A transparent PNG or WebP of the face. Without one, the drawing below is used. */
  src?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMove = (event: PointerEvent) => {
      if (reduce.matches || !ref.current) return;
      const box = ref.current.getBoundingClientRect();
      const dx =
        (event.clientX - (box.left + box.width / 2)) / window.innerWidth;
      const dy =
        (event.clientY - (box.top + box.height / 2)) / window.innerHeight;
      setTilt({
        x: Math.max(-1, Math.min(1, dx * 2)),
        y: Math.max(-1, Math.min(1, dy * 2)),
      });
    };
    const onReduce = () => reduce.matches && setTilt({ x: 0, y: 0 });
    window.addEventListener('pointermove', onMove);
    reduce.addEventListener('change', onReduce);
    return () => {
      window.removeEventListener('pointermove', onMove);
      reduce.removeEventListener('change', onReduce);
    };
  }, []);

  return (
    <div ref={ref} className={cn('[perspective:900px]', className)}>
      <div
        className="size-full transition-transform duration-200 ease-out motion-reduce:transition-none"
        style={{
          transform: `rotateY(${tilt.x * 14}deg) rotateX(${-tilt.y * 10}deg)`,
          transformStyle: 'preserve-3d',
        }}
      >
        {src ? (
          <img
            src={src}
            alt="Deep's avatar"
            className="size-full object-contain drop-shadow-2xl"
          />
        ) : (
          <FaceArt />
        )}
      </div>
    </div>
  );
}

function FaceArt() {
  return (
    <svg
      viewBox="0 -20 300 340"
      role="img"
      aria-label="Illustrated face of Deep"
      className="size-full drop-shadow-2xl"
    >
      <defs>
        <radialGradient id="dSkin" cx="42%" cy="36%" r="72%">
          <stop offset="0%" stopColor="#d9a37c" />
          <stop offset="55%" stopColor="#b37a54" />
          <stop offset="100%" stopColor="#83543a" />
        </radialGradient>
        <radialGradient id="dEar" cx="40%" cy="40%" r="70%">
          <stop offset="0%" stopColor="#b9805a" />
          <stop offset="100%" stopColor="#85563b" />
        </radialGradient>
        <linearGradient id="dHair" x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#3b302a" />
          <stop offset="55%" stopColor="#1e1814" />
          <stop offset="100%" stopColor="#0f0c0a" />
        </linearGradient>
        <linearGradient id="dBeard" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2a1f19" />
          <stop offset="100%" stopColor="#140f0c" />
        </linearGradient>
        <radialGradient id="dShine" cx="38%" cy="26%" r="45%">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="dIris" cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#5a3a26" />
          <stop offset="100%" stopColor="#1c120c" />
        </radialGradient>
      </defs>
      <ellipse cx="150" cy="306" rx="78" ry="9" fill="#000" opacity="0.18" />
      <ellipse cx="62" cy="178" rx="17" ry="25" fill="url(#dEar)" />
      <ellipse cx="238" cy="178" rx="17" ry="25" fill="url(#dEar)" />
      <path
        d="M150 62 C212 62 240 108 238 168 C236 226 204 284 150 290 C96 284 64 226 62 168 C60 108 88 62 150 62 Z"
        fill="url(#dSkin)"
      />
      <path
        d="M70 196 C78 246 110 282 150 288 C190 282 222 246 230 196 C222 240 194 268 150 272 C106 268 78 240 70 196 Z"
        fill="#2a1d16"
        opacity="0.28"
      />
      <path
        d="M112 218 C124 206 140 204 150 210 C160 204 176 206 188 218 C182 226 172 222 162 222 L150 224 L138 222 C128 222 118 226 112 218 Z"
        fill="url(#dBeard)"
      />
      <path
        d="M120 222 C118 236 122 248 128 256 C136 272 164 272 172 256 C178 248 182 236 180 222 C176 240 168 252 150 254 C132 252 124 240 120 222 Z"
        fill="url(#dBeard)"
        opacity="0.9"
      />
      <path
        d="M132 236 C142 246 158 246 168 236 C162 252 138 252 132 236 Z"
        fill="#7a3d2c"
      />
      <path
        d="M136 237 C144 241 156 241 164 237"
        stroke="#f3e6de"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M150 150 C146 172 140 186 142 192 C148 198 156 198 162 192"
        stroke="#8a5536"
        strokeWidth="3.5"
        fill="none"
        strokeLinecap="round"
      />
      <ellipse cx="150" cy="186" rx="16" ry="8" fill="#c88c63" opacity="0.5" />
      <ellipse cx="112" cy="156" rx="21" ry="15" fill="#fff" />
      <ellipse cx="188" cy="156" rx="21" ry="15" fill="#fff" />
      <circle cx="114" cy="157" r="10.5" fill="url(#dIris)" />
      <circle cx="190" cy="157" r="10.5" fill="url(#dIris)" />
      <circle cx="114" cy="157" r="5" fill="#0b0705" />
      <circle cx="190" cy="157" r="5" fill="#0b0705" />
      <circle cx="118" cy="152" r="3.2" fill="#fff" />
      <circle cx="194" cy="152" r="3.2" fill="#fff" />
      <path
        d="M90 150 C98 138 126 136 134 146"
        stroke="#3b2a20"
        strokeWidth="2.5"
        fill="none"
        opacity="0.5"
      />
      <path
        d="M166 146 C174 136 202 138 210 150"
        stroke="#3b2a20"
        strokeWidth="2.5"
        fill="none"
        opacity="0.5"
      />
      <path
        d="M88 132 C100 120 122 118 136 124"
        stroke="#17110e"
        strokeWidth="8"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M164 124 C178 118 200 120 212 132"
        stroke="#17110e"
        strokeWidth="8"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M60 176 C46 112 66 56 116 30 C150 12 206 12 238 40 C264 64 262 116 244 160 C238 134 228 114 212 104 C206 118 192 124 180 116 C184 104 178 96 168 96 C158 110 136 114 120 106 C122 98 118 92 110 92 C94 106 80 122 76 148 C74 160 72 168 70 182 Z"
        fill="url(#dHair)"
      />
      <path
        d="M84 70 C94 30 140 4 190 8 C170 16 156 28 150 42 C168 22 206 14 236 28 C206 32 186 46 176 64 C196 56 222 58 240 74 C210 72 186 80 170 96 C150 78 112 70 84 70 Z"
        fill="#3a2f28"
      />
      <path
        d="M120 22 C126 6 146 -8 168 -6 C152 2 144 12 142 24 Z"
        fill="#1a1411"
      />
      <path
        d="M176 10 C192 -4 220 -6 236 8 C220 6 204 10 194 22 Z"
        fill="#241c18"
      />
      <path
        d="M220 34 C238 20 262 26 270 46 C256 40 242 42 232 52 Z"
        fill="#17110e"
      />
      <path
        d="M70 110 C60 90 64 66 78 52 C76 70 80 88 90 100 Z"
        fill="#1a1411"
      />
      <path
        d="M104 48 C124 32 150 26 174 30"
        stroke="#5a4a40"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
        opacity="0.55"
      />
      <path
        d="M150 60 C176 46 204 46 226 56"
        stroke="#5a4a40"
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
        opacity="0.45"
      />
      <ellipse cx="128" cy="116" rx="70" ry="54" fill="url(#dShine)" />
    </svg>
  );
}
