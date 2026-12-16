"use client"

import * as React from "react"
import { RefreshCw, Trash2 } from "lucide-react"

import { ColorPicker } from "@/components/color-picker"
import { inputClass } from "@/components/todo-item"
import { Button } from "@/components/ui/button"
import {
  KIND_LABEL,
  SPORTS_CATEGORIES,
  subLabel,
  type SportsCategory,
  type Subscription,
} from "@/lib/external"
import { colorOf, type ColorId, type ExternalKind } from "@/lib/todo"
import { cn } from "@/lib/utils"
import type { useExternalSync } from "@/hooks/use-external-sync"

type Sync = ReturnType<typeof useExternalSync>

const QUERY_HINT: Record<ExternalKind, string> = {
  celeb: "연예인 이름 (예: 아이유)",
  movie: "",
  navermovie: "",
  netflix: "",
  sports: "팀 이름 (선택, 예: 현대캐피탈)",
}

export function ExternalPanel({ sync }: { sync: Sync }) {
  const { settings, busy, refresh, refreshAll, addSub, removeSub, setUpdateTime } = sync
  const [kind, setKind] = React.useState<ExternalKind>("sports")
  const [query, setQuery] = React.useState("")
  const [category, setCategory] = React.useState<SportsCategory>("kvolleyball")
  const [color, setColor] = React.useState<ColorId>("blue")

  // 종목별 팀 목록. 어느 종목의 목록인지 함께 저장해 로딩 여부를 계산한다.
  const [loaded, setLoaded] = React.useState<{ category: string; teams: string[] } | null>(null)

  // 종목을 고르면 그 종목의 팀 목록을 가져온다
  React.useEffect(() => {
    if (kind !== "sports") return
    let cancelled = false
    fetch(`/api/external/teams?category=${category}`)
      .then((r) => r.json())
      .then((d) => !cancelled && setLoaded({ category, teams: d.teams ?? [] }))
      .catch(() => !cancelled && setLoaded({ category, teams: [] }))
    return () => {
      cancelled = true
    }
  }, [kind, category])

  const teamsLoading = kind === "sports" && loaded?.category !== category
  const teams = loaded?.category === category ? loaded.teams : []

  const needsQuery = kind === "celeb"
  const hasQuery = kind === "celeb" || kind === "sports"

  function submit() {
    const q = query.trim()
    if (needsQuery && !q) return
    const sub: Omit<Subscription, "id"> = {
      kind,
      query: hasQuery ? q : "",
      category: kind === "sports" ? category : undefined,
      color,
    }
    addSub(sub)
    setQuery("")
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3 rounded-2xl border p-4">
        <h2 className="font-semibold">구독 추가</h2>
        <div className="flex flex-wrap gap-2">
          <select
            className={cn(inputClass, "w-auto")}
            aria-label="종류"
            value={kind}
            onChange={(e) => setKind(e.target.value as ExternalKind)}
          >
            {(Object.keys(KIND_LABEL) as ExternalKind[]).map((k) => (
              <option key={k} value={k}>
                {KIND_LABEL[k]}
              </option>
            ))}
          </select>
          {kind === "sports" && (
            <select
              className={cn(inputClass, "w-auto")}
              aria-label="종목"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value as SportsCategory)
                setQuery("")
              }}
            >
              {SPORTS_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          )}
          {kind === "sports" && teams.length > 0 && (
            <select
              className={cn(inputClass, "min-w-48 flex-1")}
              aria-label="팀"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            >
              <option value="">전체 팀 ({teams.length})</option>
              {teams.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          )}
          {kind === "sports" && teamsLoading && (
            <span className="self-center text-sm text-muted-foreground">팀 목록 불러오는 중…</span>
          )}
          {hasQuery && !(kind === "sports" && (teams.length > 0 || teamsLoading)) && (
            <input
              className={cn(inputClass, "min-w-48 flex-1")}
              placeholder={QUERY_HINT[kind]}
              aria-label="검색어"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.nativeEvent.isComposing) submit()
              }}
            />
          )}
        </div>
        <div className="flex items-center gap-3">
          <ColorPicker value={color} onChange={setColor} />
          <Button size="sm" onClick={submit} disabled={needsQuery && !query.trim()}>
            추가
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          오늘부터 90일 이내 일정을 가져옵니다. 스포츠는 팀 이름을 비워 두면 해당 종목의 모든 경기를 가져옵니다.
        </p>
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border p-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-semibold">자동 업데이트</h2>
          <label className="flex items-center gap-2 text-sm">
            매일
            <input
              type="time"
              className={cn(inputClass, "w-auto")}
              aria-label="자동 업데이트 시각"
              value={settings.updateTime}
              onChange={(e) => e.target.value && setUpdateTime(e.target.value)}
            />
            에 갱신
          </label>
          <Button
            size="sm"
            variant="outline"
            onClick={() => void refreshAll()}
            disabled={settings.subs.length === 0 || busy.length > 0}
          >
            지금 모두 갱신
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          앱(브라우저 탭)이 열려 있을 때 설정한 시각에 실행됩니다. 시각이 지난 뒤에 앱을 열면 그날 첫 실행 때 바로 갱신합니다.
        </p>

        {settings.subs.length === 0 ? (
          <p className="text-sm text-muted-foreground">구독 중인 외부 일정이 없습니다.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {settings.subs.map((sub) => {
              const st = settings.status[sub.id]
              const loading = busy.includes(sub.id)
              return (
                <li
                  key={sub.id}
                  className={cn("flex items-center gap-2 border-l-4 py-1 pl-3", colorOf(sub.color).bar)}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{subLabel(sub)}</p>
                    <p className={cn("text-xs", st?.error ? "text-destructive" : "text-muted-foreground")}>
                      {loading
                        ? "가져오는 중…"
                        : st
                          ? st.error
                            ? `실패: ${st.error}`
                            : `${st.count}건 · ${new Date(st.at).toLocaleString("ko-KR")}`
                          : "아직 가져오지 않음"}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="새로고침"
                    disabled={loading}
                    onClick={() => void refresh(sub)}
                  >
                    <RefreshCw className={cn(loading && "animate-spin")} />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="구독 삭제"
                    onClick={() => removeSub(sub.id)}
                  >
                    <Trash2 />
                  </Button>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
