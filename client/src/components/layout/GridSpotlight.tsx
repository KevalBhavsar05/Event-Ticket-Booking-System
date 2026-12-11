import { useEffect, useRef } from 'react';

/**
 * Renders a pixel-aligned illuminated grid layer behind cards.
 * Whenever the pointer hovers any `[data-slot="card"]`, the global 32px grid
 * lights up in the theme's primary lime-olive tone around and behind that card.
 */
export function GridSpotlight() {
  const layerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = layerRef.current;
    if (!el) return;

    let rafId: number | null = null;
    let active = false;
    let targetX = 0;
    let targetY = 0;
    let targetRadius = 320;

    const flush = () => {
      rafId = null;
      el.style.setProperty('--grid-glow-x', `${targetX}px`);
      el.style.setProperty('--grid-glow-y', `${targetY}px`);
      el.style.setProperty('--grid-glow-r', `${targetRadius}px`);
      el.style.opacity = active ? '1' : '0';
    };

    const scheduleFlush = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(flush);
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      const card = target?.closest<HTMLElement>('[data-slot="card"]');

      if (card) {
        const rect = card.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        // Blend card center (65%) with cursor position (35%) so the entire
        // grid behind the card lights up while still feeling cursor-responsive.
        targetX = centerX * 0.65 + event.clientX * 0.35;
        targetY = centerY * 0.65 + event.clientY * 0.35;
        targetRadius = Math.max(rect.width, rect.height) * 0.85 + 90;
        active = true;
      } else if (active) {
        active = false;
      } else {
        return;
      }

      scheduleFlush();
    };

    const handlePointerLeave = () => {
      if (!active) return;
      active = false;
      scheduleFlush();
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('mouseleave', handlePointerLeave);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  return (
    <div
      ref={layerRef}
      aria-hidden="true"
      className="grid-spotlight-layer pointer-events-none fixed inset-0 z-0 opacity-0 transition-opacity duration-300 ease-out"
    />
  );
}
