"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from "react";
import { createPortal } from "react-dom";
import "./TargetCursor.css";

const CORNER_ANGLES = [0, 90, 180, 270] as const;
const QUARTER = Math.PI / 2;

export const DEFAULT_EXCLUDE_SELECTOR = [
  "input",
  "textarea",
  "select",
  "option",
  '[contenteditable="true"]',
  '[contenteditable=""]',
  '[contenteditable="plaintext-only"]',
  ".monaco-editor",
  "[disabled]",
  ":disabled",
  '[aria-disabled="true"]',
  "pre",
  "code",
  "canvas[data-interactive-3d]",
  "[data-cursor-drag]",
  "[data-cursor-resize]",
  "[data-cursor-exclude]",
  ".cursor-col-resize",
  ".cursor-row-resize",
  ".cursor-ew-resize",
  ".cursor-ns-resize",
  ".cursor-grab",
  ".cursor-grabbing",
  ".cursor-text",
  ".select-text",
].join(", ");
const ACTIVE_CURSOR_ATTRIBUTE = "data-target-cursor-active";

export interface TargetCursorProps {
  targetSelector?: string;
  excludeSelector?: string;
  cursorColor?: string;
  cursorColorOnTarget?: string;
  spinDuration?: number;
  hoverDuration?: number;
  parallaxOn?: boolean;
  hideDefaultCursor?: boolean;
  size?: number;
  cornerSize?: number;
  thickness?: number;
  padding?: number;
  matchRadius?: boolean;
  dotSize?: number;
  blendMode?: CSSProperties["mixBlendMode"];
  showLabel?: boolean;
  clickEffect?: boolean;
  container?: RefObject<HTMLElement | null> | HTMLElement | null;
}

interface SpringState {
  x: number;
  v: number;
}

interface NormalizedSettings {
  targetSelector: string;
  excludeSelector: string;
  cursorColor: string;
  cursorColorOnTarget?: string;
  spinDuration: number;
  hoverDuration: number;
  parallaxOn: boolean;
  hideDefaultCursor: boolean;
  size: number;
  cornerSize: number;
  thickness: number;
  padding: number;
  matchRadius: boolean;
  dotSize: number;
  showLabel: boolean;
  clickEffect: boolean;
  container?: RefObject<HTMLElement | null> | HTMLElement | null;
}

const spring = (
  state: SpringState,
  goal: number,
  stiffness: number,
  damping: number,
  dt: number
): void => {
  const steps = Math.max(2, Math.ceil(dt * 120));
  const h = dt / steps;
  for (let i = 0; i < steps; i++) {
    state.v += (stiffness * (goal - state.x) - damping * state.v) * h;
    state.x += state.v * h;
  }
};

const resolveElement = (
  value: RefObject<HTMLElement | null> | HTMLElement | null | undefined
): HTMLElement | null => {
  if (!value) return null;
  if (typeof value === "object" && "current" in value) {
    return value.current ?? null;
  }
  return value;
};

const toElement = (target: EventTarget | null): Element | null => {
  if (target instanceof Element) return target;
  if (typeof Node !== "undefined" && target instanceof Node) {
    return target.parentElement;
  }
  return null;
};

const hasOpenModalDialog = (): boolean => {
  const dialogs = document.querySelectorAll("dialog[open]");
  for (let i = 0; i < dialogs.length; i++) {
    const dialog = dialogs[i];
    try {
      if (dialog.matches(":modal")) return true;
    } catch {
      return true;
    }
  }
  return false;
};

