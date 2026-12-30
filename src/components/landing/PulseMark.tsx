"use client";

import { motion, useReducedMotion } from "framer-motion";

const PATH = "M2 12h4l2.5-6 4 12 2.5-6H22";

export function PulseMark() {
  const reduced = useReducedMotion();
  const className = "h-6 w-6 text-[#1f6a4a] dark:text-[#7bc89f]";

  if (reduced) {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className={className}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={PATH} />
      </svg>
    );
  }

  return (
    <motion.svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      animate={{ scale: [1, 1.08, 1] }}
      transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
    >
      <path d={PATH} />
    </motion.svg>
  );
}
