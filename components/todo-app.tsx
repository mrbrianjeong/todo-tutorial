"use client"

import * as React from "react"
import { Bell, BellRing, House, Share2, X } from "lucide-react"

import {
  DayView,
  MonthView,
  WeekView,
  YearView,
  type View,
} from "@/components/calendar-views"
import { BackgroundLayer } from "@/components/background"
import { BackgroundPanel } from "@/components/background-panel"
import { DateCalculator } from "@/components/date-calculator"
import { ExternalPanel } from "@/components/external-panel"
import { Postit } from "@/components/postit"
import { ShareDialog } from "@/components/share-dialog"
import { AddTodoInput, TodoItem, inputClass } from "@/components/todo-item"
import { Button } from "@/components/ui/button"
import { DEFAULT_PANEL, useBackground } from "@/hooks/use-background"
import { useExternalSync } from "@/hooks/use-external-sync"
import { useLocalStorage } from "@/hooks/use-local-storage"
import { useNotifications } from "@/hooks/use-notifications"
import {
  addDays,
  addMonths,
  addYears,
  formatDay,
  parseKey,
  todayKey,
  weekDays,
} from "@/lib/date"
import { decodeShare } from "@/lib/share"
import {
  CATEGORIES,
  categoryInfo,
  colorOf,
  sortByDateTime,
  type CategoryId,
  type Todo,
  type TodoActions,
} from "@/lib/todo"
import { cn } from "@/lib/utils"

const TABS: { view: View; label: string }[] = [
  { view: "list", label: "목록" },
  { view: "day", label: "일별" },
  { view: "week", label: "주별" },
  { view: "month", label: "월별" },
  { view: "year", label: "연도별" },
  { view: "calc", label: "날짜 계산기" },
  { view: "external", label: "외부 일정" },
  { view: "background", label: "배경" },
]

type Filter = "all" | "active" | "completed"

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "전체" },
  { value: "active", label: "진행중" },
  { value: "completed", label: "완료" },
]

const CALENDAR_VIEWS: View[] = ["day", "week", "month", "year"]

const noopSubscribe = () => () => {}

function title(view: View, cursor: string) {
  const d = parseKey(cursor)
  if (view === "day") return formatDay(cursor)
  if (view === "week") {
    const days = weekDays(cursor)
    return `${days[0]} ~ ${days[6]}`
  }
  if (view === "month") return `${d.getFullYear()}년 ${d.getMonth() + 1}월`
  return `${d.getFullYear()}년`
}

function shift(view: View, cursor: string, dir: 1 | -1) {
  if (view === "day") return addDays(cursor, dir)
  if (view === "week") return addDays(cursor, 7 * dir)
  if (view === "month") return addMonths(cursor, dir)
  return addYears(cursor, dir)
}

/** 현재 보기에 해당하는 날짜 범위 [from, to]. 전체 보기면 null */
function rangeOf(view: View, cursor: string): [string, string] | null {
  const d = parseKey(cursor)
  if (view === "day") return [cursor, cursor]
  if (view === "week") {
    const days = weekDays(cursor)
    return [days[0], days[6]]
  }
  if (view === "month") {
    const y = d.getFullYear()
    const m = d.getMonth()
    const pad = (n: number) => String(n).padStart(2, "0")
    const last = new Date(y, m + 1, 0).getDate()
    return [`${y}-${pad(m + 1)}-01`, `${y}-${pad(m + 1)}-${pad(last)}`]
  }
  if (view === "year") return [`${d.getFullYear()}-01-01`, `${d.getFullYear()}-12-31`]
  return null
}

// localStorage 지원 여부는 바뀌지 않으므로 구독할 이벤트가 없다
const subscribeNothing = () => () => {}

