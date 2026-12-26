'use client'

import { useEffect, useRef, useState } from 'react'
import {
  motion,
  useInView,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion'
import type { ReactNode } from 'react'

const SCRIMS = {
  none: '',
  start:
    'bg-background/65 md:bg-transparent md:bg-linear-to-r from-background/90 via-background/60 to-transparent md:rtl:bg-linear-to-l',
  center:
    'bg-background/50 md:bg-transparent md:bg-[radial-gradient(ellipse_58%_62%_at_50%_50%,rgba(5,5,5,0.66),rgba(5,5,5,0.42)_55%,transparent)]',
}

export function Section({
  id,
  children,
  className = '',
  align = 'center',
  scrim = 'none',
}: {
  id: string
  children: ReactNode
  className?: string
  align?: 'center' | 'start' | 'end'
  /** Darkens the 3D world behind the copy: from the text side, or centred. */
  scrim?: keyof typeof SCRIMS
}) {
  const justify =
    align === 'center'
      ? 'justify-center'
      : align === 'end'
        ? 'justify-end'
        : 'justify-start'
  return (
    <section
      id={id}
      className={`relative flex min-h-screen w-full flex-col ${justify} px-6 py-28 md:px-12 lg:px-20 ${className}`}
    >
      {scrim !== 'none' && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 z-0 ${SCRIMS[scrim]}`}
        />
      )}
      <div className="relative z-10 mx-auto w-full max-w-7xl">{children}</div>
    </section>
  )
}

/** Counts up to `value` when scrolled into view */
export function Counter({
  value,
  suffix = '',
  decimals = 0,
}: {
  value: number
  suffix?: string
  decimals?: number
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.6 })
  const mv = useMotionValue(0)
  const spring = useSpring(mv, { duration: 1800, bounce: 0 })
  const text = useTransform(spring, (v) =>
    decimals > 0 ? v.toFixed(decimals) : Math.round(v).toLocaleString(),
  )
  const [display, setDisplay] = useState('0')

  useEffect(() => {
    if (inView) mv.set(value)
  }, [inView, value, mv])

  useEffect(() => text.on('change', (v) => setDisplay(v)), [text])

  return (
    <span ref={ref}>
      {display}
      {suffix}
    </span>
  )
}

/** Tag chip that floats subtly */
export function Chip({
  children,
  className = '',
  float = 0,
}: {
  children: ReactNode
  className?: string
  float?: number
}) {
  return (
    <motion.span
      className={`inline-flex items-center rounded-full border border-gold/25 bg-ink/60 px-4 py-2 font-mono text-xs tracking-wide-luxe uppercase text-foreground/80 backdrop-blur-sm ${className}`}
      animate={{ y: [0, -8, 0] }}
      transition={{
        duration: 5 + float,
        repeat: Number.POSITIVE_INFINITY,
        ease: 'easeInOut',
        delay: float * 0.4,
      }}
    >
      {children}
    </motion.span>
  )
}
