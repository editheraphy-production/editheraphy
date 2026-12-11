"use client";

import {
  useState,
  useRef,
  useCallback,
  type FC,
  type KeyboardEvent,
} from "react";
import { ArrowLeftRight } from "lucide-react";

interface BeforeAfterSliderProps {
  beforeSrc: string;
  afterSrc: string;
  beforeAlt?: string;
  afterAlt?: string;
  className?: string;
}

export const BeforeAfterSlider: FC<BeforeAfterSliderProps> = ({
  beforeSrc,
  afterSrc,
  beforeAlt = "Before editing",
  afterAlt = "After editing",
  className = "",
}) => {
  const [position, setPosition] = useState(50);
  const containerRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const move = useCallback((clientX: number) => {
    if (!containerRef.current) return;
    const { left, width } = containerRef.current.getBoundingClientRect();
    const pct = Math.min(100, Math.max(0, ((clientX - left) / width) * 100));
    setPosition(pct);
  }, []);

  const onPointerDown = () => {
    dragging.current = true;
  };

  const onPointerUp = () => {
    dragging.current = false;
  };

  const onPointerMove = (clientX: number) => {
    if (dragging.current) move(clientX);
  };

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      setPosition((p) => Math.max(0, p - 5));
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      setPosition((p) => Math.min(100, p + 5));
    }
  }

  return (
    <div
      ref={containerRef}
      className={`relative select-none overflow-hidden rounded-xl ${className}`}
      style={{ touchAction: "none" }}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerUp}
      onPointerMove={(e) => onPointerMove(e.clientX)}
    >
      <img
        src={afterSrc}
        alt={afterAlt}
        className="block h-full w-full object-cover"
      />

      <div
        className="absolute inset-0"
        style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        aria-hidden="true"
      >
        <img
          src={beforeSrc}
          alt={beforeAlt}
          className="block h-full w-full object-cover"
        />
      </div>

      <div
        className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-lg"
        style={{ left: `${position}%` }}
        aria-hidden="true"
      />

      <button
        type="button"
        aria-label="Drag to compare before and after"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(position)}
        onKeyDown={onKeyDown}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          onPointerDown();
          move(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            move(e.clientX);
          }
        }}
        className="absolute top-1/2 z-10 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize items-center justify-center rounded-full bg-white shadow-md transition-shadow hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ep-blue"
        style={{ left: `${position}%` }}
      >
        <ArrowLeftRight className="h-4 w-4 text-ep-navy" aria-hidden="true" />
      </button>

      <span className="pointer-events-none absolute left-3 top-3 rounded bg-black/50 px-2 py-1 text-xs text-white">
        Before
      </span>
      <span className="pointer-events-none absolute right-3 top-3 rounded bg-ep-teal px-2 py-1 text-xs font-semibold text-white">
        After
      </span>
    </div>
  );
};
