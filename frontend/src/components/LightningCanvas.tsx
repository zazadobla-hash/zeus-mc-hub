import { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  a: number;
  c: string;
}

interface Bolt {
  segs: { x: number; y: number }[][];
  life: number;
}

// Subtle storm: drifting sparks + an occasional gold lightning discharge. Disabled for reduced motion.
export function LightningCanvas({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let raf = 0;
    let bolt: Bolt | null = null;
    let nextAt = performance.now() + 900;
    let particles: Particle[] = [];

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(rect.width, 1) * dpr;
      canvas.height = Math.max(rect.height, 1) * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      particles = Array.from({ length: 30 }, () => ({
        x: Math.random() * Math.max(rect.width, 1),
        y: Math.random() * Math.max(rect.height, 1),
        vx: (Math.random() - 0.5) * 0.15,
        vy: -0.05 - Math.random() * 0.2,
        a: 0.08 + Math.random() * 0.15,
        c: Math.random() > 0.5 ? "rgba(251,191,36,1)" : "rgba(56,189,248,1)",
      }));
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const makeBolt = (w: number, h: number): Bolt => {
      const segs: { x: number; y: number }[][] = [];
      const main: { x: number; y: number }[] = [{ x: w * (0.2 + Math.random() * 0.6), y: -10 }];
      let bx = main[0].x;
      let by = main[0].y;
      while (by < h * (0.55 + Math.random() * 0.3)) {
        by += h * 0.05 + Math.random() * h * 0.09;
        bx += (Math.random() - 0.5) * w * 0.1;
        main.push({ x: bx, y: by });
      }
      segs.push(main);
      const branchCount = 1 + Math.floor(Math.random() * 2);
      for (let i = 0; i < branchCount; i++) {
        const start = main[Math.floor(main.length * (0.3 + Math.random() * 0.4))] ?? main[0];
        const branch: { x: number; y: number }[] = [{ ...start }];
        let cx = start.x;
        let cy = start.y;
        const dir = Math.random() > 0.5 ? 1 : -1;
        for (let j = 0; j < 4; j++) {
          cx += dir * (8 + Math.random() * 26);
          cy += 14 + Math.random() * 30;
          branch.push({ x: cx, y: cy });
        }
        segs.push(branch);
      }
      return { segs, life: 1 };
    };

    const draw = (t: number) => {
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      ctx.clearRect(0, 0, w, h);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -4) {
          p.y = h + 4;
          p.x = Math.random() * w;
        }
        if (p.x < -4) p.x = w + 4;
        else if (p.x > w + 4) p.x = -4;
        ctx.globalAlpha = p.a;
        ctx.fillStyle = p.c;
        ctx.fillRect(p.x, p.y, 2, 2);
      }
      if (!bolt && t > nextAt) bolt = makeBolt(w, h);
      if (bolt) {
        bolt.life -= 0.035;
        ctx.globalAlpha = Math.max(bolt.life, 0);
        ctx.lineWidth = 1.6;
        ctx.lineJoin = "round";
        ctx.strokeStyle = "#FBBF24";
        ctx.shadowColor = "rgba(251, 191, 36, 0.9)";
        ctx.shadowBlur = 14;
        for (const seg of bolt.segs) {
          ctx.beginPath();
          seg.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
          ctx.stroke();
        }
        ctx.shadowBlur = 0;
        if (bolt.life <= 0) {
          bolt = null;
          nextAt = t + 1600 + Math.random() * 2800;
        }
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
