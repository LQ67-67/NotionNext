'use client'

import { useEffect, useCallback, useRef } from 'react'
import { isBrowser } from '@/lib/utils'

const DEFAULT_LANDSCAPE_BASE = { width: 1440, height: 900 }
const DEFAULT_PORTRAIT_BASE = { width: 390, height: 844 }

/**
 * Viewport Scale Hook - Endfield-style proportional scaling
 *
 * This hook dynamically adjusts the html element's font-size based on viewport dimensions,
 * allowing all rem-based measurements to scale proportionally.
 *
 * Algorithm based on Endfield website:
 * - Landscape: design base 1440 x 900
 * - Portrait: design base 390 x 844 (iPhone 14 size for mobile)
 * - Scales by whichever dimension maintains aspect ratio
 */
const useViewportScale = (options = {}) => {
  const {
    landscapeBase = DEFAULT_LANDSCAPE_BASE,
    portraitBase = DEFAULT_PORTRAIT_BASE,
    baseFontSize = 16,
    minFontSize = 14,
    maxFontSize = 24
  } = options

  const landscapeWidth = landscapeBase.width
  const landscapeHeight = landscapeBase.height
  const portraitWidth = portraitBase.width
  const portraitHeight = portraitBase.height

  // Persist previous dimensions across renders to avoid unnecessary style recalculations
  const prevSizeRef = useRef({ width: 0, height: 0 })

  const applyScale = useCallback(() => {
    if (!isBrowser) return

    const innerWidth = window.innerWidth
    const innerHeight = window.innerHeight

    // Skip if dimensions haven't changed
    if (
      innerWidth === prevSizeRef.current.width &&
      innerHeight === prevSizeRef.current.height
    ) {
      return
    }
    prevSizeRef.current.width = innerWidth
    prevSizeRef.current.height = innerHeight

    let fontSize = baseFontSize

    if (innerHeight >= innerWidth) {
      if (innerWidth / innerHeight > portraitWidth / portraitHeight) {
        fontSize = baseFontSize * (innerHeight / portraitHeight)
      } else {
        fontSize = baseFontSize * (innerWidth / portraitWidth)
      }
    } else {
      if (innerWidth / innerHeight > landscapeWidth / landscapeHeight) {
        fontSize = baseFontSize * (innerHeight / landscapeHeight)
      } else {
        fontSize = baseFontSize * (innerWidth / landscapeWidth)
      }
    }

    // Clamp font size to reasonable bounds
    fontSize = Math.max(minFontSize, Math.min(maxFontSize, fontSize))

    // Apply to html element
    const html = document.documentElement
    html.style.fontSize = `${fontSize}px`

    // Also set CSS custom properties for additional flexibility
    html.style.setProperty('--endspace-viewport-scale', (fontSize / baseFontSize).toString())
    html.style.setProperty('--endspace-base-font-size', `${fontSize}px`)
  }, [
    landscapeWidth,
    landscapeHeight,
    portraitWidth,
    portraitHeight,
    baseFontSize,
    minFontSize,
    maxFontSize
  ])

  useEffect(() => {
    if (!isBrowser) return

    // Reset cache on mount / option change so initial scale applies
    prevSizeRef.current.width = 0
    prevSizeRef.current.height = 0
    applyScale()

    let resizeRafId = null
    let orientationTimerId = null

    const handleResize = () => {
      if (resizeRafId !== null) return
      resizeRafId = window.requestAnimationFrame(() => {
        resizeRafId = null
        applyScale()
      })
    }

    const handleOrientationChange = () => {
      if (orientationTimerId !== null) {
        window.clearTimeout(orientationTimerId)
      }
      orientationTimerId = window.setTimeout(() => {
        orientationTimerId = null
        applyScale()
      }, 100)
    }

    window.addEventListener('resize', handleResize, { passive: true })
    window.addEventListener('orientationchange', handleOrientationChange, {
      passive: true
    })

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('orientationchange', handleOrientationChange)
      if (resizeRafId !== null) {
        window.cancelAnimationFrame(resizeRafId)
      }
      if (orientationTimerId !== null) {
        window.clearTimeout(orientationTimerId)
      }
      // Reset font-size on unmount
      document.documentElement.style.fontSize = ''
      document.documentElement.style.removeProperty('--endspace-viewport-scale')
      document.documentElement.style.removeProperty('--endspace-base-font-size')
    }
  }, [applyScale])

  return { applyScale }
}

export default useViewportScale
