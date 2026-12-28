import {
  useRef,
  type MouseEvent as ReactMouseEvent,
  type MutableRefObject,
  type PointerEvent as ReactPointerEvent,
} from "react";

/* ------------------------------------------------------------------ */
/* Tunable pointer interaction constants                               */
/* ------------------------------------------------------------------ */

export const DRAG_YAW_SENSITIVITY = 0.0075; // radians per dragged pixel
export const DRAG_TILT_SENSITIVITY = 0.0032; // radians per dragged pixel
export const TILT_LIMIT_RAD = Math.PI / 12; // ±15°
export const MAX_YAW_VELOCITY = 9; // rad/s, inertia cap
export const POINTER_SPIN_VELOCITY_BLEND = 0.35;
export const POINTER_SPIN_STOP_TIMEOUT_MS = 90;

export type PointerSpinState = {
  /** User rotation from drag + inertia (radians, unbounded). */
  yaw: number;
  /** Angular velocity from the latest drag gesture (rad/s). */
  velocity: number;
  /** Drag tilt on X, always clamped to ±TILT_LIMIT_RAD. */
  tilt: number;
  /** Normalised pointer position (-1..1) for hover parallax. */
  pointerX: number;
  pointerY: number;
  dragging: boolean;
  pointerInside: boolean;
};

export type PointerSpinHandlers = {
  onPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerMove: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerUp: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerCancel: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerEnter: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerLeave: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onLostPointerCapture: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onContextMenu: (event: ReactMouseEvent<HTMLDivElement>) => void;
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/**
 * Pointer-driven 360° yaw spin with inertia, X tilt and hover parallax.
 *
 * Events are attached to the canvas wrapper, never to window/document. No
 * wheel handlers are installed, and `touch-action: pan-y` on the wrapper lets
 * vertical touch scrolling pass through to the page.
 */
export function usePointerSpin(enabled = true): {
  stateRef: MutableRefObject<PointerSpinState>;
  handlers: PointerSpinHandlers;
} {
  const stateRef = useRef<PointerSpinState>({
    yaw: 0,
    velocity: 0,
    tilt: 0,
    pointerX: 0,
    pointerY: 0,
    dragging: false,
    pointerInside: false,
  });
  const activePointerRef = useRef<number | null>(null);
  const lastPositionRef = useRef({ x: 0, y: 0 });
  const lastTimeRef = useRef(0);
  const lastMoveTimeRef = useRef(0);

  const setCursor = (target: EventTarget & HTMLDivElement, cursor: string) => {
    target.style.cursor = cursor;
  };

  const updatePointer = (
    event: ReactPointerEvent<HTMLDivElement>,
    state: PointerSpinState
  ) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    state.pointerX = clamp(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -1,
      1
    );
    state.pointerY = clamp(
      ((event.clientY - rect.top) / rect.height) * 2 - 1,
      -1,
      1
    );
  };

  const finishDrag = (
    event: ReactPointerEvent<HTMLDivElement>,
    cancelled: boolean
  ) => {
    const state = stateRef.current;
    if (activePointerRef.current !== event.pointerId) return;
    activePointerRef.current = null;
    state.dragging = false;
    setCursor(event.currentTarget, "grab");

    const now = performance.now();
    if (cancelled || now - lastMoveTimeRef.current > POINTER_SPIN_STOP_TIMEOUT_MS) {
      state.velocity = 0;
    }

    if (event.pointerType === "touch") {
      state.pointerInside = false;
      state.pointerX = 0;
      state.pointerY = 0;
    }

    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Pointer capture can already be gone after pointercancel.
    }
  };

  const handlers: PointerSpinHandlers = {
    onPointerDown: (event) => {
      if (!enabled) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;

      const state = stateRef.current;
      activePointerRef.current = event.pointerId;
      state.dragging = true;
      state.pointerInside = true;
      state.velocity = 0;
      updatePointer(event, state);
      setCursor(event.currentTarget, "grabbing");
      lastPositionRef.current = { x: event.clientX, y: event.clientY };
      lastTimeRef.current = performance.now();
      lastMoveTimeRef.current = lastTimeRef.current;

      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Capture is an enhancement; dragging still works without it.
      }
    },

    onPointerMove: (event) => {
      if (!enabled) return;
      const state = stateRef.current;
      state.pointerInside = true;
      updatePointer(event, state);

      if (!state.dragging || activePointerRef.current !== event.pointerId) {
        return;
      }

      const now = performance.now();
      const dt = Math.max(1, now - lastTimeRef.current) / 1000;
      const dx = event.clientX - lastPositionRef.current.x;
      const dy = event.clientY - lastPositionRef.current.y;

      if (dx !== 0 || dy !== 0) {
        const yawDelta = dx * DRAG_YAW_SENSITIVITY;
        state.yaw += yawDelta;
        const instantaneousVelocity = (dx / dt) * DRAG_YAW_SENSITIVITY;
        state.velocity = clamp(
          state.velocity * (1 - POINTER_SPIN_VELOCITY_BLEND) +
            instantaneousVelocity * POINTER_SPIN_VELOCITY_BLEND,
          -MAX_YAW_VELOCITY,
          MAX_YAW_VELOCITY
        );
        state.tilt = clamp(
          state.tilt - dy * DRAG_TILT_SENSITIVITY,
          -TILT_LIMIT_RAD,
          TILT_LIMIT_RAD
        );
        lastMoveTimeRef.current = now;
      }

      lastPositionRef.current = { x: event.clientX, y: event.clientY };
      lastTimeRef.current = now;
    },

    onPointerUp: (event) => finishDrag(event, false),
    onPointerCancel: (event) => finishDrag(event, true),

    onPointerEnter: (event) => {
      if (!enabled) return;
      const state = stateRef.current;
      state.pointerInside = true;
      if (!state.dragging) updatePointer(event, state);
    },

    onPointerLeave: (event) => {
      const state = stateRef.current;
      if (state.dragging) return;
      state.pointerInside = false;
      state.pointerX = 0;
      state.pointerY = 0;
      setCursor(event.currentTarget, "grab");
    },

    onLostPointerCapture: (event) => {
      const state = stateRef.current;
      if (!state.dragging) return;
      if (activePointerRef.current !== event.pointerId) return;
      activePointerRef.current = null;
      state.dragging = false;
      setCursor(event.currentTarget, "grab");
    },

    onContextMenu: (event) => {
      if (enabled) event.preventDefault();
    },
  };

  return { stateRef, handlers };
}
