'use client'

import { useEffect } from 'react'
import Lenis from 'lenis'
import { setProgress, scrollState } from '@/lib/scroll-engine'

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

    function update(value: number) {
      const max = document.documentElement.scrollHeight - window.innerHeight
      setProgress(max > 0 ? value / max : 0, lenis.velocity)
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

    // initial
    update(window.scrollY)

    function onPointer(e: PointerEvent) {
      scrollState.pointerX = (e.clientX / window.innerWidth) * 2 - 1
      scrollState.pointerY = (e.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', onPointer)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onPointer)
      lenis.destroy()
    }
  }, [])

  return <>{children}</>
}
