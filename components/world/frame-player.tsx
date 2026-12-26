'use client'

import { useEffect, useRef, useState } from 'react'
import { scrollState } from '@/lib/scroll-engine'

const FRAME_COUNT = 240

/** Scroll-driven JPEG sequence, used when the live WebGL world cannot run. */
export function FramePlayer() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imagesRef = useRef<HTMLImageElement[]>([])
  const [loadedCount, setLoadedCount] = useState(0)
  const [isReady, setIsReady] = useState(false)
  const lastFrameRef = useRef<number>(-1)
  const requestRef = useRef<number>(0)

  // 1. Preload all frames
  useEffect(() => {
    let loaded = 0
    const images: HTMLImageElement[] = []

    for (let i = 1; i <= FRAME_COUNT; i++) {
      const img = new Image()
      const frameNum = String(i).padStart(3, '0')
      img.src = `/vid_frames/frame_${frameNum}.jpg`
      img.onload = () => {
        loaded++
        setLoadedCount(loaded)
        if (loaded === FRAME_COUNT) {
          setIsReady(true)
        }
      }
      images.push(img)
    }

    imagesRef.current = images

    return () => {
      // Clean up preloaded images if unmounted
      images.forEach((img) => {
        img.onload = null
      })
    }
  }, [])

  // 2. Handle Canvas Resize and Scroll/Render Loop
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const resizeCanvas = () => {
      const dpr = window.devicePixelRatio || 1
      canvas.width = window.innerWidth * dpr
      canvas.height = window.innerHeight * dpr
      canvas.style.width = `${window.innerWidth}px`
      canvas.style.height = `${window.innerHeight}px`
      ctx.scale(dpr, dpr)
      
      // Force redraw on resize
      lastFrameRef.current = -1
    }

    resizeCanvas()
    window.addEventListener('resize', resizeCanvas)

    const render = () => {
      const images = imagesRef.current
      if (images.length === FRAME_COUNT) {
        // Map scroll progress (0..1) to frame index (0..FRAME_COUNT-1)
        const rawProgress = scrollState.progress
        const frameIndex = Math.min(
          FRAME_COUNT - 1,
          Math.max(0, Math.floor(rawProgress * FRAME_COUNT))
        )

        const img = images[frameIndex]
        if (img && img.complete && img.naturalWidth !== 0) {
          const width = window.innerWidth
          const height = window.innerHeight

          const imgRatio = img.naturalWidth / img.naturalHeight
          const screenRatio = width / height

          let drawWidth = width
          let drawHeight = height
          let offsetX = 0
          let offsetY = 0

          // Calculate "cover" aspect ratio
          if (screenRatio > imgRatio) {
            drawHeight = width / imgRatio
            offsetY = (height - drawHeight) / 2
          } else {
            drawWidth = height * imgRatio
            offsetX = (width - drawWidth) / 2
          }

          // Subtle interactive parallax offset based on pointer coordinates (-1..1)
          // Scale slightly larger to prevent showing edge gaps during parallax movement
          const scaleFactor = 1.03
          const scaledWidth = drawWidth * scaleFactor
          const scaledHeight = drawHeight * scaleFactor
          
          // Parallax movement limits (max 15px shift)
          const parallaxX = -scrollState.pointerX * 15
          const parallaxY = -scrollState.pointerY * 15

          // Adjust offset to center the scaled image and add parallax
          const finalOffsetX = offsetX - (scaledWidth - drawWidth) / 2 + parallaxX
          const finalOffsetY = offsetY - (scaledHeight - drawHeight) / 2 + parallaxY

          ctx.clearRect(0, 0, width, height)
          ctx.drawImage(img, finalOffsetX, finalOffsetY, scaledWidth, scaledHeight)
          lastFrameRef.current = frameIndex
        }
      }

      requestRef.current = requestAnimationFrame(render)
    }

    requestRef.current = requestAnimationFrame(render)

    return () => {
      window.removeEventListener('resize', resizeCanvas)
      cancelAnimationFrame(requestRef.current)
    }
  }, [isReady])

  return (
    <div className="fixed inset-0 z-0 bg-background" aria-hidden="true">
      <canvas ref={canvasRef} className="block h-full w-full object-cover" />
      
      {/* Sleek CSS-based loading overlay for when frames are still caching */}
      {!isReady && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/95 transition-opacity duration-500 z-50">
          <div className="relative h-1 w-48 bg-muted overflow-hidden rounded-full">
            <div 
              className="h-full bg-primary transition-all duration-300 ease-out"
              style={{ width: `${(loadedCount / FRAME_COUNT) * 100}%` }}
            />
          </div>
          <span className="mt-3 text-xs tracking-widest text-muted-foreground uppercase font-mono">
            Loading Experience {Math.round((loadedCount / FRAME_COUNT) * 100)}%
          </span>
        </div>
      )}
    </div>
  )
}
