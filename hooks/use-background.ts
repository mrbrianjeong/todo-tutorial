"use client"

import * as React from "react"

import { useLocalStorage } from "@/hooks/use-local-storage"

/** auto: 창 모양에 맞춰 자동 선택, cover: 화면을 꽉 채움(잘림), contain: 사진 전체를 보여 줌 */
export type BgFit = "auto" | "cover" | "contain"

export type BgImage = { url: string; thumb: string }

export type BackgroundSettings = {
  query: string
  images: BgImage[]
  /** 이미지 불투명도 0~100 */
  opacity: number
  /** 사진을 화면에 맞추는 방식 (없으면 auto) */
  fit?: BgFit
  /** 사진 위에 깔리는 내용 영역 배경의 진하기 0~100 (없으면 기본값) */
  panel?: number
  enabled: boolean
  /** true면 일정 간격으로 사진을 바꾼다 */
  rotate: boolean
  /** rotate가 false일 때 고정해서 보여 줄 사진 번호 */
  pinned: number
  /** 첫 실행 때 기본 사진을 한 번 가져왔는지 */
  initialized: boolean
}

export const DEFAULT_PANEL = 40

export const DEFAULT_QUERY = "리센느"
export const DEFAULT_COUNT = 50

export const DEFAULT_BACKGROUND: BackgroundSettings = {
  query: DEFAULT_QUERY,
  images: [],
  opacity: 60,
  panel: 40,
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

/** public/backgrounds 에 저장된 사진 목록 */
async function fetchLocal(): Promise<BgImage[]> {
  const res = await fetch("/api/backgrounds")
  const data = await res.json()
  return (data.images ?? []) as BgImage[]
}

/**
 * 배경 사진 설정. 첫 실행 때는 저장된 사진(public/backgrounds)을 쓰고,
 * 저장된 사진이 없으면 "리센느" 사진 50장을 검색해 가져온다.
 */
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

  const loadLocal = React.useCallback(async () => {
    setBusy(true)
    setError("")
    try {
      const images = await fetchLocal()
      if (images.length === 0) throw new Error("저장된 사진이 없습니다 (public/backgrounds).")
      setSettings((s) => ({
        ...s,
        query: "저장된 사진",
        images,
        pinned: 0,
        enabled: true,
        initialized: true,
      }))
      return true
    } catch (e) {
      setError(e instanceof Error ? e.message : "사진을 불러오지 못했습니다.")
      return false
    } finally {
      setBusy(false)
    }
  }, [setSettings])

  // 첫 실행: 저장된 사진을 쓰고, 없으면 검색으로 가져온다 (성공할 때까지 접속할 때마다 다시 시도)
  const started = React.useRef(false)
  React.useEffect(() => {
    if (started.current || settings.initialized) return
    started.current = true
    void loadLocal().then((ok) => {
      if (!ok) void search(DEFAULT_QUERY)
    })
  }, [settings.initialized, loadLocal, search])

  function patch(p: Partial<BackgroundSettings>) {
    setSettings((s) => ({ ...s, ...p }))
  }

  return { settings, busy, error, search, loadLocal, patch }
}
