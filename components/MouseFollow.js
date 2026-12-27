import { useEffect } from 'react'
// import anime from 'animejs'
import { siteConfig } from '@/lib/config'
import { loadExternalResource } from '@/lib/utils'

/**
 * 鼠标跟随特效
 * @returns
 */
const MOUSE_FOLLOW = () => {
  const type = siteConfig('MOUSE_FOLLOW_EFFECT_TYPE')
  const color = siteConfig('MOUSE_FOLLOW_EFFECT_COLOR')

  useEffect(() => {
    let cancelled = false
    loadExternalResource('/js/mouse-follow.js', 'js').then(() => {
      if (cancelled) return
      window.createMouseCanvas && window.createMouseCanvas()({ type, color })
    })

    return () => {
      cancelled = true
      // 在组件卸载时清理资源、动画帧和事件监听
      if (typeof window.destroyMouseCanvas === 'function') {
        window.destroyMouseCanvas()
      }
      const mouseFollowElement = document.getElementById('vixcityCanvas')
      mouseFollowElement?.parentNode?.removeChild(mouseFollowElement)
    }
  }, [type, color])

  return (
    <>
      <style global jsx>
        {`
          @media (max-width: 600px) {
            #vixcityCanvas {
              display: none;
            }
          }
        `}
      </style>
    </>
  )
}
export default MOUSE_FOLLOW
