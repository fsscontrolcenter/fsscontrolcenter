import { useEffect } from 'react'

const cardSelector = '[data-card-effect]'

export default function CardEffects() {
  useEffect(() => {
    const motionQuery = window.matchMedia(
      '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)',
    )
    let activeCard: HTMLElement | null = null
    let animationFrame = 0
    let pointerX = 0
    let pointerY = 0

    const resetActiveCard = () => {
      if (animationFrame) {
        window.cancelAnimationFrame(animationFrame)
        animationFrame = 0
      }

      if (!activeCard) return

      activeCard.removeAttribute('data-card-active')
      activeCard.style.removeProperty('--card-spot-x')
      activeCard.style.removeProperty('--card-spot-y')
      activeCard.style.removeProperty('--card-rotate-x')
      activeCard.style.removeProperty('--card-rotate-y')
      activeCard = null
    }

    const updateCard = () => {
      animationFrame = 0
      if (!activeCard || !motionQuery.matches) return

      const bounds = activeCard.getBoundingClientRect()
      if (!bounds.width || !bounds.height) {
        resetActiveCard()
        return
      }

      const x = Math.min(1, Math.max(0, (pointerX - bounds.left) / bounds.width))
      const y = Math.min(1, Math.max(0, (pointerY - bounds.top) / bounds.height))
      activeCard.style.setProperty('--card-spot-x', `${(x * 100).toFixed(1)}%`)
      activeCard.style.setProperty('--card-spot-y', `${(y * 100).toFixed(1)}%`)
      activeCard.style.setProperty('--card-rotate-x', `${((0.5 - y) * 6).toFixed(2)}deg`)
      activeCard.style.setProperty('--card-rotate-y', `${((x - 0.5) * 6).toFixed(2)}deg`)
    }

    const handlePointerMove = (event: PointerEvent) => {
      const card =
        event.target instanceof Element
          ? event.target.closest<HTMLElement>(cardSelector)
          : null

      if (!motionQuery.matches || !card || event.pointerType === 'touch') {
        resetActiveCard()
        return
      }

      if (activeCard !== card) {
        resetActiveCard()
        activeCard = card
      }

      pointerX = event.clientX
      pointerY = event.clientY
      activeCard.setAttribute('data-card-active', 'true')
      if (!animationFrame) {
        animationFrame = window.requestAnimationFrame(updateCard)
      }
    }

    const handlePointerOut = (event: PointerEvent) => {
      if (!activeCard || !(event.target instanceof Node) || !activeCard.contains(event.target)) {
        return
      }

      if (event.relatedTarget instanceof Node && activeCard.contains(event.relatedTarget)) {
        return
      }

      resetActiveCard()
    }

    const handleMotionChange = () => {
      if (!motionQuery.matches) resetActiveCard()
    }

    const handleVisibilityChange = () => {
      if (document.hidden) resetActiveCard()
    }

    document.addEventListener('pointermove', handlePointerMove, { passive: true })
    document.addEventListener('pointerout', handlePointerOut, { passive: true })
    document.addEventListener('pointercancel', resetActiveCard, { passive: true })
    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('blur', resetActiveCard)
    window.addEventListener('resize', resetActiveCard, { passive: true })
    motionQuery.addEventListener('change', handleMotionChange)

    return () => {
      document.removeEventListener('pointermove', handlePointerMove)
      document.removeEventListener('pointerout', handlePointerOut)
      document.removeEventListener('pointercancel', resetActiveCard)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('blur', resetActiveCard)
      window.removeEventListener('resize', resetActiveCard)
      motionQuery.removeEventListener('change', handleMotionChange)
      resetActiveCard()
    }
  }, [])

  return null
}
