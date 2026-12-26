'use client'

import { useEffect } from 'react'
import Lenis from 'lenis'
import {
  sceneAt,
  setProgress,
  scrollState,
  type SceneHold,
} from '@/lib/scroll-engine'

export function SmoothScroll({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => 1 - Math.pow(1 - t, 3),
      smoothWheel: !reduce,
      syncTouch: false,
      touchMultiplier: 1.4,
    })

    let holds: SceneHold[] = []
    let max = 0

    function measure() {
      const vh = window.innerHeight
      max = document.documentElement.scrollHeight - vh
      holds = Array.from(
        document.querySelectorAll<HTMLElement>('main > section'),
        (section) => {
          const top = section.getBoundingClientRect().top + window.scrollY
          const slack = Math.max(0, section.offsetHeight - vh)
          return { start: Math.min(top, max), end: Math.min(top + slack, max) }
        },
      )
    }

    function update(value: number) {
      setProgress(max > 0 ? value / max : 0, lenis.velocity, sceneAt(value, holds))
    }

    lenis.on('scroll', (e: { scroll: number; velocity: number }) => {
      update(e.scroll)
    })

    let raf = 0
    function frame(time: number) {
      lenis.raf(time)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)

    // Section heights change with language, fonts and accordions.
    const observer = new ResizeObserver(() => {
      measure()
      update(window.scrollY)
    })
    observer.observe(document.body)
    window.addEventListener('resize', measure)
    measure()
    update(window.scrollY)

    function onPointer(e: PointerEvent) {
      scrollState.pointerX = (e.clientX / window.innerWidth) * 2 - 1
      scrollState.pointerY = (e.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', onPointer)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('resize', measure)
      observer.disconnect()
      lenis.destroy()
    }
  }, [])

  return <>{children}</>
}
