import React, { useRef, useState } from 'react';
import { Hand } from 'lucide-react';
import type { InteractiveTarget } from './interaction';

export interface TouchInputState {
  moveX: number;
  moveY: number;
  lookDeltaX: number;
  lookDeltaY: number;
}

interface MobileControlsProps {
  inputRef: React.MutableRefObject<TouchInputState>;
  activeTarget: InteractiveTarget | null;
  onInteract: () => void;
}

export const MobileControls: React.FC<MobileControlsProps> = ({
  inputRef,
  activeTarget,
  onInteract,
}) => {
  const joyBaseRef = useRef<HTMLDivElement>(null);
  const joyPointerId = useRef<number | null>(null);
  const lookPointerId = useRef<number | null>(null);
  const lastLookPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const maxRadius = 42;

  const updateJoystick = (clientX: number, clientY: number) => {
    const base = joyBaseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);

    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }

    setKnobOffset({ x: dx, y: dy });
    inputRef.current.moveX = dx / maxRadius;
    inputRef.current.moveY = -dy / maxRadius; // Forward is +1
  };

  const resetJoystick = () => {
    joyPointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    inputRef.current.moveX = 0;
    inputRef.current.moveY = 0;
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-20 select-none touch-none">
      {/* Right-Side Touch Camera Drag Zone */}
      <div
        aria-label="Touch camera look pad"
        className="pointer-events-auto absolute top-20 right-0 bottom-0 left-[44%]"
        onPointerDown={(e) => {
          if (lookPointerId.current !== null) return;
          lookPointerId.current = e.pointerId;
          lastLookPos.current = { x: e.clientX, y: e.clientY };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (lookPointerId.current !== e.pointerId) return;
          const dx = e.clientX - lastLookPos.current.x;
          const dy = e.clientY - lastLookPos.current.y;
          lastLookPos.current = { x: e.clientX, y: e.clientY };
          inputRef.current.lookDeltaX += dx * 1.45;
          inputRef.current.lookDeltaY += dy * 1.45;
        }}
        onPointerUp={(e) => {
          if (lookPointerId.current === e.pointerId) {
            lookPointerId.current = null;
          }
        }}
        onPointerCancel={() => {
          lookPointerId.current = null;
        }}
      />

      {/* Bottom-Left Virtual Movement Joystick */}
      <div className="pointer-events-auto absolute bottom-6 left-6">
        <div
          ref={joyBaseRef}
          role="application"
          aria-label="Virtual movement joystick"
          onPointerDown={(e) => {
            e.stopPropagation();
            joyPointerId.current = e.pointerId;
            e.currentTarget.setPointerCapture(e.pointerId);
            updateJoystick(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (joyPointerId.current !== e.pointerId) return;
            updateJoystick(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            if (joyPointerId.current === e.pointerId) {
              resetJoystick();
            }
          }}
          onPointerCancel={resetJoystick}
          className="relative w-28 h-28 rounded-full bg-[#100E0A]/75 border border-[#D8B46A]/45 flex items-center justify-center backdrop-blur-sm"
        >
          <div className="w-16 h-16 rounded-full border border-[#D8B46A]/20 pointer-events-none" />
          <div
            className="absolute w-11 h-11 rounded-full bg-[#D8B46A]/90 border-2 border-[#E8DDC6] shadow-lg pointer-events-none"
            style={{
              transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
            }}
          />
        </div>
        <p className="text-[9px] uppercase tracking-[0.22em] text-[#E8DDC6]/60 text-center mt-2">
          Move
        </p>
      </div>

      {/* Bottom-Right Accessible Interaction Button */}
      <div className="pointer-events-auto absolute bottom-8 right-6 flex flex-col items-center gap-2">
        <button
          type="button"
          disabled={!activeTarget}
          onClick={(e) => {
            e.stopPropagation();
            onInteract();
          }}
          aria-label={activeTarget ? activeTarget.promptLabel : 'Interact (no object nearby)'}
          className={`w-16 h-16 rounded-full border flex flex-col items-center justify-center transition-all ${
            activeTarget
              ? 'bg-[#D8B46A] text-[#100E0A] border-[#E8DDC6] shadow-[0_0_24px_rgba(216,180,106,0.45)] scale-105 cursor-pointer'
              : 'bg-[#100E0A]/65 text-[#E8DDC6]/35 border-[#D8B46A]/25'
          }`}
        >
          <Hand className="w-5 h-5" />
        </button>
        <span className="text-[9px] uppercase tracking-[0.2em] text-[#E8DDC6]/75 max-w-[96px] text-center truncate">
          {activeTarget ? activeTarget.promptLabel : 'Look Around'}
        </span>
      </div>
    </div>
  );
};