const TargetCursor = ({
  targetSelector = ".cursor-target",
  excludeSelector = DEFAULT_EXCLUDE_SELECTOR,
  cursorColor = "#ffffff",
  cursorColorOnTarget,
  spinDuration = 2,
  hoverDuration = 0.2,
  parallaxOn = true,
  hideDefaultCursor = true,
  size = 36,
  cornerSize = 12,
  thickness = 3,
  padding = 6,
  matchRadius = true,
  dotSize = 4,
  blendMode = "difference",
  showLabel = true,
  clickEffect = true,
  container,
}: TargetCursorProps) => {
  const [host, setHost] = useState<HTMLElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const cornerRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const dotRef = useRef<HTMLSpanElement | null>(null);
  const labelRef = useRef<HTMLSpanElement | null>(null);
  const wakeRef = useRef<(() => void) | null>(null);

  const settings = useMemo<NormalizedSettings>(
    () => ({
      targetSelector,
      excludeSelector,
      cursorColor,
      cursorColorOnTarget,
      spinDuration,
      hoverDuration: Math.max(0.05, hoverDuration),
      parallaxOn,
      hideDefaultCursor,
      size: Math.max(4, size),
      cornerSize: Math.max(2, cornerSize),
      thickness: Math.max(0.5, thickness),
      padding,
      matchRadius,
      dotSize: Math.max(0, dotSize),
      showLabel,
      clickEffect,
      container,
    }),
    [
      targetSelector,
      excludeSelector,
      cursorColor,
      cursorColorOnTarget,
      spinDuration,
      hoverDuration,
      parallaxOn,
      hideDefaultCursor,
      size,
      cornerSize,
      thickness,
      padding,
      matchRadius,
      dotSize,
      showLabel,
      clickEffect,
      container,
    ]
  );

  const settingsRef = useRef<NormalizedSettings>(settings);

  useEffect(() => {
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const update = () => {
      setHost(finePointer.matches && !reducedMotion.matches ? document.body : null);
    };

    update();
    finePointer.addEventListener("change", update);
    reducedMotion.addEventListener("change", update);
    return () => {
      finePointer.removeEventListener("change", update);
      reducedMotion.removeEventListener("change", update);
    };
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!host || !root) return undefined;

    const pointer = { x: 0, y: 0, inside: false, seen: false, pressed: false };
    const centerX: SpringState = { x: 0, v: 0 };
    const centerY: SpringState = { x: 0, v: 0 };
    const halfW: SpringState = { x: 0, v: 0 };
    const halfH: SpringState = { x: 0, v: 0 };
    const radius: SpringState = { x: 0, v: 0 };
    const turn: SpringState = { x: 0, v: 0 };
    const lock: SpringState = { x: 0, v: 0 };
    const press: SpringState = { x: 0, v: 0 };
    const presence: SpringState = { x: 0, v: 0 };

    let target: HTMLElement | null = null;
    let targetRadius = 0;
    let quarter = 0;
    let spinSpeed = 0;
    let raf = 0;
    let last = 0;
    let suspended = false;
    let modalOpen = hasOpenModalDialog();

    let lastLabel = "";
    let lastColor = "";
    let hovered: Element | null = null;
    let nativeCursorHiddenOn: Element | null = null;
    let lastCornerSize = -1;
    let lastThickness = -1;
    let lastDotSize = -1;
    let lastBorderRadius = "";
    let lastOpacity = "";
    let lastDotTransform = "";

    const scopeOf = (): HTMLElement | null => resolveElement(settingsRef.current.container);

    const syncStaticDimensions = (s: NormalizedSettings) => {
      if (s.cornerSize !== lastCornerSize || s.thickness !== lastThickness) {
        const sizePx = `${s.cornerSize}px`;
        const borderPx = `${s.thickness}px 0 0 ${s.thickness}px`;
        for (let i = 0; i < cornerRefs.current.length; i++) {
          const corner = cornerRefs.current[i];
          if (!corner) continue;
          if (s.cornerSize !== lastCornerSize) {
            corner.style.width = sizePx;
            corner.style.height = sizePx;
          }
          if (s.thickness !== lastThickness) {
            corner.style.borderWidth = borderPx;
          }
        }
        lastCornerSize = s.cornerSize;
        lastThickness = s.thickness;
      }

      const dot = dotRef.current;
      if (dot && s.dotSize !== lastDotSize) {
        dot.style.width = `${s.dotSize}px`;
        dot.style.height = `${s.dotSize}px`;
        dot.style.display = s.dotSize > 0 ? "" : "none";
        lastDotSize = s.dotSize;
      }
    };

    const syncNativeCursor = () => {
      const next = settingsRef.current.hideDefaultCursor && Number(lastOpacity) > 0 &&
        pointer.inside && !suspended && !modalOpen && !document.hidden ? hovered : null;
      if (next === nativeCursorHiddenOn) return;
      nativeCursorHiddenOn?.removeAttribute(ACTIVE_CURSOR_ATTRIBUTE);
      next?.setAttribute(ACTIVE_CURSOR_ATTRIBUTE, "");
      nativeCursorHiddenOn = next;
    };

    const lockOn = (next: HTMLElement | null) => {
      if (next === target) return;
      target = next;
      if (target) {
        const angle = turn.x;
        quarter = Math.round(angle / QUARTER);
        const corner = parseFloat(getComputedStyle(target).borderTopLeftRadius) || 0;
        targetRadius = corner;
        spinSpeed = 0;
      }
    };

    const suspendImmediately = () => {
      lockOn(null);
      presence.x = 0;
      presence.v = 0;
      lock.x = 0;
      lock.v = 0;
      press.x = 0;
      press.v = 0;
      pointer.seen = false;
      if (lastOpacity !== "0") {
        root.style.opacity = "0";
        lastOpacity = "0";
      }
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      last = 0;
      syncNativeCursor();
    };

    const frame = (now: number) => {
      raf = 0;
      if (document.hidden || suspended || modalOpen) {
        last = 0;
        return;
      }

      const s = settingsRef.current;
      syncStaticDimensions(s);

      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;

      if (target && (!target.isConnected ||
          target.checkVisibility?.({ visibilityProperty: true, opacityProperty: true }) === false)) {
        lockOn(null);
      }
      let rect = target ? target.getBoundingClientRect() : null;
      if (rect && (rect.width <= 0 || rect.height <= 0)) {
        lockOn(null);
        rect = null;
      }

      const locked = !!rect && pointer.inside;
      const snapW = 4.6 / s.hoverDuration;
      const snapK = snapW * snapW;
      const snapC = 2 * 0.62 * snapW;

      spring(presence, pointer.inside ? 1 : 0, 260, 32, dt);
      spring(lock, locked ? 1 : 0, snapK, 2 * snapW, dt);
      spring(press, pointer.pressed && s.clickEffect ? 1 : 0, 900, 40, dt);

      let goalX = pointer.x;
      let goalY = pointer.y;
      let goalW = s.size / 2;
      let goalH = s.size / 2;
      let goalR = Math.min(2, s.cornerSize / 4);

      if (locked && rect) {
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const lean = s.parallaxOn ? 0.08 : 0;
        goalX = cx + (pointer.x - cx) * lean;
        goalY = cy + (pointer.y - cy) * lean;
        const odd = Math.abs(quarter) % 2 === 1;
        const w = rect.width / 2 + s.padding;
        const h = rect.height / 2 + s.padding;
        goalW = odd ? h : w;
        goalH = odd ? w : h;
        goalR = s.matchRadius ? Math.min(targetRadius + Math.max(0, s.padding), s.cornerSize) : 0;
      }

      if (!pointer.inside && presence.x < 0.01) pointer.seen = false;
      if (!pointer.seen) {
        centerX.x = goalX;
        centerY.x = goalY;
        halfW.x = goalW;
        halfH.x = goalH;
        pointer.seen = pointer.inside;
      }

      const follow = locked ? snapK : 2200;
      const followC = locked ? snapC : 2 * Math.sqrt(2200);
      spring(centerX, goalX, follow, followC, dt);
      spring(centerY, goalY, follow, followC, dt);
      spring(halfW, goalW, snapK, snapC, dt);
      spring(halfH, goalH, snapK, snapC, dt);
      spring(radius, goalR, snapK, 2 * snapW, dt);

      if (locked) {
        spring(turn, quarter * QUARTER, snapK, snapC, dt);
      } else {
        const speed = s.spinDuration > 0 ? (Math.PI * 2) / s.spinDuration : 0;
        spinSpeed += (speed - spinSpeed) * (1 - Math.exp(-dt * 3));
        turn.v = spinSpeed;
        turn.x += spinSpeed * dt;
      }

      const squeeze = 1 - press.x * 0.14;
      const cos = Math.cos(turn.x);
      const sin = Math.sin(turn.x);
      const w = Math.max(0, halfW.x) * squeeze;
      const h = Math.max(0, halfH.x) * squeeze;
      const local: readonly [number, number][] = [
        [-w, -h],
        [w, -h],
        [w, h],
        [-w, h],
      ];
      const r = Math.max(0, Math.min(radius.x, s.cornerSize));
      const radiusValue = `${r.toFixed(2)}px`;
      const radiusChanged = radiusValue !== lastBorderRadius;
      if (radiusChanged) lastBorderRadius = radiusValue;

      const degrees = (turn.x * 180) / Math.PI;
      let left = Infinity;
      let top = Infinity;

      for (let i = 0; i < cornerRefs.current.length; i++) {
        const corner = cornerRefs.current[i];
        if (!corner) continue;
        const [lx, ly] = local[i];
        const x = centerX.x + lx * cos - ly * sin;
        const y = centerY.x + lx * sin + ly * cos;
        left = Math.min(left, x);
        top = Math.min(top, y);
        corner.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${(CORNER_ANGLES[i] + degrees).toFixed(2)}deg)`;
        if (radiusChanged) {
          corner.style.borderTopLeftRadius = radiusValue;
        }
      }

      const dot = dotRef.current;
      if (dot && s.dotSize > 0) {
        const dotScale = 1 - press.x * 0.35;
        const dotTransform = `translate3d(${pointer.x}px, ${pointer.y}px, 0) translate(-50%, -50%) scale(${dotScale.toFixed(3)})`;
        if (dotTransform !== lastDotTransform) {
          dot.style.transform = dotTransform;
          lastDotTransform = dotTransform;
        }
      }

      const label = labelRef.current;
      if (label && s.showLabel) {
        const text = target ? target.getAttribute("data-cursor-label") || "" : "";
        if (text && (text !== lastLabel || !label.textContent)) label.textContent = text;
        if (text) lastLabel = text;
        const shown = text ? Math.max(0, Math.min(1, lock.x)) : 0;
        label.style.transform = `translate3d(${left.toFixed(2)}px, ${(top - 8).toFixed(2)}px, 0) translateY(-100%) translateY(${((1 - shown) * 4).toFixed(2)}px)`;
        label.style.opacity = shown.toFixed(3);
      }

      const mix = s.cursorColorOnTarget ? Math.round(Math.max(0, Math.min(1, lock.x)) * 100) : 0;
      const color = mix
        ? `color-mix(in oklab, ${s.cursorColorOnTarget} ${mix}%, ${s.cursorColor})`
        : s.cursorColor;
      if (color !== lastColor) {
        root.style.setProperty("--target-cursor-color", color);
        lastColor = color;
      }

      const nextOpacity = Math.max(0, Math.min(1, presence.x)).toFixed(3);
      if (nextOpacity !== lastOpacity) {
        root.style.opacity = nextOpacity;
        lastOpacity = nextOpacity;
      }
      syncNativeCursor();

      const resting =
        !pointer.inside &&
        presence.x < 0.002 &&
        Math.abs(presence.v) < 0.002 &&
        Math.abs(lock.x) < 0.002 &&
        Math.abs(press.x) < 0.002;
      const spinning = pointer.inside && !locked && spinSpeed > 0.0001;
      const moving =
        Math.abs(centerX.v) +
          Math.abs(centerY.v) +
          Math.abs(halfW.v) +
          Math.abs(halfH.v) +
          Math.abs(turn.v) >
          0.01 ||
        Math.abs(goalX - centerX.x) + Math.abs(goalY - centerY.x) > 0.05 ||
        Math.abs(lock.v) + Math.abs(press.v) + Math.abs(presence.v) > 0.001;

      if (!resting && (spinning || moving || locked)) {
        raf = requestAnimationFrame(frame);
      } else {
        last = 0;
      }
    };

    const wake = () => {
      if (document.hidden || suspended || modalOpen) return;
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const syncHover = (node: Element | null) => {
      if (!pointer.inside || modalOpen || document.hidden) return;
      const { excludeSelector, targetSelector } = settingsRef.current;
      const scope = scopeOf();
      const selecting = pointer.pressed && window.getSelection()?.type === "Range";
      const excluded = node?.closest(DEFAULT_EXCLUDE_SELECTOR) ||
        (excludeSelector && excludeSelector !== DEFAULT_EXCLUDE_SELECTOR && node?.closest(excludeSelector));
      const nextSuspended = !node || Boolean(excluded || selecting || (scope && !scope.contains(node)));
      hovered = nextSuspended ? null : node;

      if (nextSuspended) {
        if (!suspended) {
          suspended = true;
          suspendImmediately();
        }
        return;
      }

      suspended = false;
      const found = node?.closest<HTMLElement>(targetSelector) ?? null;
      lockOn(found && (!scope || scope.contains(found)) ? found : null);
      syncNativeCursor();
      wake();
    };

    const refreshHover = () => {
      if (pointer.inside && !modalOpen && !document.hidden) {
        syncHover(document.elementFromPoint(pointer.x, pointer.y));
      }
    };

    const syncModalState = () => {
      const nextModalOpen = hasOpenModalDialog();
      if (nextModalOpen === modalOpen) return;
      modalOpen = nextModalOpen;
      if (modalOpen) {
        pointer.pressed = false;
        suspendImmediately();
      } else {
        refreshHover();
      }
    };

    wakeRef.current = refreshHover;

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType && event.pointerType !== "mouse") return;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.inside = true;
      syncHover(toElement(event.target));
    };

    const onPointerDown = (event: PointerEvent) => {
      if ((event.pointerType && event.pointerType !== "mouse") || event.button !== 0) return;
      pointer.pressed = true;
      wake();
    };

    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerType && event.pointerType !== "mouse") return;
      pointer.pressed = false;
      refreshHover();
    };

    const onLeave = () => {
      pointer.inside = false;
      pointer.pressed = false;
      suspended = false;
      hovered = null;
      suspendImmediately();
    };

    const onPointerCancel = (event: PointerEvent) => {
      if (!event.pointerType || event.pointerType === "mouse") onLeave();
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        onLeave();
      } else {
        syncModalState();
      }
    };

    const onSelectionChange = () => {
      if (pointer.pressed) refreshHover();
    };

    const observer = new MutationObserver((records) => {
      if (records.every((record) => root.contains(record.target))) return;
      syncModalState();
      refreshHover();
    });
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["open", "disabled", "aria-disabled", "contenteditable", "hidden", "data-cursor-exclude"],
    });

    syncStaticDimensions(settingsRef.current);
    syncModalState();

    window.addEventListener("pointermove", onPointerMove, { passive: true, capture: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("pointercancel", onPointerCancel, { passive: true });
    window.addEventListener("scroll", refreshHover, { passive: true, capture: true });
    window.addEventListener("resize", refreshHover);
    window.addEventListener("blur", onLeave);
    document.documentElement.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", onVisibilityChange);
    document.addEventListener("selectionchange", onSelectionChange);
    document.addEventListener("close", syncModalState, { capture: true });
    document.addEventListener("cancel", syncModalState, { capture: true });

    return () => {
      if (raf) cancelAnimationFrame(raf);
      wakeRef.current = null;
      observer.disconnect();
      window.removeEventListener("pointermove", onPointerMove, { capture: true });
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerCancel);
      window.removeEventListener("scroll", refreshHover, { capture: true });
      window.removeEventListener("resize", refreshHover);
      window.removeEventListener("blur", onLeave);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      document.removeEventListener("selectionchange", onSelectionChange);
      document.removeEventListener("close", syncModalState, { capture: true });
      document.removeEventListener("cancel", syncModalState, { capture: true });
      nativeCursorHiddenOn?.removeAttribute(ACTIVE_CURSOR_ATTRIBUTE);
    };
  }, [host]);

  useEffect(() => {
    settingsRef.current = settings;
    wakeRef.current?.();
  }, [settings]);

  if (!host) return null;

  return createPortal(
    <div
      ref={rootRef}
      className="target-cursor"
      style={{ mixBlendMode: blendMode, opacity: 0 }}
      aria-hidden="true"
    >
      {CORNER_ANGLES.map((angle, i) => (
        <span
          key={angle}
          ref={(element) => {
            cornerRefs.current[i] = element;
          }}
          className="target-cursor__corner"
        />
      ))}
      <span ref={dotRef} className="target-cursor__dot" />
      {showLabel && <span ref={labelRef} className="target-cursor__label" />}
    </div>,
    host
  );
};

export default TargetCursor;
