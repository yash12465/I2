'use client'

import { useEffect } from 'react'

const interactiveSelector = 'button:not(.application-progress > button), a.button, .app-button'

export function WaterDropHover() {
  useEffect(() => {
    const handlePointerOver = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || !(event.target instanceof Element)) return

      const target = event.target.closest<HTMLElement>(interactiveSelector)
      if (!target || target.matches(':disabled')) return

      if (event.relatedTarget instanceof Node && target.contains(event.relatedTarget)) return

      const bounds = target.getBoundingClientRect()
      target.style.setProperty('--water-x', `${event.clientX - bounds.left}px`)
      target.style.setProperty('--water-y', `${event.clientY - bounds.top}px`)
      target.classList.remove('water-drop-active')
      void target.offsetWidth
      target.classList.add('water-drop-active')
    }

    document.addEventListener('pointerover', handlePointerOver, true)
    return () => document.removeEventListener('pointerover', handlePointerOver, true)
  }, [])

  return null
}
