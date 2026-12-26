'use client'

import { motion, type Variants } from 'framer-motion'
import type { ReactNode } from 'react'

const EASE = [0.16, 1, 0.3, 1] as const

/** Word-by-word cinematic reveal for headlines */
export function WordReveal({
  text,
  className = '',
  wordClassName = '',
  delay = 0,
  stagger = 0.07,
  as = 'h2',
}: {
  text: string
  className?: string
  /** Gradient text goes here: clipping it on the parent breaks mid-animation. */
  wordClassName?: string
  delay?: number
  stagger?: number
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span'
}) {
  const words = text.split(' ')
  const container: Variants = {
    hidden: {},
    show: {
      transition: { staggerChildren: stagger, delayChildren: delay },
    },
  }
  const child: Variants = {
    hidden: { y: '110%', opacity: 0, rotateX: -40 },
    show: {
      y: '0%',
      opacity: 1,
      rotateX: 0,
      transition: { duration: 1.1, ease: EASE },
    },
  }
  const Tag = motion[as]
  return (
    <Tag
      className={className}
      variants={container}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.5 }}
      style={{ perspective: 800 }}
    >
      {words.map((w, i) => (
        <span
          key={i}
          className="inline-block overflow-hidden align-bottom"
          style={{ paddingBottom: '0.08em', marginBottom: '-0.08em' }}
        >
          <motion.span
            variants={child}
            className={`inline-block ${wordClassName}`}
          >
            {w}
            {i < words.length - 1 ? '\u00A0' : ''}
          </motion.span>
        </span>
      ))}
    </Tag>
  )
}

/** Simple fade + rise used for body copy, eyebrows, chips */
export function Rise({
  children,
  className = '',
  delay = 0,
  y = 28,
  amount = 0.4,
  once = true,
}: {
  children: ReactNode
  className?: string
  delay?: number
  y?: number
  amount?: number
  once?: boolean
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y, filter: 'blur(6px)' }}
      whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={{ once, amount }}
      transition={{ duration: 1, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  )
}

/** Animated hairline that draws across */
export function GoldRule({
  className = '',
  delay = 0,
}: {
  className?: string
  delay?: number
}) {
  return (
    <motion.span
      className={`gold-line block h-px ${className}`}
      initial={{ scaleX: 0, opacity: 0 }}
      whileInView={{ scaleX: 1, opacity: 1 }}
      viewport={{ once: true, amount: 0.6 }}
      transition={{ duration: 1.2, ease: EASE, delay }}
      style={{ transformOrigin: 'left' }}
    />
  )
}

export function Eyebrow({
  index,
  label,
  className = '',
}: {
  index: string
  label: string
  className?: string
}) {
  return (
    <Rise className={`flex items-center gap-4 ${className}`}>
      <span className="font-mono text-xs tracking-luxe text-gold/80">
        {index}
      </span>
      <span className="h-px w-10 bg-gold/40" />
      <span className="font-mono text-xs tracking-wide-luxe uppercase text-muted-foreground">
        {label}
      </span>
    </Rise>
  )
}
