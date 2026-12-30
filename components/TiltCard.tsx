'use client';

import React, { useRef } from 'react';
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import { cn } from '@/lib/utils';

interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  maxTiltDeg?: number;
  onClick?: () => void;
}

export function TiltCard({
  children,
  className,
  maxTiltDeg = 5,
  onClick,
}: TiltCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sheenX = useMotionValue(50);
  const sheenY = useMotionValue(50);

  const springConfig = { stiffness: 260, damping: 24, mass: 0.5 };
  const rotateX = useSpring(useMotionTemplate`${y}deg`, springConfig);
  const rotateY = useSpring(useMotionTemplate`${x}deg`, springConfig);
  const sheenBg = useMotionTemplate`radial-gradient(320px circle at ${sheenX}% ${sheenY}%, rgba(59, 130, 246, 0.08), transparent 72%)`;

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;

    x.set((px - 0.5) * maxTiltDeg * 2);
    y.set((0.5 - py) * maxTiltDeg * 2);
    sheenX.set(px * 100);
    sheenY.set(py * 100);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
    sheenX.set(50);
    sheenY.set(50);
  };

  return (
    <div className="perspective-stage h-full">
      <motion.div
        ref={ref}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={onClick}
        style={
          prefersReducedMotion
            ? undefined
            : {
                rotateX,
                rotateY,
                transformStyle: 'preserve-3d',
              }
        }
        className={cn(
          'relative h-full overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors duration-200 dark:border-slate-800 dark:bg-[#111827]',
          className
        )}
      >
        {!prefersReducedMotion && (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 opacity-0 transition-opacity duration-200 hover:opacity-100 group-hover:opacity-100"
            style={{ background: sheenBg }}
          />
        )}
        <div className="relative z-10 h-full">{children}</div>
      </motion.div>
    </div>
  );
}
