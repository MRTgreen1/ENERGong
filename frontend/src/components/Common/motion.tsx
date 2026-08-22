import {
  motion,
  useInView,
  useMotionValue,
  useSpring,
  useTransform,
} from "motion/react"
import { type ReactNode, useRef, useState } from "react"

import { cn } from "@/lib/utils"

/** Scroll-driven reveal: fades, lifts and slightly scales content into view. */
export function Reveal({
  children,
  delay = 0,
  y = 20,
  className,
}: {
  children: ReactNode
  delay?: number
  y?: number
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: "-60px" })
  return (
    <motion.div
      ref={ref}
      className={className}
      initial={{ opacity: 0, y, filter: "blur(4px)" }}
      animate={
        inView
          ? { opacity: 1, y: 0, filter: "blur(0px)" }
          : { opacity: 0, y, filter: "blur(4px)" }
      }
      transition={{ duration: 0.6, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  )
}

/** Card that tilts toward the cursor and lights up under it. */
export function TiltCard({
  children,
  className,
  intensity = 4,
}: {
  children: ReactNode
  className?: string
  intensity?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const mx = useMotionValue(0.5)
  const my = useMotionValue(0.5)
  const rx = useSpring(useTransform(my, [0, 1], [intensity, -intensity]), {
    stiffness: 180,
    damping: 18,
  })
  const ry = useSpring(useTransform(mx, [0, 1], [-intensity, intensity]), {
    stiffness: 180,
    damping: 18,
  })
  const [glow, setGlow] = useState({ x: 50, y: 50, on: false })

  return (
    <motion.div
      ref={ref}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 900 }}
      onPointerMove={(e) => {
        const r = ref.current?.getBoundingClientRect()
        if (!r) return
        const px = (e.clientX - r.left) / r.width
        const py = (e.clientY - r.top) / r.height
        mx.set(px)
        my.set(py)
        setGlow({ x: px * 100, y: py * 100, on: true })
      }}
      onPointerLeave={() => {
        mx.set(0.5)
        my.set(0.5)
        setGlow((g) => ({ ...g, on: false }))
      }}
      whileHover={{ y: -3 }}
      transition={{ type: "spring", stiffness: 220, damping: 22 }}
      className={cn("surface-card relative overflow-hidden", className)}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: glow.on ? 1 : 0,
          background: `radial-gradient(340px circle at ${glow.x}% ${glow.y}%, var(--spotlight), transparent 65%)`,
        }}
      />
      <div className="relative">{children}</div>
    </motion.div>
  )
}

/** Button/link that leans toward the pointer. */
export function Magnetic({
  children,
  className,
  strength = 8,
}: {
  children: ReactNode
  className?: string
  strength?: number
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const x = useSpring(useMotionValue(0), { stiffness: 260, damping: 18 })
  const y = useSpring(useMotionValue(0), { stiffness: 260, damping: 18 })
  return (
    <motion.span
      ref={ref}
      style={{ x, y, display: "inline-flex" }}
      className={className}
      onPointerMove={(e) => {
        const r = ref.current?.getBoundingClientRect()
        if (!r) return
        x.set(((e.clientX - (r.left + r.width / 2)) / r.width) * strength * 2)
        y.set(((e.clientY - (r.top + r.height / 2)) / r.height) * strength * 2)
      }}
      onPointerLeave={() => {
        x.set(0)
        y.set(0)
      }}
    >
      {children}
    </motion.span>
  )
}
