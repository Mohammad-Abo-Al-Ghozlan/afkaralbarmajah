'use client'

import Image from 'next/image'
import { motion, useScroll, useSpring } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useI18n } from '@/lib/i18n'

export function Nav() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 30 })
  const [scrolled, setScrolled] = useState(false)
  const { t, lang, toggleLang } = useI18n()

  useEffect(() => {
    return scrollYProgress.on('change', (v) => setScrolled(v > 0.02))
  }, [scrollYProgress])

  return (
    <>
      <motion.header
        initial={{ y: -40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay: 0.4 }}
        className={`fixed inset-x-0 top-0 z-50 transition-colors duration-500 ${
          scrolled ? 'bg-background/70 backdrop-blur-md' : 'bg-transparent'
        }`}
      >
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 md:px-12">
          <a href="#awakening" className="flex items-center gap-3" aria-label="Afkar Al Barmajah home">
            <Image
              src="/brand/afkar-logo.png"
              alt="Afkar Al Barmajah"
              width={44}
              height={44}
              className="h-10 w-10 object-contain"
              priority
            />
            <span className="hidden font-mono text-xs tracking-wide-luxe uppercase text-foreground/80 sm:inline">
              {t.nav.brand}
            </span>
          </a>

          <div className="hidden items-center gap-8 md:flex">
            {t.nav.links.map((l) => (
              <a
                key={l.id}
                href={`#${l.id}`}
                className="font-mono text-[11px] tracking-wide-luxe uppercase text-muted-foreground transition-colors hover:text-gold"
              >
                {l.label}
              </a>
            ))}
          </div>

          <div className="flex items-center gap-3">
            {/* Language toggle */}
            <button
              type="button"
              onClick={toggleLang}
              aria-label="Toggle language"
              className="group relative overflow-hidden rounded-full border border-gold/30 px-4 py-2 font-mono text-[11px] tracking-wide-luxe uppercase text-gold transition-all duration-300 hover:border-gold/70 hover:bg-gold/10"
            >
              <span className="relative z-10 flex items-center gap-1.5">
                <span
                  className={`transition-all duration-300 ${lang === 'en' ? 'opacity-100' : 'opacity-40'}`}
                >
                  EN
                </span>
                <span className="text-gold/40">|</span>
                <span
                  className={`transition-all duration-300 ${lang === 'ar' ? 'opacity-100' : 'opacity-40'}`}
                >
                  AR
                </span>
              </span>
            </button>

            <a
              href="#contact"
              className="rounded-full border border-gold/40 px-5 py-2 font-mono text-[11px] tracking-wide-luxe uppercase text-gold transition-colors hover:bg-gold hover:text-[#050505]"
            >
              {t.nav.contact}
            </a>
          </div>
        </nav>
        <motion.div
          className="h-px origin-left bg-gradient-to-r from-gold via-accent-soft to-copper"
          style={{ scaleX }}
        />
      </motion.header>
    </>
  )
}
