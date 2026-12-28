import { useEffect } from 'react'

/** Does nothing on iPhones and laptops, which have no vibration for websites. */
export function buzz(pattern: number | number[]) {
  navigator.vibrate?.(pattern)
}

/** Keeps the screen on while the calling component is shown. */
export function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | undefined
    let active = true
    const request = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        const next = await navigator.wakeLock?.request('screen')
        if (active) lock = next
        else await next?.release()
      } catch {
        // Refused, for example in low power mode. The screen may dim as usual.
      }
    }
    void request()
    // The browser drops the lock whenever the app is hidden.
    document.addEventListener('visibilitychange', request)
    return () => {
      active = false
      document.removeEventListener('visibilitychange', request)
      void lock?.release()
    }
  }, [])
}
