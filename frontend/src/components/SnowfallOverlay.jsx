import { useEffect, useRef } from 'react';
import { useTheme } from '../context/ThemeContext';

export default function SnowfallOverlay({ surfaceSelector = '.leaderboard-queue, .refresh-btn' }) {
  const canvasRef = useRef(null);
  const { isDark, snowSpeed } = useTheme();
  const isDarkRef = useRef(isDark);
  const snowSpeedRef = useRef(snowSpeed);

  useEffect(() => {
    isDarkRef.current = isDark;
  }, [isDark]);

  useEffect(() => {
    snowSpeedRef.current = snowSpeed;
  }, [snowSpeed]);

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return undefined;
    }

    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId = null;

    const BUCKET_PX = 4;
    const MAX_PILE_HEIGHT = 9;
    const pileMap = new WeakMap();
    let activeSurfaces = [];
    let prevSurfaceMap = new Map();
    const puffs = [];

    function shedSnowFromSurface(prev) {
      const { left, top, pile } = prev;
      for (let i = 0; i < pile.length; i++) {
        const h = pile[i];
        if (h <= 0.15) continue;
        const count = Math.max(1, Math.min(3, Math.round(h / 1.5)));
        for (let k = 0; k < count; k++) {
          puffs.push({
            x: left + i * BUCKET_PX + Math.random() * BUCKET_PX,
            y: top - Math.random() * h,
            vx: (Math.random() - 0.5) * 0.85,
            vy: 0.45 + Math.random() * 0.95,
            r: 1.1 + Math.random() * 1.7,
            alpha: 0.8 + Math.random() * 0.2,
            gravity: 0.022,
            fade: 0.0045
          });
        }
      }
    }

    function getOrSyncPile(el, surfaceWidth) {
      const needed = Math.max(0, Math.floor(surfaceWidth / BUCKET_PX));
      let pile = pileMap.get(el);
      if (!pile || pile.length !== needed) {
        const next = new Array(needed).fill(0);
        if (pile) {
          for (let i = 0; i < Math.min(pile.length, needed); i++) {
            next[i] = pile[i];
          }
        }
        pile = next;
        pileMap.set(el, pile);
      }
      return pile;
    }

    function clearSnowAt(clientX, clientY) {
      for (const s of activeSurfaces) {
        const { left, right, top, pile } = s;
        if (!pile.length) continue;
        if (
          clientX < left - 18 ||
          clientX > right + 18 ||
          clientY < top - MAX_PILE_HEIGHT - 16 ||
          clientY > top + 18
        ) {
          continue;
        }

        const centerBucket = Math.floor((clientX - left) / BUCKET_PX);
        const brushRadius = 7;
        let sweptAmount = 0;

        for (let offset = -brushRadius; offset <= brushRadius; offset++) {
          const idx = centerBucket + offset;
          if (idx < 0 || idx >= pile.length) continue;
          const factor = 1 - Math.abs(offset) / (brushRadius + 1);
          const removed = pile[idx] * Math.min(1, factor * 1.35);
          if (removed > 0.05) {
            sweptAmount += removed;
            pile[idx] = Math.max(0, pile[idx] - removed);
          }
        }

        const puffCount = Math.min(7, Math.floor(sweptAmount * 0.9));
        for (let i = 0; i < puffCount; i++) {
          puffs.push({
            x: clientX + (Math.random() - 0.5) * 16,
            y: top - Math.random() * 4,
            vx: (Math.random() - 0.5) * 2.2,
            vy: -0.5 - Math.random() * 1.5,
            r: 0.9 + Math.random() * 1.4,
            alpha: 0.75 + Math.random() * 0.25
          });
        }
      }
    }

    function handlePointer(e) {
      clearSnowAt(e.clientX, e.clientY);
    }

    function handleTouch(e) {
      if (!e.touches) return;
      for (let i = 0; i < e.touches.length; i++) {
        clearSnowAt(e.touches[i].clientX, e.touches[i].clientY);
      }
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();

    const flakeCount = width < 640 ? 46 : 84;
    const flakes = Array.from({ length: flakeCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.1 + Math.random() * 2.2,
      speedY: 0.28 + Math.random() * 0.52,
      speedX: (Math.random() - 0.5) * 0.18,
      swayAmp: 0.16 + Math.random() * 0.32,
      swayFreq: 0.005 + Math.random() * 0.01,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.28 + Math.random() * 0.52
    }));

    let tick = 0;

    function drawSnowbank(left, top, surfaceWidth, pile, maxPile, dark) {
      if (pile.length < 3) return;

      for (let i = 1; i < pile.length - 1; i++) {
        pile[i] = pile[i] * 0.94 + (pile[i - 1] + pile[i + 1]) * 0.03;
      }

      const edgeBuckets = Math.min(4, Math.floor(pile.length / 4));
      for (let i = 0; i < edgeBuckets; i++) {
        const taper = (i + 1) / (edgeBuckets + 1);
        pile[i] = Math.min(pile[i], maxPile * taper);
        pile[pile.length - 1 - i] = Math.min(pile[pile.length - 1 - i], maxPile * taper);
      }

      const grad = ctx.createLinearGradient(0, top - maxPile, 0, top + 1);
      if (dark) {
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
        grad.addColorStop(1, 'rgba(226, 232, 240, 0.72)');
      } else {
        grad.addColorStop(0, 'rgba(241, 245, 249, 0.95)');
        grad.addColorStop(1, 'rgba(203, 213, 225, 0.8)');
      }
      ctx.fillStyle = grad;

      let i = 0;
      while (i < pile.length) {
        if (pile[i] <= 0.08) {
          i += 1;
          continue;
        }
        const start = i;
        while (i < pile.length && pile[i] > 0.08) {
          i += 1;
        }
        const end = i - 1;

        ctx.beginPath();
        ctx.moveTo(left + start * BUCKET_PX, top);
        for (let k = start; k <= end; k++) {
          const px = left + k * BUCKET_PX;
          const py = top - pile[k];
          if (k === start) {
            ctx.lineTo(px, py);
          } else {
            const prevX = left + (k - 1) * BUCKET_PX;
            const prevY = top - pile[k - 1];
            ctx.quadraticCurveTo(prevX, prevY, (prevX + px) / 2, (prevY + py) / 2);
          }
        }
        ctx.lineTo(left + (end + 1) * BUCKET_PX, top);
        ctx.closePath();
        ctx.fill();
      }
    }

    function draw() {
      if (!document.hidden) {
        ctx.clearRect(0, 0, width, height);
        const speed = snowSpeedRef.current;
        tick += speed;
        const dark = isDarkRef.current;

        const elements = surfaceSelector ? document.querySelectorAll(surfaceSelector) : [];
        const surfaces = [];
        const nextSurfaceMap = new Map();
        for (const el of elements) {
          const r = el.getBoundingClientRect();
          if (r.width > 36 && r.top > -20 && r.top < height + 20) {
            const inset = r.width > 300 ? 10 : 6;
            const sw = r.width - inset * 2;
            const maxPile = r.width > 300 ? MAX_PILE_HEIGHT : 6;
            const pile = getOrSyncPile(el, sw);
            const prevSurf = prevSurfaceMap.get(el);
            if (prevSurf && Math.abs(r.top - prevSurf.top) > 1.5) {
              shedSnowFromSurface(prevSurf);
              pile.fill(0);
            }
            const surf = {
              left: r.left + inset,
              right: r.right - inset,
              top: r.top,
              width: sw,
              maxPile,
              pile
            };
            surfaces.push(surf);
            nextSurfaceMap.set(el, surf);
          }
        }

        // Any surface that disappeared or lost `.active` sheds its collected snow downward
        for (const [el, prevSurf] of prevSurfaceMap.entries()) {
          if (!nextSurfaceMap.has(el)) {
            shedSnowFromSurface(prevSurf);
            pileMap.delete(el);
          }
        }
        prevSurfaceMap = nextSurfaceMap;
        activeSurfaces = surfaces;

        for (const s of surfaces) {
          drawSnowbank(s.left, s.top, s.width, s.pile, s.maxPile, dark);
        }

        for (let i = 0; i < flakes.length; i++) {
          const f = flakes[i];
          if (speed > 0) {
            f.y += f.speedY * speed;
            f.x += (f.speedX + Math.sin(tick * f.swayFreq + f.phase) * f.swayAmp) * speed;
          }

          let landed = false;
          for (const s of surfaces) {
            if (s.top > 0 && s.top < height && f.x >= s.left && f.x <= s.right) {
              const bucket = Math.min(
                s.pile.length - 1,
                Math.max(0, Math.floor((f.x - s.left) / BUCKET_PX))
              );
              const pileTop = s.top - (s.pile[bucket] || 0);
              if (f.y >= pileTop - 1 && f.y <= s.top + 4) {
                const deposit = f.r * 0.42;
                s.pile[bucket] = Math.min(s.maxPile, s.pile[bucket] + deposit);
                if (bucket > 0) s.pile[bucket - 1] = Math.min(s.maxPile, s.pile[bucket - 1] + deposit * 0.5);
                if (bucket < s.pile.length - 1) s.pile[bucket + 1] = Math.min(s.maxPile, s.pile[bucket + 1] + deposit * 0.5);

                f.y = -6;
                f.x = Math.random() * width;
                landed = true;
                break;
              }
            }
          }
          if (landed) continue;

          if (f.y > height + 6) {
            f.y = -6;
            f.x = Math.random() * width;
          }
          if (f.x > width + 6) f.x = -6;
          if (f.x < -6) f.x = width + 6;

          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fillStyle = dark
            ? `rgba(255, 255, 255, ${f.alpha})`
            : `rgba(148, 163, 184, ${Math.min(0.65, f.alpha * 0.85)})`;
          ctx.fill();
        }

        for (let i = puffs.length - 1; i >= 0; i--) {
          const p = puffs[i];
          p.x += p.vx;
          p.y += p.vy;
          p.vy += p.gravity ?? 0.045;
          p.alpha -= p.fade ?? 0.035;
          if (p.alpha <= 0 || p.y > height + 10) {
            puffs.splice(i, 1);
            continue;
          }
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = dark
            ? `rgba(255, 255, 255, ${p.alpha})`
            : `rgba(148, 163, 184, ${p.alpha})`;
          ctx.fill();
        }
      }
      rafId = window.requestAnimationFrame(draw);
    }

    rafId = window.requestAnimationFrame(draw);
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', handlePointer, { passive: true });
    window.addEventListener('pointerdown', handlePointer, { passive: true });
    window.addEventListener('touchmove', handleTouch, { passive: true });
    window.addEventListener('touchstart', handleTouch, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointer);
      window.removeEventListener('pointerdown', handlePointer);
      window.removeEventListener('touchmove', handleTouch);
      window.removeEventListener('touchstart', handleTouch);
    };
  }, [surfaceSelector]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 40
      }}
    />
  );
}
