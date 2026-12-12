"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import styles from "./hero.module.css";

const CELL_SIZE = 44;
const FADE_DURATION_MS = 900;

interface ActiveCell {
  col: number;
  row: number;
  activatedAt: number;
  isLime: boolean;
}

export default function HoverGridCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion) return;
    const canvas = canvasRef.current;
    const parent = canvas?.parentElement;
    if (!canvas || !parent) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const activeCells = new Map<string, ActiveCell>();
    let rafId: number | null = null;
    let lastCell: { col: number; row: number } | null = null;
    let width = 0;
    let height = 0;

    const resize = () => {
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const activateCell = (col: number, row: number, now: number) => {
      const key = `${col},${row}`;
      const isLime = Math.abs(col * 7 + row * 13) % 5 === 0;
      activeCells.set(key, { col, row, activatedAt: now, isLime });
    };

    const draw = (now: number) => {
      ctx.clearRect(0, 0, width, height);

      for (const [key, cell] of activeCells) {
        const elapsed = now - cell.activatedAt;
        if (elapsed >= FADE_DURATION_MS) {
          activeCells.delete(key);
          continue;
        }

        const t = 1 - elapsed / FADE_DURATION_MS;
        const intensity = t * t;
        const x = cell.col * CELL_SIZE;
        const y = cell.row * CELL_SIZE;

        const rgb = cell.isLime ? "232, 255, 0" : "75, 226, 196";
        ctx.fillStyle = `rgba(${rgb}, ${(0.15 * intensity).toFixed(3)})`;
        ctx.fillRect(x + 0.5, y + 0.5, CELL_SIZE - 1, CELL_SIZE - 1);

        ctx.strokeStyle = `rgba(${rgb}, ${(0.45 * intensity).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, CELL_SIZE - 1, CELL_SIZE - 1);
      }

      if (activeCells.size > 0) {
        rafId = requestAnimationFrame(draw);
      } else {
        rafId = null;
      }
    };

    const scheduleDraw = () => {
      if (rafId === null) {
        rafId = requestAnimationFrame(draw);
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      const rect = parent.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;

      const col = Math.floor(x / CELL_SIZE);
      const row = Math.floor(y / CELL_SIZE);
      const now = performance.now();

      if (lastCell && (lastCell.col !== col || lastCell.row !== row)) {
        const dc = col - lastCell.col;
        const dr = row - lastCell.row;
        const steps = Math.max(Math.abs(dc), Math.abs(dr));
        for (let s = 1; s <= steps; s++) {
          const ic = Math.round(lastCell.col + (dc * s) / steps);
          const ir = Math.round(lastCell.row + (dr * s) / steps);
          activateCell(ic, ir, now);
        }
      } else {
        activateCell(col, row, now);
      }

      lastCell = { col, row };
      scheduleDraw();
    };

    const handleMouseLeave = () => {
      lastCell = null;
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(parent);
    parent.addEventListener("mousemove", handleMouseMove, { passive: true });
    parent.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      observer.disconnect();
      parent.removeEventListener("mousemove", handleMouseMove);
      parent.removeEventListener("mouseleave", handleMouseLeave);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  return <canvas ref={canvasRef} className={styles.gridCanvas} aria-hidden="true" />;
}
