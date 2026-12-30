"use client";

import { motion, useReducedMotion } from "framer-motion";

const PATH = "M2 12h4l2.5-6 4 12 2.5-6H22";
const CLASS_NAME =
  "h-6 w-6 text-emerald-600 dark:text-emerald-400";

export function PulseMark() {
  const reduced = useReducedMotion();

  if (reduced) {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className={CLASS_NAME}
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
      className={CLASS_NAME}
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
