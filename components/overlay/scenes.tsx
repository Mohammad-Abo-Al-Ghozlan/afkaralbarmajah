'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { Section, Counter, Chip } from './section'
import { WordReveal, Rise, GoldRule, Eyebrow } from './reveal'
import { useI18n } from '@/lib/i18n'

const EASE = [0.16, 1, 0.3, 1] as const

const STACK = [
  'Laravel',
  'React',
  'Next.js',
  'MySQL',
  'SQL Server',
  'IIS',
  'Active Directory',
  'NAS',
]

/* ---------------------------------------------------------------- 0 */
export function SceneAwakening() {
  const { t } = useI18n()
  const { awakening: a } = t
  return (
    <Section id="awakening" align="center" className="text-center" scrim="center">
      <div className="flex flex-col items-center">
        <Rise delay={0.1}>
          <span className="font-mono text-xs tracking-luxe uppercase text-gold/80">
            {a.eyebrow}
          </span>
        </Rise>

        <h1 className="mt-8 max-w-5xl text-balance text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl md:text-7xl lg:text-[5.5rem]">
          <WordReveal
            as="span"
            text={a.line1}
            className="block"
            delay={0.25}
          />
          <WordReveal
            as="span"
            text={a.line2}
            className="block" wordClassName="gold-text"
            delay={0.7}
          />
        </h1>

        <Rise delay={1.2} className="mt-10 max-w-xl">
          <p className="text-pretty text-base leading-relaxed text-foreground/75 md:text-lg">
            {a.body}
          </p>
        </Rise>

        <motion.div
          className="mt-20 flex flex-col items-center gap-3"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.8, duration: 1.2 }}
        >
          <span className="font-mono text-[10px] tracking-luxe uppercase text-muted-foreground">
            {a.scroll}
          </span>
          <motion.span
            className="h-12 w-px bg-gradient-to-b from-gold to-transparent"
            animate={{ scaleY: [0.3, 1, 0.3], opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 2.2, repeat: Number.POSITIVE_INFINITY }}
            style={{ transformOrigin: 'top' }}
          />
        </motion.div>
      </div>
    </Section>
  )
}

/* ---------------------------------------------------------------- 1 */
export function SceneChaos() {
  const { t } = useI18n()
  const { chaos: c } = t
  return (
    <Section id="problem" align="start" scrim="start">
      <div className="max-w-3xl">
        <Eyebrow index="01" label={c.eyebrow} />
        <h2 className="mt-8 text-balance text-3xl font-semibold leading-[1.08] tracking-tight sm:text-5xl md:text-6xl">
          <WordReveal as="span" text={c.line1} className="block" />
          <WordReveal as="span" text={c.line2} className="block" />
          <WordReveal
            as="span"
            text={c.line3}
            className="mt-2 block"
            wordClassName="gold-text"
          />
        </h2>
        <Rise delay={0.2} className="mt-10 max-w-xl">
          <p className="text-pretty text-base leading-relaxed text-foreground/75 md:text-lg">
            {c.body}
          </p>
        </Rise>

        <div className="mt-12 flex flex-wrap gap-3">
          {c.chips.map((chip, i) => (
            <Rise key={chip} delay={0.3 + i * 0.08}>
              <Chip float={i}>{chip}</Chip>
            </Rise>
          ))}
        </div>
      </div>
    </Section>
  )
}

/* ---------------------------------------------------------------- 2 */
export function SceneModernization() {
  const { t } = useI18n()
  const { modernization: m } = t
  return (
    <Section id="shift" align="center" className="text-center" scrim="center">
      <Eyebrow index="02" label={m.eyebrow} className="justify-center" />
      <h2 className="mt-8 text-balance text-5xl font-semibold leading-none tracking-tight sm:text-7xl md:text-8xl">
        <WordReveal as="span" text={m.line1} className="block" />
        <WordReveal as="span" text={m.line2} className="block" delay={0.15} />
        <WordReveal as="span" text={m.line3} className="block" wordClassName="gold-text" delay={0.3} />
      </h2>

      <Rise delay={0.3} className="mx-auto mt-10 max-w-xl">
        <p className="text-pretty leading-relaxed text-foreground/75 md:text-lg">
          {m.body}
        </p>
      </Rise>

      <div className="mx-auto mt-14 flex max-w-3xl flex-wrap justify-center gap-3">
        {m.systems.map((s, i) => (
          <Rise key={s} delay={0.2 + i * 0.06}>
            <span className="rounded-full border border-gold/20 px-5 py-2 font-mono text-xs tracking-wide-luxe uppercase text-foreground/80">
              {s}
            </span>
          </Rise>
        ))}
      </div>
    </Section>
  )
}

