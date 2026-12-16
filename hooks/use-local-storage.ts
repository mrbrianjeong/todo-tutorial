"use client"

import * as React from "react"

const listeners = new Set<() => void>()

function subscribe(callback: () => void) {
  listeners.add(callback)
  window.addEventListener("storage", callback) // 다른 탭의 변경
  return () => {
    listeners.delete(callback)
    window.removeEventListener("storage", callback)
  }
}

export function useLocalStorage<T>(key: string, initialValue: T) {
  // 원본 문자열을 스냅샷으로 쓴다 (값이 같으면 참조도 같아 재렌더링이 없다)
  const raw = React.useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(key),
    () => null // 서버/하이드레이션 시에는 항상 초기값
  )

  const value = React.useMemo<T>(() => {
    if (raw === null) return initialValue
    try {
      return JSON.parse(raw) as T
    } catch {
      return initialValue
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raw])

  const setValue = React.useCallback(
    (next: T | ((prev: T) => T)) => {
      let prev = initialValue
      try {
        const current = window.localStorage.getItem(key)
        if (current !== null) prev = JSON.parse(current) as T
      } catch {}
      const resolved =
        typeof next === "function" ? (next as (p: T) => T)(prev) : next
      try {
        window.localStorage.setItem(key, JSON.stringify(resolved))
      } catch {}
      listeners.forEach((l) => l())
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key]
  )

  return [value, setValue] as const
}
