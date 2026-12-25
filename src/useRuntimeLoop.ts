import { useEffect } from 'react'
import { runtime } from './sim/runtime'
import { useUi } from './state/store'

/** Drives the simulation every animation frame and refreshes React panels ~8 times a second. */
export function useRuntimeLoop() {
  useEffect(() => {
    let frame = 0
    let last = performance.now()
    let sinceSync = 0
    const loop = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      runtime.tick(dt)
      sinceSync += dt
      if (sinceSync > 0.12) {
        sinceSync = 0
        useUi.getState().sync()
      }
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [])
}
