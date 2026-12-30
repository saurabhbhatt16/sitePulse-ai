"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";

type MotionLinkProps = {
  href: string;
  className: string;
  children: ReactNode;
};

const MotionNextLink = motion.create(Link);

export function MotionLink({ href, className, children }: MotionLinkProps) {
  const reduced = useReducedMotion();

  if (reduced) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    );
  }

  return (
    <MotionNextLink
      href={href}
      className={className}
      whileHover={{ y: -2 }}
      whileFocus={{ scale: 1.01 }}
      whileTap={{ scale: 1.02 }}
      transition={{ duration: 0.18, ease: "easeOut" }}
    >
      {children}
    </MotionNextLink>
  );
}
