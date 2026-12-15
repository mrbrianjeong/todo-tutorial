"use client"

import * as React from "react"
import { Share2, Trash2, X } from "lucide-react"

import { ColorPicker } from "@/components/color-picker"
import { inputClass } from "@/components/todo-item"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { dday, formatDay } from "@/lib/date"
import {
  CATEGORIES,
  NOTIFY_OPTIONS,
  colorOf,
  type CategoryId,
  type Todo,
  type TodoActions,
} from "@/lib/todo"
import { cn } from "@/lib/utils"

/** 일정을 포스트잇처럼 한 장으로 보여 주고 바로 고칠 수 있는 창 */
export function Postit({
  todo,
  today,
  actions,
  onClose,
  onShare,
}: {
  todo: Todo
  today: string
  actions: TodoActions
  onClose: () => void
  onShare: (todo: Todo) => void
}) {
  React.useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])

  const color = colorOf(todo.color)
  const update = (patch: Partial<Todo>) => actions.update(todo.id, patch)
  const notifyValue = todo.notify === undefined ? "" : String(todo.notify)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="일정 상세"
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "flex w-full max-w-sm -rotate-1 flex-col gap-3 rounded-sm p-5 shadow-2xl",
          color.note
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full bg-black/10 px-2 py-0.5 text-xs font-semibold dark:bg-white/15">
            {dday(todo.date, today)}
          </span>
          <div className="flex items-center">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="이 일정 공유"
              onClick={() => onShare(todo)}
            >
              <Share2 />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="삭제"
              onClick={() => {
                actions.remove(todo.id)
                onClose()
              }}
            >
              <Trash2 />
            </Button>
            <Button variant="ghost" size="icon-sm" aria-label="닫기" onClick={onClose}>
              <X />
            </Button>
          </div>
        </div>

        <div className="flex items-start gap-2">
          <Checkbox
            className="mt-2"
            checked={todo.done}
            onCheckedChange={(v) => update({ done: v === true })}
            aria-label="완료"
          />
          <textarea
            aria-label="제목"
            rows={2}
            value={todo.text}
            onChange={(e) => update({ text: e.target.value })}
            className={cn(
              "w-full resize-none bg-transparent text-xl leading-snug font-semibold outline-none",
              todo.done && "text-muted-foreground line-through"
            )}
          />
        </div>

        <p className="text-sm text-muted-foreground">{formatDay(todo.date)}</p>

        <div className="grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1 text-xs">
            날짜
            <input
              type="date"
              className={inputClass}
              value={todo.date}
              onChange={(e) => e.target.value && update({ date: e.target.value })}
            />
          </label>
          <label className="flex flex-col gap-1 text-xs">
            시간
            <input
              type="time"
              className={inputClass}
              value={todo.time ?? ""}
              onChange={(e) => update({ time: e.target.value || undefined })}
            />
          </label>
        </div>

        <label className="flex flex-col gap-1 text-xs">
          분류
          <select
            className={inputClass}
            value={todo.category ?? "mine"}
            onChange={(e) => update({ category: e.target.value as CategoryId })}
          >
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.emoji} {c.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs">
          알림
          <select
            className={inputClass}
            value={notifyValue}
            onChange={(e) =>
              update({ notify: e.target.value === "" ? undefined : Number(e.target.value) })
            }
          >
            {NOTIFY_OPTIONS.map((o) => (
              <option key={o.label} value={o.value === undefined ? "" : String(o.value)}>
                {o.label}
              </option>
            ))}
          </select>
          {todo.notify !== undefined && !todo.time && (
            <span className="text-muted-foreground">시간이 없으면 오전 9시 기준으로 알립니다.</span>
          )}
        </label>

        <label className="flex flex-col gap-1 text-xs">
          메모
          <textarea
            rows={4}
            value={todo.memo ?? ""}
            onChange={(e) => update({ memo: e.target.value || undefined })}
            placeholder="메모를 적어 두세요"
            className="w-full resize-none rounded-xl border border-input bg-background/50 p-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
          />
        </label>

        <ColorPicker value={todo.color} onChange={(c) => update({ color: c })} />
      </div>
    </div>
  )
}