/* ---------------------------------------------------------------- 3 */
export function SceneEngine() {
  const { t } = useI18n()
  const { engine: e } = t
  const [active, setActive] = useState(0)
  return (
    <Section id="engine" align="center" scrim="start">
      <Eyebrow index="03" label={e.eyebrow} />
      <h2 className="mt-8 max-w-4xl text-balance text-3xl font-semibold leading-[1.1] tracking-tight sm:text-5xl md:text-6xl">
        {e.heading}
      </h2>

      <div className="mt-14 border-t border-gold/15">
        {e.services.map((s, i) => (
          <motion.button
            key={s.n}
            type="button"
            onMouseEnter={() => setActive(i)}
            onFocus={() => setActive(i)}
            onClick={() => setActive(i)}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.8, ease: EASE, delay: i * 0.08 }}
            className="group relative block w-full border-b border-gold/15 py-7 text-start"
          >
            <span
              className={`absolute inset-0 origin-left bg-gradient-to-r from-gold/12 to-transparent transition-transform duration-500 rtl:origin-right rtl:bg-gradient-to-l ${
                active === i ? 'scale-x-100' : 'scale-x-0'
              }`}
            />
            <div className="relative flex items-baseline gap-5">
              <span className="font-mono text-xs text-gold/70">{s.n}</span>
              <h3
                className={`flex-1 text-2xl font-medium tracking-tight transition-colors duration-300 sm:text-4xl md:text-5xl ${
                  active === i ? 'text-foreground' : 'text-muted-foreground'
                }`}
              >
                {s.title}
              </h3>
              <ArrowUpRight
                className={`size-6 shrink-0 text-gold transition-all duration-500 ${
                  active === i
                    ? 'translate-x-0 translate-y-0 opacity-100'
                    : '-translate-x-2 translate-y-2 opacity-0'
                }`}
              />
            </div>
            <motion.div
              initial={false}
              animate={{
                height: active === i ? 'auto' : 0,
                opacity: active === i ? 1 : 0,
              }}
              transition={{ duration: 0.45, ease: EASE }}
              className="relative overflow-hidden"
            >
              <p className="max-w-2xl ps-10 pt-4 text-pretty leading-relaxed text-foreground/75">
                {s.desc}
              </p>
            </motion.div>
          </motion.button>
        ))}
      </div>
    </Section>
  )
}

/* ---------------------------------------------------------------- 4 */
export function SceneProjects() {
  const { t } = useI18n()
  const { projects: p } = t
  return (
    <Section id="work" align="start" scrim="start">
      <Eyebrow index="04" label={p.eyebrow} />
      <h2 className="mt-8 max-w-3xl text-balance text-3xl font-semibold leading-[1.1] tracking-tight sm:text-5xl md:text-6xl">
        {p.heading}
      </h2>

      <div className="mt-14 grid gap-5 md:grid-cols-3">
        {p.items.map((item, i) => (
          <motion.article
            key={item.title}
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.9, ease: EASE, delay: i * 0.12 }}
            whileHover={{ y: -8 }}
            className="group flex h-full flex-col justify-between rounded-2xl border border-gold/15 bg-ink/50 p-7 backdrop-blur-md transition-colors hover:border-gold/40"
          >
            <div>
              <span className="font-mono text-[10px] tracking-wide-luxe uppercase text-gold/70">
                {item.tag}
              </span>
              <h3 className="mt-4 text-2xl font-medium tracking-tight md:text-3xl">
                {item.title}
              </h3>
              <p className="mt-4 text-pretty text-sm leading-relaxed text-muted-foreground">
                {item.desc}
              </p>
            </div>
            <ul className="mt-8 flex flex-col gap-2 border-t border-gold/10 pt-5">
              {item.metrics.map((m) => (
                <li
                  key={m}
                  className="flex items-center gap-2 text-xs text-foreground/70"
                >
                  <span className="size-1 rounded-full bg-gold" />
                  {m}
                </li>
              ))}
            </ul>
          </motion.article>
        ))}
      </div>
    </Section>
  )
}

