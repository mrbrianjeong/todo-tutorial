"use client"

import * as React from "react"

import type { BackgroundSettings } from "@/hooks/use-background"

const ROTATE_MS = 30_000

/** 화면 전체 뒤에 깔리는 배경 사진. 불투명도는 설정값(기본 60%)을 따른다. */
export function BackgroundLayer({ settings }: { settings: BackgroundSettings }) {
  const { images, enabled, rotate, pinned, opacity } = settings
  const n = images.length

  const [seed] = React.useState(Math.random)
  const [tick, setTick] = React.useState(0)
  // 0: 정상, 1: 원본 실패(썸네일 사용), 2: 썸네일도 실패(건너뜀)
  const [bad, setBad] = React.useState<Record<string, number>>({})

  React.useEffect(() => {
    if (!rotate || n < 2) return
    const timer = setInterval(() => setTick((t) => t + 1), ROTATE_MS)
    return () => clearInterval(timer)
  }, [rotate, n])

  if (!enabled || n === 0) return null

  const start = rotate ? Math.floor(seed * n) + tick : pinned
  let index = ((start % n) + n) % n
  for (let i = 0; i < n && bad[images[index].url] === 2; i++) index = (index + 1) % n
  const img = images[index]
  const level = bad[img.url] ?? 0
  if (level === 2) return null

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={img.url}
      src={level === 1 ? img.thumb : img.url}
      alt=""
      referrerPolicy="no-referrer"
      onError={() => setBad((b) => ({ ...b, [img.url]: (b[img.url] ?? 0) + 1 }))}
      style={{ opacity: opacity / 100 }}
      className="pointer-events-none fixed inset-0 -z-10 h-full w-full object-cover transition-opacity duration-700"
    />
  )
}
