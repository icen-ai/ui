import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw, Boxes } from 'lucide-react';
import { Button, useText } from '@shared/ui.jsx';

// Build a small polygon model from circular sections. The same part IDs index the BOM.
const geometry = [
  {
    id: 'A-110',
    color: [126, 155, 168],
    bands: [
      [1, 47],
      [5, 52],
      [11, 49],
      [14, 38],
    ],
  },
  {
    id: 'A-120',
    color: [158, 178, 182],
    bands: [
      [12, 6],
      [99, 6],
      [103, 8],
    ],
  },
  {
    id: 'A-130',
    color: [162, 125, 76],
    bands: [
      [102, 10],
      [111, 10],
      [115, 7],
    ],
  },
  {
    id: 'A-140',
    color: [112, 152, 132],
    bands: [
      [114, 9],
      [122, 18],
      [145, 53],
      [148, 54],
    ],
  },
  {
    id: 'A-150',
    color: [225, 210, 175],
    bands: [
      [145, 49],
      [148.5, 49],
    ],
  },
];
function center(y) {
  return y <= 14 ? [0, 0] : [-12 + (y - 14) * 0.17, (y - 14) * 0.09];
}
function draw(canvas, angle, explode, selection) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { width: w, height: h } = canvas.getBoundingClientRect();
  if (!w || !h) return;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);
  const theta = (angle * Math.PI) / 180,
    scale = Math.min(w / 180, h / (explode ? 260 : 213));
  const project = ([x, y, z]) => {
    const u = x * Math.cos(theta) - z * Math.sin(theta),
      v = x * Math.sin(theta) + z * Math.cos(theta);
    return [w * 0.5 + u * scale, h * 0.81 + (0.42 * v - 0.88 * y) * scale, v * 0.88 + y * 0.42];
  };
  const faces = [];
  geometry.forEach((part, index) => {
    const lift = explode ? index * 10 : 0;
    const rings = part.bands.map(([y, r]) =>
      Array.from({ length: 36 }, (_, i) => {
        const a = (i * Math.PI) / 18;
        const [cx, cz] = center(y);
        return project([cx + r * Math.cos(a), y + lift, cz + r * Math.sin(a)]);
      }),
    );
    const add = (verts, light) =>
      faces.push({
        verts,
        depth: verts.reduce((s, p) => s + p[2], 0) / verts.length,
        fill: 'rgb(' + part.color.map((c) => Math.round(c * light)).join(',') + ')',
        active: selection === part.id,
      });
    for (let r = 1; r < rings.length; r++)
      for (let i = 0; i < 36; i++) {
        const j = (i + 1) % 36;
        add(
          [rings[r - 1][i], rings[r - 1][j], rings[r][j], rings[r][i]],
          0.74 + 0.25 * Math.cos((i * Math.PI) / 18 + theta - 0.8),
        );
      }
    add(rings.at(-1), 1.05);
  });
  faces.sort((a, b) => a.depth - b.depth);
  for (const face of faces) {
    ctx.beginPath();
    face.verts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = face.fill;
    ctx.fill();
    ctx.lineWidth = face.active ? 0.85 : 0.45;
    ctx.strokeStyle = face.active ? '#304b88' : face.fill;
    ctx.stroke();
  }
}
export default function Assembly({ selected }) {
  const ref = useRef(null),
    drag = useRef(null),
    t = useText();
  const [angle, setAngle] = useState(32),
    [explode, setExplode] = useState(false);
  useEffect(() => {
    const paint = () => draw(ref.current, angle, explode, selected);
    const observer = new ResizeObserver(paint);
    observer.observe(ref.current);
    paint();
    return () => observer.disconnect();
  }, [angle, explode, selected]);
  return (
    <div className="assembly">
      <div className="cad-label">AXON / LW-01</div>
      <canvas
        ref={ref}
        role="img"
        aria-label={t('Luma 台灯装配视图', 'Luma lamp assembly view')}
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, a: angle };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (drag.current)
            setAngle(Math.round((drag.current.a + (e.clientX - drag.current.x) * 0.8 + 720) % 360));
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      />
      <div className="cad-controls">
        <Button icon={Boxes} aria-pressed={explode} onClick={() => setExplode(!explode)}>
          {t('爆炸视图', 'Explode')}
        </Button>
        <label>
          <RotateCcw size={14} />
          <input
            aria-label={t('旋转模型', 'Rotate assembly')}
            type="range"
            min="0"
            max="359"
            value={angle}
            onChange={(e) => setAngle(Number(e.target.value))}
          />
        </label>
      </div>
    </div>
  );
}
