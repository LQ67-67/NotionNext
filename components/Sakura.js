/* eslint-disable */
import { useEffect } from 'react'
import { loadExternalResource } from '@/lib/utils'

const Sakura = () => {
  useEffect(() => {
    let cancelled = false
    loadExternalResource('/js/sakura.js', 'js').then(() => {
      if (cancelled) return
      window.createSakura && window.createSakura({})
    })
    return () => {
      cancelled = true
      window.destroySakura && window.destroySakura()
    }
  }, [])
  return <></>
}

export default Sakura