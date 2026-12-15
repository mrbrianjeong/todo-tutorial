"use client"

import * as React from "react"

import { useLocalStorage } from "@/hooks/use-local-storage"

export type BgImage = { url: string; thumb: string }

export type BackgroundSettings = {
  query: string
  images: BgImage[]
  /** 이미지 불투명도 0~100 */
  opacity: number
  enabled: boolean
  /** true면 일정 간격으로 사진을 바꾼다 */
  rotate: boolean
  /** rotate가 false일 때 고정해서 보여 줄 사진 번호 */
  pinned: number
  /** 첫 실행 때 기본 사진을 한 번 가져왔는지 */
  initialized: boolean
}

export const DEFAULT_QUERY = "리센느"
export const DEFAULT_COUNT = 50

export const DEFAULT_BACKGROUND: BackgroundSettings = {
  query: DEFAULT_QUERY,
  images: [],
  opacity: 60,
  enabled: true,
  rotate: true,
  pinned: 0,
  initialized: false,
}

async function fetchImages(query: string): Promise<BgImage[]> {
  const sp = new URLSearchParams({ q: query, count: String(DEFAULT_COUNT) })
  const res = await fetch(`/api/images?${sp}`)
  const data = await res.json()
  if (data.error) throw new Error(data.error)
  return data.images as BgImage[]
}

/** 배경 사진 설정. 첫 실행 때는 "리센느" 사진 50장을 기본으로 가져온다. */
export function useBackground() {
  const [settings, setSettings] = useLocalStorage<BackgroundSettings>(
    "background",
    DEFAULT_BACKGROUND
  )
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState("")

  const search = React.useCallback(
    async (query: string) => {
      const q = query.trim()
      if (!q) return
      setBusy(true)
      setError("")
      try {
        const images = await fetchImages(q)
        if (images.length === 0) throw new Error("검색 결과가 없습니다.")
        setSettings((s) => ({
          ...s,
          query: q,
          images,
          pinned: 0,
          enabled: true,
          initialized: true,
        }))
      } catch (e) {
        setError(e instanceof Error ? e.message : "이미지를 가져오지 못했습니다.")
      }
      setBusy(false)
    },
    [setSettings]
  )

  // 첫 실행: 기본 사진을 자동으로 가져온다 (성공할 때까지 접속할 때마다 다시 시도)
  const started = React.useRef(false)
  React.useEffect(() => {
    if (started.current || settings.initialized) return
    started.current = true
    void search(settings.query || DEFAULT_QUERY)
  }, [settings.initialized, settings.query, search])

  function patch(p: Partial<BackgroundSettings>) {
    setSettings((s) => ({ ...s, ...p }))
  }

  return { settings, busy, error, search, patch }
}
