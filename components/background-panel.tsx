"use client"

import * as React from "react"

import { inputClass } from "@/components/todo-item"
import { Button } from "@/components/ui/button"
import { DEFAULT_PANEL, type BgFit } from "@/hooks/use-background"
import type { useBackground } from "@/hooks/use-background"
import { cn } from "@/lib/utils"

type Bg = ReturnType<typeof useBackground>

export function BackgroundPanel({ bg }: { bg: Bg }) {
  const { settings, busy, error, search, patch } = bg
  const [query, setQuery] = React.useState(settings.query)

  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col gap-3 rounded-2xl border bg-background/80 p-4">
        <h2 className="font-semibold">배경 사진 검색</h2>
        <div className="flex gap-2">
          <input
            className={inputClass}
            aria-label="검색어"
            placeholder="연예인 이름 (예: 리센느)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) void search(query)
            }}
          />
          <Button onClick={() => void search(query)} disabled={busy || !query.trim()}>
            {busy ? "가져오는 중…" : "50장 가져오기"}
          </Button>
        </div>
        <div>
          <Button size="sm" variant="outline" onClick={() => void bg.loadLocal()} disabled={busy}>
            저장된 사진 불러오기
          </Button>
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <p className="text-xs text-muted-foreground">
          검색한 사진은 링크로만 불러옵니다. 저장된 사진은 public/backgrounds 폴더에서 읽습니다. 개인용으로만 쓰세요.
        </p>
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border bg-background/80 p-4">
        <h2 className="font-semibold">표시 설정</h2>
        <label className="flex items-center gap-3 text-sm">
          투명도
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            className="flex-1"
            aria-label="투명도"
            value={settings.opacity}
            onChange={(e) => patch({ opacity: Number(e.target.value) })}
          />
          <span className="w-10 text-right tabular-nums">{settings.opacity}%</span>
          <Button size="xs" variant="outline" onClick={() => patch({ opacity: 60 })}>
            기본(60%)
          </Button>
        </label>
        <label className="flex items-center gap-3 text-sm">
          내용 영역 배경
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            className="flex-1"
            aria-label="내용 영역 배경 농도"
            value={settings.panel ?? DEFAULT_PANEL}
            onChange={(e) => patch({ panel: Number(e.target.value) })}
          />
          <span className="w-10 text-right tabular-nums">
            {settings.panel ?? DEFAULT_PANEL}%
          </span>
          <Button size="xs" variant="outline" onClick={() => patch({ panel: DEFAULT_PANEL })}>
            기본({DEFAULT_PANEL}%)
          </Button>
        </label>
        <p className="text-xs text-muted-foreground">
          사진을 더 또렷하게 보려면 &quot;내용 영역 배경&quot;을 낮추세요. 0%면 글씨 뒤에 막이 없습니다.
        </p>
        <label className="flex items-center gap-3 text-sm">
          크기 맞춤
          <select
            className={cn(inputClass, "w-auto")}
            aria-label="크기 맞춤"
            value={settings.fit ?? "auto"}
            onChange={(e) => patch({ fit: e.target.value as BgFit })}
          >
            <option value="auto">자동 (창 모양에 맞춤)</option>
            <option value="cover">화면 채우기 (잘릴 수 있음)</option>
            <option value="contain">사진 전체 보기</option>
          </select>
        </label>
        <div className="flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={settings.enabled}
              onChange={(e) => patch({ enabled: e.target.checked })}
            />
            배경 사진 보이기
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={settings.rotate}
              onChange={(e) => patch({ rotate: e.target.checked })}
            />
            30초마다 무작위로 바꾸기
          </label>
        </div>
      </section>

      {settings.images.length > 0 && (
        <section className="flex flex-col gap-2 rounded-2xl border bg-background/80 p-4">
          <h2 className="font-semibold">
            “{settings.query}” 사진 {settings.images.length}장
          </h2>
          <p className="text-xs text-muted-foreground">
            사진을 누르면 그 사진으로 고정합니다.
          </p>
          <ul className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8">
            {settings.images.map((img, i) => (
              <li key={`${img.url}-${i}`}>
                <button
                  type="button"
                  aria-label={`${i + 1}번 사진으로 고정`}
                  onClick={() => patch({ pinned: i, rotate: false, enabled: true })}
                  className={cn(
                    "block aspect-square w-full overflow-hidden rounded-lg border-2 border-transparent",
                    !settings.rotate && settings.pinned === i && "border-primary"
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.thumb}
                    alt=""
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="size-full object-cover"
                  />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
