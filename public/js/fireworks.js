/**
 * 创建烟花
 * @param config
 */
function createFireworks({ config, anime }) {
  if (
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return () => {}
  }

  // 防止重复初始化
  if (typeof window.destroyFireworks === 'function') {
    window.destroyFireworks()
  }

  // 创建这个Canvas元素 <canvas id='fireworks' className='fireworks'></canvas>
  const canvasElement = document.createElement('canvas')
  canvasElement.id = 'fireworks'
  canvasElement.className = 'fireworks'
  document.body.appendChild(canvasElement)

  const defaultConfig = {
    colors: config?.colors,
    numberOfParticules: 20,
    orbitRadius: {
      min: 50,
      max: 100
    },
    circleRadius: {
      min: 10,
      max: 20
    },
    diffuseRadius: {
      min: 50,
      max: 100
    },
    animeDuration: {
      min: 900,
      max: 1500
    }
  }
  config = Object.assign(defaultConfig, config)

  let pointerX = 0
  let pointerY = 0
  let activeCount = 0
  let isDestroyed = false
  let resizeRafId = null
  const activeTimelines = new Set()

  const colors = config.colors
  const ctx = canvasElement.getContext('2d')

  /**
   * 设置画布尺寸
   */
  function setCanvasSize() {
    canvasElement.width = window.innerWidth
    canvasElement.height = window.innerHeight
    canvasElement.style.width = `${window.innerWidth}px`
    canvasElement.style.height = `${window.innerHeight}px`
  }

  /**
   * update pointer
   * @param {TouchEvent|MouseEvent} e
   */
  function updateCoords(e) {
    pointerX =
      e.clientX ||
      (e?.touches?.[0]
        ? e.touches[0].clientX
        : e?.changedTouches?.[0]?.clientX || 0)
    pointerY =
      e.clientY ||
      (e?.touches?.[0]
        ? e.touches[0].clientY
        : e?.changedTouches?.[0]?.clientY || 0)
  }

  function setParticuleDirection(p) {
    const angle = (anime.random(0, 360) * Math.PI) / 180
    const value = anime.random(
      config.diffuseRadius.min,
      config.diffuseRadius.max
    )
    const radius = [-1, 1][anime.random(0, 1)] * value
    return {
      x: p.x + radius * Math.cos(angle),
      y: p.y + radius * Math.sin(angle)
    }
  }

  /**
   * 在指定位置创建粒子
   * @param {number} x
   * @param {number} y
   * @returns
   */
  function createParticule(x, y) {
    const p = {
      x,
      y,
      color: `rgba(${colors[anime.random(0, colors.length - 1)]},${anime.random(
        0.2,
        0.8
      )})`,
      radius: anime.random(config.circleRadius.min, config.circleRadius.max),
      endPos: null,
      draw() {}
    }
    p.endPos = setParticuleDirection(p)
    p.draw = function () {
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.radius, 0, 2 * Math.PI, true)
      ctx.fillStyle = p.color
      ctx.fill()
    }
    return p
  }

  function createCircle(x, y) {
    const p = {
      x,
      y,
      color: '#000',
      radius: 0.1,
      alpha: 0.5,
      lineWidth: 6,
      draw() {}
    }
    p.draw = function () {
      ctx.globalAlpha = p.alpha
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.radius, 0, 2 * Math.PI, true)
      ctx.lineWidth = p.lineWidth
      ctx.strokeStyle = p.color
      ctx.stroke()
      ctx.globalAlpha = 1
    }
    return p
  }

  function renderParticule(anim) {
    for (let i = 0; i < anim.animatables.length; i++) {
      anim.animatables[i].target.draw()
    }
  }

  // Only run the clear animation while at least one firework timeline is active.
  // Created before click timelines so anime.js clears BEFORE drawing particles in the same frame.
  const render = anime({
    duration: Infinity,
    autoplay: false,
    update: () => {
      if (isDestroyed || activeCount <= 0 || document.hidden) {
        return
      }
      ctx.clearRect(0, 0, canvasElement.width, canvasElement.height)
    }
  })

  function ensureClearLoop() {
    if (!isDestroyed && !document.hidden && activeCount > 0) {
      render.play()
    }
  }

  function stopClearLoop() {
    render.pause()
  }

  function animateParticules(x, y) {
    if (isDestroyed || document.hidden) return
    const circle = createCircle(x, y)
    const particules = []
    for (let i = 0; i < config.numberOfParticules; i++) {
      particules.push(createParticule(x, y))
    }

    activeCount++
    ensureClearLoop()

    const timeline = anime
      .timeline({
        complete: () => {
          activeTimelines.delete(timeline)
          activeCount = Math.max(0, activeCount - 1)
          if (activeCount === 0) {
            stopClearLoop()
            ctx.clearRect(0, 0, canvasElement.width, canvasElement.height)
          }
        }
      })
      .add({
        targets: particules,
        x(p) {
          return p.endPos.x
        },
        y(p) {
          return p.endPos.y
        },
        radius: 0.1,
        duration: anime.random(
          config.animeDuration.min,
          config.animeDuration.max
        ),
        easing: 'easeOutExpo',
        update: renderParticule
      })
      .add(
        {
          targets: circle,
          radius: anime.random(config.orbitRadius.min, config.orbitRadius.max),
          lineWidth: 0,
          alpha: {
            value: 0,
            easing: 'linear',
            duration: anime.random(600, 800)
          },
          duration: anime.random(1200, 1800),
          easing: 'easeOutExpo',
          update: renderParticule
        },
        0
      )
    activeTimelines.add(timeline)
  }

  function handleMouseDown(e) {
    updateCoords(e)
    animateParticules(pointerX, pointerY)
  }

  function handleResize() {
    if (resizeRafId !== null) return
    resizeRafId = window.requestAnimationFrame(() => {
      resizeRafId = null
      if (!isDestroyed) {
        setCanvasSize()
      }
    })
  }

  function handleVisibilityChange() {
    if (document.hidden) {
      stopClearLoop()
    } else if (activeCount > 0) {
      ensureClearLoop()
    }
  }

  function destroy() {
    isDestroyed = true
    stopClearLoop()
    if (resizeRafId !== null) {
      window.cancelAnimationFrame(resizeRafId)
      resizeRafId = null
    }
    activeTimelines.forEach(tl => {
      if (tl && typeof tl.pause === 'function') {
        tl.pause()
      }
    })
    activeTimelines.clear()
    activeCount = 0
    document.removeEventListener('mousedown', handleMouseDown, false)
    window.removeEventListener('resize', handleResize, false)
    document.removeEventListener('visibilitychange', handleVisibilityChange, false)
    if (canvasElement.parentNode) {
      canvasElement.parentNode.removeChild(canvasElement)
    }
    if (window.destroyFireworks === destroy) {
      delete window.destroyFireworks
    }
  }

  document.addEventListener('mousedown', handleMouseDown, false)
  setCanvasSize()
  window.addEventListener('resize', handleResize, false)
  document.addEventListener('visibilitychange', handleVisibilityChange, false)

  window.destroyFireworks = destroy
  return destroy
}

window.createFireworks = createFireworks
