"use client";

import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import styles from "./hero.module.css";

const REST_WEIGHT = 700;
const MAX_WEIGHT = 900;
const RADIUS = 110;
const SMOOTHING = 0.2;
const GAUSSIAN_EDGE = Math.exp(-2);

type Point = { x: number; y: number };
type Glyph = Point & {
  element: HTMLSpanElement;
  weight: number;
  writtenWeight: number;
};
type Line = {
  source: HTMLSpanElement;
  overlay: HTMLSpanElement;
  glyphs: Glyph[];
};

export function ProximityLine({ text }: { text: string }) {
  return (
    <span className={styles.proximityLine} data-proximity-line>
      <span data-proximity-source>{text}</span>
      <span className={styles.proximityOverlay} data-proximity-overlay aria-hidden="true" />
    </span>
  );
}

function measureLine(line: HTMLElement): Line | null {
  const source = line.querySelector<HTMLSpanElement>("[data-proximity-source]");
  const overlay = line.querySelector<HTMLSpanElement>("[data-proximity-overlay]");
  const text = source?.firstChild;
  if (!source || !overlay || !(text instanceof Text)) return null;

  const bounds = line.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return null;

  const range = document.createRange();
  if (typeof range.getBoundingClientRect !== "function") return null;
  const glyphs: Glyph[] = [];
  let offset = 0;
  for (const letter of text.data) {
    range.setStart(text, offset);
    offset += letter.length;
    range.setEnd(text, offset);
    if (!letter.trim()) continue;

    const rect = range.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;

    const left = rect.left - bounds.left;
    const element = document.createElement("span");
    element.className = styles.proximityGlyph;
    element.textContent = letter;
    element.style.left = `${left}px`;
    element.style.setProperty("--proximity-gradient-width", `${bounds.width}px`);
    element.style.setProperty("--proximity-gradient-offset", `${-left}px`);
    glyphs.push({
      element,
      x: left + rect.width / 2,
      y: rect.top - bounds.top + rect.height / 2,
      weight: REST_WEIGHT,
      writtenWeight: REST_WEIGHT,
    });
  }
  return { source, overlay, glyphs };
}

type VariableProximityProps = {
  id: string;
  label: string;
  surfaceRef: RefObject<HTMLElement | null>;
  children: ReactNode;
};

