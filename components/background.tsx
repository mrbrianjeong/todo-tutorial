"use client"

import * as React from "react"

import type { BackgroundSettings } from "@/hooks/use-background"

const ROTATE_MS = 30_000
/** 화면을 꽉 채울 때 사진이 이 비율보다 많이 잘리면 전체 보기로 바꾼다 */
const MIN_VISIBLE = 0.6

/** 브라우저 창 크기. 창 크기를 바꾸면 다시 그려진다. */
function subscribeResize(callback: () => void) {
  window.addEventListener("resize", callback)
  return () => window.removeEventListener("resize", callback)
}
const viewportSnapshot = () => `${window.innerWidth}x${window.innerHeight}`

/** 화면을 꽉 채울 때 사진에서 보이는 면적의 비율 (1이면 안 잘림) */
export function visibleFraction(img: { w: number; h: number }, vp: { w: number; h: number }) {
  const ratio = (img.w / img.h) / (vp.w / vp.h)
  return ratio >= 1 ? 1 / ratio : ratio
}

/** 화면 전체 뒤에 깔리는 배경 사진. 불투명도는 설정값(기본 60%)을 따른다. */
export function BackgroundLayer({ settings }: { settings: BackgroundSettings }) {
  const { images, enabled, rotate, pinned, opacity, fit = "auto" } = settings
  const n = images.length

  // null이면 처음 한 번 무작위로 고른 사진을 쓴다
  const [seed] = React.useState(Math.random)
  const [picked, setPicked] = React.useState<number | null>(null)
  // 0: 정상, 1: 원본 실패(썸네일 사용), 2: 썸네일도 실패(건너뜀)
  const [bad, setBad] = React.useState<Record<string, number>>({})

  const viewport = React.useSyncExternalStore(subscribeResize, viewportSnapshot, () => "0x0")
  // 지금 사진의 원래 크기 (어느 사진의 크기인지 url과 함께 저장)
  const [natural, setNatural] = React.useState<{ url: string; w: number; h: number } | null>(null)

  React.useEffect(() => {
    if (!rotate || n < 2) return
    // 직전과 다른 사진을 무작위로 고른다
    const timer = setInterval(() => {
      setPicked((prev) => {
        const current = prev ?? Math.floor(seed * n)
        const next = Math.floor(Math.random() * (n - 1))
        return next >= current ? next + 1 : next
      })
    }, ROTATE_MS)
    return () => clearInterval(timer)
  }, [rotate, n, seed])

  if (!enabled || n === 0) return null

  const start = rotate ? (picked ?? Math.floor(seed * n)) : pinned
  let index = ((start % n) + n) % n
  for (let i = 0; i < n && bad[images[index].url] === 2; i++) index = (index + 1) % n
  const img = images[index]
  const level = bad[img.url] ?? 0
  if (level === 2) return null

  const src = level === 1 ? img.thumb : img.url
  const [vw, vh] = viewport.split("x").map(Number)
  const size = natural?.url === img.url ? natural : null
  // auto: 사진이 많이 잘리는 모양이면 전체를 보여 주고, 아니면 꽉 채운다
  const mode =
    fit === "auto"
      ? size && vw > 0 && vh > 0 && visibleFraction(size, { w: vw, h: vh }) < MIN_VISIBLE
        ? "contain"
        : "cover"
      : fit

  const onError = () => setBad((b) => ({ ...b, [img.url]: (b[img.url] ?? 0) + 1 }))
  const common = {
    referrerPolicy: "no-referrer" as const,
    onError,
    style: { opacity: opacity / 100 },
  }

  return (
    <>
      {mode === "contain" && (
        // 빈 곳은 같은 사진을 흐리게 키워서 채운다
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={`fill-${img.url}`}
          src={src}
          alt=""
          data-testid="bg-fill"
          aria-hidden
          {...common}
          className="pointer-events-none fixed inset-0 -z-20 h-full w-full scale-110 object-cover blur-2xl"
        />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        key={img.url}
        src={src}
        alt=""
        data-testid="bg-photo"
        data-fit={mode}
        {...common}
        onLoad={(e) =>
          setNatural({
            url: img.url,
            w: e.currentTarget.naturalWidth,
            h: e.currentTarget.naturalHeight,
          })
        }
        className={
          "pointer-events-none fixed inset-0 -z-10 h-full w-full object-[center_30%] transition-opacity duration-700 " +
          (mode === "contain" ? "object-contain" : "object-cover")
        }
      />
    </>
  )
}
