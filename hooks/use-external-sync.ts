"use client"

import * as React from "react"

import { addDays, todayKey } from "@/lib/date"
import {
  DEFAULT_EXTERNAL,
  type ExternalEvent,
  type ExternalSettings,
  type Subscription,
} from "@/lib/external"
import { KIND_CATEGORY, type Todo } from "@/lib/todo"

import { useLocalStorage } from "@/hooks/use-local-storage"

/** 오늘부터 이만큼 앞선 일정까지 가져온다 */
const RANGE_DAYS = 90
const CHECK_MS = 30_000

type SetTodos = (next: Todo[] | ((prev: Todo[]) => Todo[])) => void

async function fetchEvents(sub: Subscription): Promise<ExternalEvent[]> {
  const today = todayKey()
  const sp = new URLSearchParams({
    kind: sub.kind,
    q: sub.query,
    category: sub.category ?? "",
    from: today,
    to: addDays(today, RANGE_DAYS),
  })
  const res = await fetch(`/api/external?${sp}`)
  const data = await res.json()
  if (data.error) throw new Error(data.error)
  return data.events as ExternalEvent[]
}

/**
 * 외부 일정(연예인·영화·넷플릭스·스포츠) 구독을 관리한다.
 * 앱이 열려 있는 동안 설정한 시각이 되면 하루 한 번 자동으로 갱신한다.
 */
export function useExternalSync(setTodos: SetTodos) {
  const [settings, setSettings] = useLocalStorage<ExternalSettings>(
    "external",
    DEFAULT_EXTERNAL
  )
  const [busy, setBusy] = React.useState<string[]>([])

  const latest = React.useRef(settings)
  React.useEffect(() => {
    latest.current = settings
  })

  const refresh = React.useCallback(
    async (sub: Subscription) => {
      setBusy((b) => [...b, sub.id])
      let error: string | undefined
      let count = 0
      try {
        const events = await fetchEvents(sub)
        count = events.length
        setTodos((prev) => {
          const old = new Map(prev.filter((t) => t.subId === sub.id).map((t) => [t.id, t]))
          const next: Todo[] = events.map((e) => {
            const id = `ext-${sub.id}-${e.extId}`
            const before = old.get(id)
            // 이미 있던 일정은 완료·색상·메모·알림 설정을 그대로 둔다
            return {
              done: false,
              color: sub.color,
              ...before,
              id,
              text: e.title,
              date: e.date,
              time: e.time,
              subId: sub.id,
              category: KIND_CATEGORY[sub.kind],
            }
          })
          return [...next, ...prev.filter((t) => t.subId !== sub.id)]
        })
      } catch (e) {
        error = e instanceof Error ? e.message : "일정을 가져오지 못했습니다."
      }
      setSettings((s) => ({
        ...s,
        status: {
          ...s.status,
          [sub.id]: { at: new Date().toISOString(), count, error },
        },
      }))
      setBusy((b) => b.filter((id) => id !== sub.id))
    },
    [setTodos, setSettings]
  )

  const refreshAll = React.useCallback(async () => {
    await Promise.all(latest.current.subs.map(refresh))
  }, [refresh])

  // 설정한 시각이 지났고 오늘 아직 갱신하지 않았다면 갱신한다
  React.useEffect(() => {
    function tick() {
      const s = latest.current
      if (s.subs.length === 0) return
      const now = new Date()
      const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`
      const today = todayKey()
      if (s.lastRun === today || hhmm < s.updateTime) return
      latest.current = { ...s, lastRun: today } // 중복 실행 방지
      setSettings((cur) => ({ ...cur, lastRun: today }))
      void Promise.all(s.subs.map(refresh))
    }
    tick()
    const timer = setInterval(tick, CHECK_MS)
    return () => clearInterval(timer)
  }, [refresh, setSettings])

  // 분류가 없던 예전 외부 일정에 분류를 붙인다 (한 번만)
  React.useEffect(() => {
    const subs = latest.current.subs
    setTodos((prev) => {
      if (!prev.some((t) => t.subId && !t.category)) return prev
      return prev.map((t) => {
        const sub = t.subId && !t.category ? subs.find((s) => s.id === t.subId) : undefined
        return sub ? { ...t, category: KIND_CATEGORY[sub.kind] } : t
      })
    })
  }, [setTodos])

  // 첫 실행: 키가 필요 없는 네이버 영화 일정을 기본으로 구독한다
  React.useEffect(() => {
    if (latest.current.seeded) return
    latest.current = { ...latest.current, seeded: true }
    if (latest.current.subs.length > 0) {
      setSettings((s) => ({ ...s, seeded: true }))
      return
    }
    const sub: Subscription = {
      id: crypto.randomUUID().slice(0, 8),
      kind: "navermovie",
      query: "",
      color: "blue",
    }
    setSettings((s) => ({ ...s, subs: [...s.subs, sub], seeded: true }))
    void refresh(sub)
  }, [refresh, setSettings])

  function addSub(sub: Omit<Subscription, "id">) {
    const full = { ...sub, id: crypto.randomUUID().slice(0, 8) }
    setSettings((s) => ({ ...s, subs: [...s.subs, full] }))
    void refresh(full)
  }

  function removeSub(id: string) {
    setSettings((s) => {
      const status = { ...s.status }
      delete status[id]
      return { ...s, subs: s.subs.filter((x) => x.id !== id), status }
    })
    setTodos((prev) => prev.filter((t) => t.subId !== id))
  }

  function setUpdateTime(updateTime: string) {
    setSettings((s) => ({ ...s, updateTime }))
  }

  return {
    settings,
    busy,
    refresh,
    refreshAll,
    addSub,
    removeSub,
    setUpdateTime,
  }
}