export default function VariableProximity({ id, label, surfaceRef, children }: VariableProximityProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const pointer = useRef<Point | null>(null);
  const frame = useRef<number | null>(null);

  useEffect(() => {
    const heading = headingRef.current;
    const surface = surfaceRef.current;
    const fonts = document.fonts;
    if (!heading || !surface || !fonts) return;

    const fineHover = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let deactivate: (() => void) | undefined;

    function enable(heading: HTMLHeadingElement, surface: HTMLElement) {
      let enabled = true;
      let fontReady = false;
      let dirty = true;
      let lines: Line[] = [];
      let lastFrame: number | null = null;
      let trackTransitionUntil = 0;

      function clearLines() {
        for (const line of lines) {
          line.source.removeAttribute("data-proximity-replaced");
          line.overlay.replaceChildren();
        }
        lines = [];
      }

      function stop() {
        if (frame.current !== null) cancelAnimationFrame(frame.current);
        frame.current = null;
        lastFrame = null;
      }

      function schedule() {
        if (enabled && fontReady && !document.hidden && frame.current === null) {
          frame.current = requestAnimationFrame(animate);
        }
      }

      function animate(now: number) {
        frame.current = null;
        const mouse = pointer.current;
        if (dirty) {
          dirty = false;
          // Read the original text geometry before replacing any visual layers.
          const measured = Array.from(
            heading.querySelectorAll<HTMLElement>("[data-proximity-line]"),
            measureLine,
          );
          clearLines();
          if (measured.some((line) => line === null)) return;
          for (const line of measured) {
            if (!line) continue;
            line.overlay.replaceChildren(...line.glyphs.map(({ element }) => element));
            lines.push(line);
          }
          if (mouse) schedule();
          return;
        }

        const elapsed = lastFrame === null ? 16 : Math.min(now - lastFrame, 64);
        const ease = 1 - Math.exp(-elapsed / (SMOOTHING * 400));
        const origins = lines.map(({ overlay }) => mouse ? overlay.getBoundingClientRect() : null);
        let settling = false;
        let near = false;

        lines.forEach((line, index) => {
          if (!line.source.isConnected) return;
          const origin = origins[index];
          let replaced = false;

          for (const glyph of line.glyphs) {
            const distance = mouse && origin
              ? Math.hypot(mouse.x - origin.left - glyph.x, mouse.y - origin.top - glyph.y)
              : Infinity;
            const strength = distance < RADIUS
              ? (Math.exp(-2 * (distance / RADIUS) ** 2) - GAUSSIAN_EDGE) / (1 - GAUSSIAN_EDGE)
              : 0;
            const target = REST_WEIGHT + strength * (MAX_WEIGHT - REST_WEIGHT);
            near ||= strength > 0;
            glyph.weight += (target - glyph.weight) * ease;
            if (Math.abs(target - glyph.weight) < 0.5) {
              glyph.weight = target;
            } else {
              settling = true;
            }
            const weight = Math.round(glyph.weight);
            if (weight !== glyph.writtenWeight) {
              glyph.element.style.fontVariationSettings = `"wght" ${weight}`;
              glyph.writtenWeight = weight;
            }
            replaced ||= weight !== REST_WEIGHT;
          }
          if (line.source.hasAttribute("data-proximity-replaced") !== replaced) {
            line.source.toggleAttribute("data-proximity-replaced", replaced);
          }
        });

        lastFrame = settling || (near && now < trackTransitionUntil) ? now : null;
        if (lastFrame !== null) schedule();
      }

      function invalidate() {
        dirty = true;
        schedule();
      }

      function onMove(event: PointerEvent) {
        if (event.pointerType !== "mouse") return;
        pointer.current = { x: event.clientX, y: event.clientY };
        schedule();
      }

      function onLeave() {
        pointer.current = null;
        schedule();
      }

      function onScroll() {
        if (pointer.current) schedule();
      }

      function onVisibilityChange() {
        if (document.hidden) {
          pointer.current = null;
          stop();
          clearLines();
          dirty = true;
        }
      }

      const mutations = new MutationObserver((records) => {
        if (records.every(({ target }) =>
          target instanceof Element && target.closest("[data-proximity-overlay]"),
        )) return;
        // Both the outgoing and incoming Motion spans can move during this window.
        trackTransitionUntil = performance.now() + 900;
        invalidate();
      });
      mutations.observe(heading, { childList: true, subtree: true, characterData: true });
      const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(invalidate);
      resize?.observe(heading);

      const family = getComputedStyle(heading).fontFamily.split(",")[0].trim();
      fonts.load(`${REST_WEIGHT} 16px ${family}`, heading.textContent ?? "").then(
        (faces) => {
          if (!enabled || !faces.length) return;
          fontReady = true;
          invalidate();
        },
        () => { /* The original headline remains visible. */ },
      );

      surface.addEventListener("pointermove", onMove, { passive: true });
      surface.addEventListener("pointerleave", onLeave, { passive: true });
      surface.addEventListener("pointercancel", onLeave, { passive: true });
      window.addEventListener("blur", onLeave);
      window.addEventListener("resize", invalidate);
      window.addEventListener("scroll", onScroll, { capture: true, passive: true });
      fonts.addEventListener("loadingdone", invalidate);
      document.addEventListener("visibilitychange", onVisibilityChange);

      return () => {
        enabled = false;
        pointer.current = null;
        stop();
        mutations.disconnect();
        resize?.disconnect();
        clearLines();
        surface.removeEventListener("pointermove", onMove);
        surface.removeEventListener("pointerleave", onLeave);
        surface.removeEventListener("pointercancel", onLeave);
        window.removeEventListener("blur", onLeave);
        window.removeEventListener("resize", invalidate);
        window.removeEventListener("scroll", onScroll, true);
        fonts.removeEventListener("loadingdone", invalidate);
        document.removeEventListener("visibilitychange", onVisibilityChange);
      };
    }

    function updateAvailability() {
      if (fineHover.matches && !reducedMotion.matches) {
        if (!deactivate && heading && surface) deactivate = enable(heading, surface);
      } else {
        deactivate?.();
        deactivate = undefined;
      }
    }

    updateAvailability();
    fineHover.addEventListener("change", updateAvailability);
    reducedMotion.addEventListener("change", updateAvailability);
    return () => {
      deactivate?.();
      fineHover.removeEventListener("change", updateAvailability);
      reducedMotion.removeEventListener("change", updateAvailability);
    };
  }, [surfaceRef]);

  return <h1 id={id} ref={headingRef} aria-label={label}>{children}</h1>;
}
