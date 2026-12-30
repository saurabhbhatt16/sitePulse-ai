"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useLayoutEffect, useState, type ReactNode } from "react";

type RevealProps = {
  children: ReactNode;
  className?: string;
  scroll?: boolean;
  delay?: number;
  y?: number;
  duration?: number;
};

const VISIBLE = { opacity: 1, y: 0 };
const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export function Reveal({
  children,
  className,
  scroll = false,
  delay = 0,
  y = scroll ? 32 : 24,
  duration = scroll ? 0.6 : 0.7,
}: RevealProps) {
  const reduced = useReducedMotion();
  const [mounted, setMounted] = useState(false);

  useIsomorphicLayoutEffect(() => {
    setMounted(true);
  }, []);

  if (reduced || !mounted) {
    return <div className={className}>{children}</div>;
  }

  const initial = { opacity: 0, y };
  const transition = { duration, delay, ease: "easeOut" as const };

  if (scroll) {
    return (
      <motion.div
        className={className}
        initial={initial}
        whileInView={VISIBLE}
        viewport={{ once: true, amount: 0.2 }}
        transition={transition}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      className={className}
      initial={initial}
      animate={VISIBLE}
      transition={transition}
    >
      {children}
    </motion.div>
  );
}
