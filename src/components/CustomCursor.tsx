import { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

type CursorVariant = "default" | "interactive" | "text";

export default function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [variant, setVariant] = useState<CursorVariant>("default");
  const [pressed, setPressed] = useState(false);

  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);

  const ringX = useSpring(mouseX, { stiffness: 320, damping: 28, mass: 0.4 });
  const ringY = useSpring(mouseY, { stiffness: 320, damping: 28, mass: 0.4 });

  useEffect(() => {
    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (isTouch || reduced) return;

    setEnabled(true);
    document.documentElement.classList.add("custom-cursor-active");

    const getVariant = (target: EventTarget | null): CursorVariant => {
      if (!(target instanceof Element)) return "default";
      if (target.closest("input, textarea, [contenteditable='true']")) {
        return "text";
      }
      if (
        target.closest(
          "button, a, [role='button'], [data-cursor='pointer'], .cursor-pointer"
        )
      ) {
        return "interactive";
      }
      return "default";
    };

    const onMouseMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
      setVisible(true);
      setVariant(getVariant(e.target));
    };

    const onMouseDown = () => setPressed(true);
    const onMouseUp = () => setPressed(false);
    const onMouseLeave = () => setVisible(false);
    const onMouseEnter = () => setVisible(true);

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mouseup", onMouseUp);
    document.addEventListener("mouseleave", onMouseLeave);
    document.addEventListener("mouseenter", onMouseEnter);

    return () => {
      document.documentElement.classList.remove("custom-cursor-active");
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
      document.removeEventListener("mouseleave", onMouseLeave);
      document.removeEventListener("mouseenter", onMouseEnter);
    };
  }, [mouseX, mouseY]);

  if (!enabled || !visible) return null;

  const isInteractive = variant === "interactive";
  const isText = variant === "text";

  return (
    <>
      {/* Outer trailing ring */}
      <motion.div
        aria-hidden
        className="fixed top-0 left-0 pointer-events-none z-[100000] -translate-x-1/2 -translate-y-1/2 rounded-full mix-blend-difference"
        style={{ x: ringX, y: ringY }}
        animate={{
          width: isText ? 4 : isInteractive ? 52 : 34,
          height: isText ? 26 : isInteractive ? 52 : 34,
          borderRadius: isText ? "999px" : "9999px",
          scale: pressed ? 0.82 : 1,
          backgroundColor: isInteractive
            ? "rgba(255, 255, 255, 0.95)"
            : isText
              ? "rgba(255, 255, 255, 0.9)"
              : "rgba(255, 255, 255, 0)",
          borderWidth: isText ? 0 : 1.5,
          borderColor: isInteractive
            ? "rgba(255, 255, 255, 1)"
            : "rgba(255, 255, 255, 0.55)",
        }}
        transition={{
          type: "spring",
          stiffness: 420,
          damping: 30,
          mass: 0.35,
        }}
      />

      {/* Inner precision dot */}
      <motion.div
        aria-hidden
        className="fixed top-0 left-0 pointer-events-none z-[100001] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white"
        style={{ x: mouseX, y: mouseY }}
        animate={{
          width: isInteractive ? 6 : isText ? 0 : 6,
          height: isInteractive ? 6 : isText ? 0 : 6,
          opacity: isText ? 0 : isInteractive ? 0.25 : 1,
          scale: pressed ? 1.4 : 1,
        }}
        transition={{ duration: 0.15 }}
      />
    </>
  );
}
