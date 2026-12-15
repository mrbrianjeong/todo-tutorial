"use client"

import * as React from "react"

import { useLocalStorage } from "@/hooks/use-local-storage"
import { DEFAULT_ALERT_TIME, type Todo } from "@/lib/todo"

export type Alert = { key: string; todoId: string; text: string; when: string }

const CHECK_MS = 15_000
/** 놓친 알림은 이 시간 안에서만 늦게라도 알려 준다. */
const CATCH_UP_MS = 6 * 60 * 60 * 1000

function beep() {
  try {
    const ctx = new AudioContext()
    const osc = ctx.createOscillator()
    osc.frequency.value = 880
    osc.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.25)
    osc.onended = () => ctx.close()
  } catch {
    // 오디오를 쓸 수 없으면 무시한다
  }
}

/** 알림 시각이 지난 일정을 찾아 브라우저 알림 + 앱 안 알림으로 알린다. */
export function useNotifications(todos: Todo[]) {
  const [fired, setFired] = useLocalStorage<string[]>("fired-alerts", [])
  const [alerts, setAlerts] = React.useState<Alert[]>([])
  const [permission, setPermission] = React.useState<
    NotificationPermission | "unsupported"
  >(() =>
    typeof Notification === "undefined" ? "unsupported" : Notification.permission
  )

  // 최신 값을 interval 안에서 읽기 위해 ref에 담는다
  const latest = React.useRef({ todos, fired })
  React.useEffect(() => {
    latest.current = { todos, fired }
  })

  React.useEffect(() => {
    function check() {
      const { todos, fired } = latest.current
      const now = Date.now()
      const done = new Set(fired)
      const fresh: Alert[] = []

      for (const t of todos) {
        if (t.done || t.notify === undefined) continue
        const target = new Date(`${t.date}T${t.time ?? DEFAULT_ALERT_TIME}`)
        const trigger = target.getTime() - t.notify * 60_000
        const key = `${t.id}|${t.date}|${t.time ?? ""}|${t.notify}`
        if (now < trigger || now - trigger > CATCH_UP_MS || done.has(key)) continue
        fresh.push({
          key,
          todoId: t.id,
          text: t.text,
          when: `${t.date} ${t.time ?? ""}`.trim(),
        })
      }
      if (fresh.length === 0) return

      for (const a of fresh) {
        if (typeof Notification !== "undefined" && Notification.permission === "granted") {
          new Notification("일정 알림", { body: `${a.text} (${a.when})`, tag: a.key })
        }
      }
      beep()
      setAlerts((prev) => [...prev, ...fresh])
      // 지난 키는 정리해 저장 공간이 계속 커지지 않게 한다
      const live = new Set(todos.map((t) => t.id))
      setFired([
        ...fired.filter((k) => live.has(k.split("|")[0])),
        ...fresh.map((a) => a.key),
      ])
    }

    check()
    const timer = setInterval(check, CHECK_MS)
    return () => clearInterval(timer)
  }, [setFired])

  async function requestPermission() {
    if (typeof Notification === "undefined") return
    setPermission(await Notification.requestPermission())
  }

  function dismiss(key: string) {
    setAlerts((prev) => prev.filter((a) => a.key !== key))
  }

  return { permission, requestPermission, alerts, dismiss }
}