/* ---------------------------------------------------------------- 5 */
export function SceneCommand() {
  const { t } = useI18n()
  const { command: cmd } = t
  return (
    <Section id="command" align="center" className="text-center" scrim="center">
      <Eyebrow index="05" label={cmd.eyebrow} className="justify-center" />
      <h2 className="mx-auto mt-8 max-w-4xl text-balance text-3xl font-semibold leading-[1.1] tracking-tight sm:text-5xl md:text-6xl">
        {cmd.heading1}{' '}
        <span className="gold-text">{cmd.heading2}</span>
      </h2>

      <div className="mt-16 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-gold/15 bg-gold/10 md:grid-cols-4">
        {cmd.stats.map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{ duration: 0.8, ease: EASE, delay: i * 0.1 }}
            className="bg-background/80 px-6 py-10 backdrop-blur-md"
          >
            <div className="font-mono text-3xl font-semibold tracking-tight text-gold sm:text-4xl md:text-5xl">
              <Counter value={s.value} suffix={s.suffix} decimals={s.decimals} />
            </div>
            <div className="mt-3 text-xs tracking-wide-luxe uppercase text-muted-foreground">
              {s.label}
            </div>
          </motion.div>
        ))}
      </div>

      <Rise delay={0.2} className="mt-14">
        <p className="font-mono text-[10px] tracking-luxe uppercase text-muted-foreground">
          {cmd.engineeredOn}
        </p>
      </Rise>
      <div className="mx-auto mt-6 flex max-w-3xl flex-wrap justify-center gap-x-8 gap-y-3">
        {STACK.map((s, i) => (
          <Rise key={s} delay={0.1 + i * 0.05}>
            <span className="font-mono text-sm tracking-wide-luxe text-foreground/60">
              {s}
            </span>
          </Rise>
        ))}
      </div>
    </Section>
  )
}

/* ---------------------------------------------------------------- 6 */
export function SceneFuture() {
  const { t } = useI18n()
  const { future: f } = t
  return (
    <Section id="contact" align="center" className="text-center" scrim="center">
      <Eyebrow index="06" label={f.eyebrow} className="justify-center" />
      <h2 className="mx-auto mt-10 max-w-5xl text-balance text-5xl font-semibold leading-[1.02] tracking-tight sm:text-7xl md:text-8xl lg:text-[7rem]">
        <WordReveal as="span" text={f.line1} className="block" />
        <WordReveal as="span" text={f.line2} className="block" wordClassName="gold-text" delay={0.2} />
      </h2>

      <Rise delay={0.4} className="mx-auto mt-10 max-w-xl">
        <p className="text-pretty leading-relaxed text-foreground/75 md:text-lg">
          {f.body}
        </p>
      </Rise>

      <Rise delay={0.6} className="mt-12 flex flex-col items-center gap-6">
        <a
          href="mailto:info@afkaralbarmajah.com"
          className="group inline-flex items-center gap-3 rounded-full bg-gold px-8 py-4 font-medium text-[#050505] transition-transform duration-300 hover:scale-[1.03]"
        >
          {f.cta}
          <ArrowRight className="size-5 transition-transform duration-300 group-hover:translate-x-1" />
        </a>
        <a
          href="mailto:info@afkaralbarmajah.com"
          className="font-mono text-sm tracking-wide-luxe text-muted-foreground transition-colors hover:text-gold"
        >
          info@afkaralbarmajah.com
        </a>
      </Rise>

      <div className="mx-auto mt-28 w-full max-w-7xl">
        <GoldRule />
        <div className="flex flex-col items-center justify-between gap-4 pt-8 md:flex-row">
          <span className="font-mono text-xs tracking-wide-luxe uppercase text-muted-foreground">
            {f.footer1}
          </span>
          <span className="font-mono text-[10px] tracking-luxe uppercase text-muted-foreground/60">
            {f.footer2}
          </span>
        </div>
      </div>
    </Section>
  )
}
