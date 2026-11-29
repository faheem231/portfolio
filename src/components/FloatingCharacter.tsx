import { useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "framer-motion";

function getSafeBounds() {
  if (typeof window === "undefined") {
    return { w: 1024, h: 768, minX: 16, maxX: 940, minY: 80, maxY: 680 };
  }
  const w = window.innerWidth;
  const h = window.innerHeight;
  const isSmall = w < 640;
  const charW = isSmall ? 44 : 62;
  const charH = isSmall ? 52 : 72;
  const padX = isSmall ? 12 : 20;
  const topNav = isSmall ? 72 : 84;
  const bottomPad = isSmall ? 16 : 24;

  return {
    w,
    h,
    minX: padX,
    maxX: Math.max(padX, w - charW - padX),
    minY: topNav,
    maxY: Math.max(topNav, h - charH - bottomPad),
  };
}

export default function FloatingCharacter() {
  const [eyeOffset, setEyeOffset] = useState({ x: 0, y: 0 });
  const [facingLeft, setFacingLeft] = useState(false);
  const { scrollY, scrollYProgress } = useScroll();

  const lastPointerTime = useRef(0);
  const initialBounds = getSafeBounds();
  const lastX = useRef(initialBounds.maxX * 0.9);

  const targetX = useMotionValue(initialBounds.maxX * 0.9);
  const targetY = useMotionValue(initialBounds.minY + initialBounds.h * 0.14);

  const x = useSpring(targetX, { stiffness: 45, damping: 16, mass: 1.1 });
  const y = useSpring(targetY, { stiffness: 45, damping: 16, mass: 1.1 });

  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, {
    stiffness: 160,
    damping: 28,
  });
  const scrollTilt = useTransform(
    smoothVelocity,
    [-1800, 0, 1800],
    [-15, 0, 15]
  );

  // Clamp position if viewport resizes or device rotates
  useEffect(() => {
    const onResize = () => {
      const b = getSafeBounds();
      const cx = Math.max(b.minX, Math.min(b.maxX, targetX.get()));
      const cy = Math.max(b.minY, Math.min(b.maxY, targetY.get()));
      targetX.set(cx);
      targetY.set(cy);
    };
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, [targetX, targetY]);

  // Roam across the viewport as user scrolls (on mobile & desktop)
  useEffect(() => {
    const unsubscribe = scrollYProgress.on("change", (p) => {
      const now = Date.now();
      if (now - lastPointerTime.current < 1600) return;

      const b = getSafeBounds();
      const spanX = b.maxX - b.minX;
      const spanY = b.maxY - b.minY;

      const nextX =
        b.minX + spanX * (0.5 + Math.sin(p * Math.PI * 3.2 + 0.8) * 0.42);
      const nextY =
        b.minY + spanY * (0.48 + Math.cos(p * Math.PI * 2.4) * 0.35);

      const clampedX = Math.max(b.minX, Math.min(b.maxX, nextX));
      const clampedY = Math.max(b.minY, Math.min(b.maxY, nextY));

      if (Math.abs(clampedX - lastX.current) > 2) {
        setFacingLeft(clampedX < lastX.current);
        lastX.current = clampedX;
      }

      targetX.set(clampedX);
      targetY.set(clampedY);
    });

    return () => unsubscribe();
  }, [scrollYProgress, targetX, targetY]);

  // Follow mouse on desktop + touch on mobile/tablet
  useEffect(() => {
    const moveToPointer = (clientX: number, clientY: number, isTouch: boolean) => {
      lastPointerTime.current = Date.now();
      const b = getSafeBounds();

      const offsetX = clientX > b.w * 0.72 ? (isTouch ? -60 : -84) : isTouch ? 28 : 42;
      const offsetY = clientY < b.minY + 50 ? 32 : isTouch ? -56 : -48;

      const clampedX = Math.max(b.minX, Math.min(b.maxX, clientX + offsetX));
      const clampedY = Math.max(b.minY, Math.min(b.maxY, clientY + offsetY));

      if (Math.abs(clampedX - lastX.current) > 4) {
        setFacingLeft(clampedX < lastX.current);
        lastX.current = clampedX;
      }

      targetX.set(clampedX);
      targetY.set(clampedY);

      const nx = Math.max(-4, Math.min(4, (clientX - clampedX - 24) * 0.04));
      const ny = Math.max(-3, Math.min(3, (clientY - clampedY - 30) * 0.04));
      setEyeOffset({ x: nx, y: ny });
    };

    const onMouseMove = (e: MouseEvent) => moveToPointer(e.clientX, e.clientY, false);
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) {
        moveToPointer(e.touches[0].clientX, e.touches[0].clientY, true);
      }
    };

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("touchmove", onTouchMove);
    };
  }, [targetX, targetY]);

  return (
    <motion.div
      aria-hidden
      className="fixed top-0 left-0 z-30 pointer-events-none select-none flex flex-col items-center"
      style={{
        x,
        y,
        rotate: scrollTilt,
      }}
    >
      <motion.div
        animate={{
          y: [-5, 5, -5],
          scaleX: facingLeft ? -1 : 1,
        }}
        transition={{
          y: { duration: 3.4, repeat: Infinity, ease: "easeInOut" },
          scaleX: { duration: 0.25 },
        }}
        className="relative flex flex-col items-center"
      >
        {/* Ambient glow behind character */}
        <div className="absolute inset-0 rounded-full bg-sky-400/15 blur-xl scale-125" />

        {/* Responsive Futuristic AI Bot SVG */}
        <svg
          viewBox="0 0 64 76"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="relative w-10 h-12 sm:w-12 sm:h-14 md:w-[58px] md:h-[68px] drop-shadow-[0_12px_24px_rgba(0,0,0,0.85)]"
        >
          {/* Antenna */}
          <line
            x1="32"
            y1="6"
            x2="32"
            y2="16"
            stroke="rgba(255,255,255,0.5)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="32" cy="5" r="3" fill="#38BDF8" />

          {/* Head */}
          <rect
            x="10"
            y="16"
            width="44"
            height="34"
            rx="15"
            fill="#0F1117"
            stroke="rgba(255,255,255,0.28)"
            strokeWidth="1.5"
          />

          {/* Side ear pods */}
          <rect
            x="5"
            y="27"
            width="4"
            height="12"
            rx="2"
            fill="rgba(255,255,255,0.22)"
          />
          <rect
            x="55"
            y="27"
            width="4"
            height="12"
            rx="2"
            fill="rgba(255,255,255,0.22)"
          />

          {/* Visor screen */}
          <rect
            x="16"
            y="22"
            width="32"
            height="20"
            rx="9"
            fill="#05070B"
            stroke="rgba(56,189,248,0.35)"
            strokeWidth="1"
          />

          {/* Tracking Eyes */}
          <g
            style={{
              transform: `translate(${facingLeft ? -eyeOffset.x : eyeOffset.x}px, ${eyeOffset.y}px)`,
              transition: "transform 0.1s ease-out",
            }}
          >
            <rect x="22" y="29" width="5" height="7" rx="2.5" fill="#E0F2FE" />
            <rect x="37" y="29" width="5" height="7" rx="2.5" fill="#E0F2FE" />
          </g>

          {/* Floating body / thruster */}
          <path
            d="M21 53C21 51.3431 22.3431 50 24 50H40C41.6569 50 43 51.3431 43 53V58C43 61.3137 38.0751 64 32 64C25.9249 64 21 61.3137 21 58V53Z"
            fill="#0F1117"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1.3"
          />

          {/* Core light */}
          <circle cx="32" cy="56" r="2.5" fill="#38BDF8" opacity="0.85" />

          {/* Thruster glow */}
          <ellipse
            cx="32"
            cy="69"
            rx="7"
            ry="2.5"
            fill="rgba(56,189,248,0.35)"
          />
        </svg>
      </motion.div>
    </motion.div>
  );
}