export function TodoApp() {
  // 서버는 브라우저 기능을 알 수 없으므로 대부분의 경우인 "저장됨"으로 그린다.
  // hydration이 끝난 뒤 실제 브라우저 값으로 다시 그려 불일치 에러를 막는다
  const canSave = React.useSyncExternalStore(
    subscribeNothing,
    () => "localStorage" in window,
    () => true
  )
  const [stored, setTodos] = useLocalStorage<Todo[]>("todos", [])
  const [view, setView] = React.useState<View>("month")
  const [cursorState, setCursor] = React.useState<string | null>(null)
  const [listDate, setListDate] = React.useState<string | null>(null)
  const [openId, setOpenId] = React.useState<string | null>(null)
  const [share, setShare] = React.useState<{ title: string; todos: Todo[] } | null>(null)
  const [sharedClosed, setSharedClosed] = React.useState(false)
  const [filter, setFilter] = React.useState<Filter>("all")
  const [category, setCategory] = React.useState<CategoryId | "all">("all")

  // 서버와 클라이언트의 "오늘"이 다를 수 있으므로 마운트 후에만 그린다
  const mounted = React.useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  )

  const today = mounted ? todayKey() : ""
  const cursor = cursorState ?? today

  // 이전 버전에서 저장된 데이터(날짜·색상이 없는 항목)를 보정한다
  const todos = React.useMemo(
    () =>
      stored.map((t) => ({
        ...t,
        date: t.date || today,
        color: colorOf(t.color).id,
      })),
    [stored, today]
  )

  const byDate = React.useMemo(() => {
    const map = new Map<string, Todo[]>()
    for (const t of todos) map.set(t.date, [...(map.get(t.date) ?? []), t])
    // 시간이 없는 일정이 먼저, 시간이 있는 일정은 시간순 (같으면 추가한 순서 유지)
    for (const list of map.values()) {
      list.sort((a, b) => (a.time ?? "").localeCompare(b.time ?? ""))
    }
    return map
  }, [todos])

  const actions = React.useMemo<TodoActions>(
    () => ({
      add: (text, date, extra) =>
        setTodos((prev) => [
          {
            id: crypto.randomUUID(),
            text,
            done: false,
            date,
            color: "yellow",
            ...extra,
          },
          ...prev,
        ]),
      toggle: (id, done) =>
        setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, done } : t))),
      remove: (id) => setTodos((prev) => prev.filter((t) => t.id !== id)),
      update: (id, patch) =>
        setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t))),
    }),
    [setTodos]
  )

  const notifications = useNotifications(todos)
  const external = useExternalSync(setTodos)
  const background = useBackground()

  // 공유 링크(?share=...)로 들어온 경우
  const shared = React.useMemo(
    () => (mounted ? decodeShare(new URLSearchParams(window.location.search).get("share")) : null),
    [mounted]
  )

  if (!mounted) return null

  function select(key: string, nextView?: View) {
    setCursor(key)
    if (nextView) setView(nextView)
  }

  /** 첫 화면(월별 일정표, 오늘)으로 돌아간다 */
  function goHome() {
    setView("month")
    setCursor(null)
  }

  function openShare() {
    const range = rangeOf(view, cursor)
    const list = range
      ? todos.filter((t) => t.date >= range[0] && t.date <= range[1])
      : todos
    setShare({
      title: range ? title(view, cursor) : "전체 일정",
      todos: sortByDateTime(list),
    })
  }

  function closeShared() {
    setSharedClosed(true)
    window.history.replaceState(null, "", window.location.pathname)
  }

  const openTodo = todos.find((t) => t.id === openId) ?? null
  const open = (t: Todo) => setOpenId(t.id)
  const common = { cursor, today, byDate, actions, select, open }
  const dateForList = listDate ?? today
  // 분류와 상태(전체/진행중/완료) 필터를 함께 적용한다
  const visibleTodos = todos.filter(
    (t) =>
      (category === "all" || categoryInfo(t.category).id === category) &&
      (filter === "all" ? true : filter === "completed" ? t.done : !t.done)
  )
  const completedCount = todos.filter((t) => t.done).length
  const clearCompleted = () => setTodos((prev) => prev.filter((t) => !t.done))
  const categoryCount = (id: CategoryId) =>
    todos.filter((t) => categoryInfo(t.category).id === id).length
  const notifyOn = notifications.permission === "granted"

  return (
    <>
    <BackgroundLayer settings={background.settings} />
    <div className="relative isolate mx-auto flex min-h-svh w-full max-w-4xl flex-col gap-4 p-3 sm:p-6 md:my-4 md:min-h-[calc(100svh-2rem)] md:rounded-3xl">
      {/* 사진 위에 깔리는 내용 영역 배경. 진하기는 배경 설정에서 조절한다. */}
      <div
        aria-hidden
        data-testid="panel-bg"
        className="pointer-events-none absolute inset-0 -z-10 bg-background transition-opacity md:rounded-3xl"
        style={{ opacity: (background.settings.panel ?? DEFAULT_PANEL) / 100 }}
      />
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            aria-label="홈"
            onClick={goHome}
          >
            <House />
            홈
          </Button>
          <h1 className="bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 bg-clip-text text-3xl font-bold tracking-tight text-transparent">
            ✨ Todo
          </h1>
        </div>
        <div className="flex items-center gap-1">
          <label className="hidden items-center gap-1 text-xs text-muted-foreground sm:flex">
            배경
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              className="w-20"
              aria-label="배경 사진 투명도"
              title={`배경 사진 ${background.settings.opacity}%`}
              value={background.settings.opacity}
              onChange={(e) => background.patch({ opacity: Number(e.target.value) })}
            />
          </label>
          {notifications.permission !== "unsupported" && (
            <Button
              size="sm"
              variant="ghost"
              disabled={notifyOn}
              onClick={() => void notifications.requestPermission()}
              title={
                notifications.permission === "denied"
                  ? "브라우저 설정에서 알림을 허용해 주세요"
                  : undefined
              }
            >
              {notifyOn ? <BellRing /> : <Bell />}
              {notifyOn
                ? "알림 켜짐"
                : notifications.permission === "denied"
                  ? "알림 차단됨"
                  : "알림 허용"}
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={openShare}>
            <Share2 />
            공유
          </Button>
        </div>
      </div>

      {notifications.alerts.length > 0 && (
        <ul className="fixed top-4 right-4 z-[70] flex w-72 max-w-[calc(100vw-2rem)] flex-col gap-2" aria-live="assertive">
          {notifications.alerts.map((a) => (
            <li
              key={a.key}
              className="flex items-start gap-2 rounded-2xl border bg-background p-3 shadow-lg"
            >
              <BellRing className="mt-0.5 size-4 shrink-0 text-primary" />
              <button
                type="button"
                className="min-w-0 flex-1 text-left"
                onClick={() => {
                  setOpenId(a.todoId)
                  notifications.dismiss(a.key)
                }}
              >
                <p className="truncate text-sm font-medium">{a.text}</p>
                <p className="text-xs text-muted-foreground">{a.when}</p>
              </button>
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label="알림 닫기"
                onClick={() => notifications.dismiss(a.key)}
              >
                <X />
              </Button>
            </li>
          ))}
        </ul>
      )}

      {shared && !sharedClosed && (
        <section className="flex flex-col gap-2 rounded-2xl border border-primary/50 bg-muted/40 p-4">
          <h2 className="font-semibold">공유받은 일정 {shared.length}개</h2>
          <ul className="flex flex-col gap-1 text-sm">
            {shared.map((e, i) => (
              <li key={i} className={cn("border-l-4 pl-2", colorOf(e.c).bar)}>
                {e.d} {e.m} {e.t}
              </li>
            ))}
          </ul>
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={() => {
                // 오래된 것부터 넣어야 목록 맨 위가 첫 일정이 된다
                for (const e of [...shared].reverse()) {
                  actions.add(e.t, e.d, { color: e.c, time: e.m })
                }
                closeShared()
              }}
            >
              내 일정에 추가
            </Button>
            <Button size="sm" variant="ghost" onClick={closeShared}>
              닫기
            </Button>
          </div>
        </section>
      )}

      <nav
        className="-mx-3 flex gap-1 overflow-x-auto px-3 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
        aria-label="보기 전환"
      >
        {TABS.map((tab) => (
          <Button
            key={tab.view}
            size="sm"
            className="shrink-0"
            variant={view === tab.view ? "default" : "ghost"}
            aria-pressed={view === tab.view}
            onClick={() => setView(tab.view)}
          >
            {tab.label}
          </Button>
        ))}
      </nav>

      {CALENDAR_VIEWS.includes(view) && (
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            aria-label="이전"
            onClick={() => setCursor(shift(view, cursor, -1))}
          >
            ‹
          </Button>
          <Button
            size="sm"
            variant="outline"
            aria-label="다음"
            onClick={() => setCursor(shift(view, cursor, 1))}
          >
            ›
          </Button>
          <Button size="sm" variant="outline" onClick={() => setCursor(today)}>
            오늘
          </Button>
          <span className="ml-2 font-medium">{title(view, cursor)}</span>
        </div>
      )}

      {view === "list" && (
        <div className="flex flex-col gap-3 md:max-w-xl">
          <p className="text-xs text-muted-foreground">
            {canSave
              ? "할 일은 이 브라우저에 저장됩니다"
              : "이 브라우저에서는 할 일이 저장되지 않습니다"}
          </p>
          <AddTodoInput
            onAdd={(text, extra) => {
              actions.add(text, dateForList, extra)
              // 새 항목이 보이도록 필터를 '전체'로 되돌린다
              setFilter("all")
              setCategory("all")
            }}
          >
            <input
              type="date"
              className={`${inputClass} w-auto shrink-0`}
              aria-label="날짜"
              value={dateForList}
              onChange={(e) => e.target.value && setListDate(e.target.value)}
            />
          </AddTodoInput>
          <div className="flex flex-wrap gap-1" role="group" aria-label="분류">
            <Button
              size="sm"
              variant={category === "all" ? "default" : "ghost"}
              aria-pressed={category === "all"}
              onClick={() => setCategory("all")}
            >
              모든 분류 ({todos.length})
            </Button>
            {CATEGORIES.map((c) => (
              <Button
                key={c.id}
                size="sm"
                variant={category === c.id ? "default" : "ghost"}
                aria-pressed={category === c.id}
                onClick={() => setCategory(c.id)}
              >
                {c.emoji} {c.label} ({categoryCount(c.id)})
              </Button>
            ))}
          </div>
          <div className="flex gap-1" role="group" aria-label="필터">
            {FILTERS.map(({ value, label }) => (
              <Button
                key={value}
                size="sm"
                variant={filter === value ? "default" : "ghost"}
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
              >
                {label}
              </Button>
            ))}
          </div>
          {visibleTodos.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              할 일이 없습니다
            </p>
          ) : (
            <ul className="flex flex-col gap-1">
              {visibleTodos.map((t) => (
                <TodoItem key={t.id} todo={t} actions={actions} onOpen={open} showDate />
              ))}
            </ul>
          )}
          {completedCount > 0 && (
            <div className="flex justify-end">
              <Button
                variant="ghost"
                size="sm"
                onClick={clearCompleted}
                className="text-muted-foreground hover:text-destructive"
              >
                완료한 일 지우기 ({completedCount})
              </Button>
            </div>
          )}
        </div>
      )}
      {view === "day" && <DayView {...common} />}
      {view === "week" && <WeekView {...common} />}
      {view === "month" && <MonthView {...common} />}
      {view === "year" && <YearView {...common} />}
      {view === "calc" && (
        <DateCalculator
          today={today}
          onAddEvent={(text, date) => {
            actions.add(text, date)
            select(date, "day")
          }}
        />
      )}
      {view === "external" && <ExternalPanel sync={external} />}
      {view === "background" && <BackgroundPanel bg={background} />}

      {openTodo && (
        <Postit
          todo={openTodo}
          today={today}
          actions={actions}
          onClose={() => setOpenId(null)}
          onShare={(t) => setShare({ title: t.text, todos: [t] })}
        />
      )}
      {share && (
        <ShareDialog
          title={share.title}
          todos={share.todos}
          onClose={() => setShare(null)}
        />
      )}
    </div>
    </>
  )
}
