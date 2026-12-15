"use client"

import * as React from "react"
import { StickyNote, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { ColorPicker } from "@/components/color-picker"
import { cn } from "@/lib/utils"
import {
  CATEGORIES,
  categoryInfo,
  colorOf,
  type CategoryId,
  type ColorId,
  type Todo,
  type TodoActions,
  type TodoExtra,
} from "@/lib/todo"

export const inputClass =
  "h-9 w-full min-w-0 rounded-4xl border border-input bg-input/30 px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"

export function TodoItem({
  todo,
  actions,
  onOpen,
  showDate = false,
}: {
  todo: Todo
  actions: TodoActions
  /** 포스트잇 상세 보기 */
  onOpen: (todo: Todo) => void
  showDate?: boolean
}) {
  const [editing, setEditing] = React.useState(false)

  function save(value: string) {
    const text = value.trim()
    if (text) actions.update(todo.id, { text })
    setEditing(false)
  }

  return (
    <li className={cn("flex items-center gap-3 border-l-4 py-1 pl-2", colorOf(todo.color).bar)}>
      <Checkbox
        checked={todo.done}
        onCheckedChange={(v) => actions.toggle(todo.id, v === true)}
        aria-label="완료"
      />
      {editing ? (
        <input
          className={inputClass}
          aria-label="할 일 수정"
          autoFocus
          defaultValue={todo.text}
          onBlur={(e) => save(e.target.value)}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return
            if (e.key === "Enter") e.currentTarget.blur()
            if (e.key === "Escape") setEditing(false)
          }}
        />
      ) : (
        <span
          data-slot="todo-text"
          className={cn(
            "min-w-0 flex-1 cursor-text break-words select-none",
            todo.done && "text-muted-foreground line-through"
          )}
          onDoubleClick={() => setEditing(true)}
        >
          {todo.text}
        </span>
      )}
      {!editing && <CategoryBadge category={todo.category} />}
      {!editing && (showDate || todo.time) && (
        <span className="shrink-0 text-xs text-muted-foreground">
          {showDate && todo.date} {todo.time}
        </span>
      )}
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="상세 보기"
        onClick={() => onOpen(todo)}
      >
        <StickyNote />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="삭제"
        onClick={() => actions.remove(todo.id)}
      >
        <Trash2 />
      </Button>
    </li>
  )
}

/** 분류 표시 (예: 🎬 영화) */
export function CategoryBadge({ category }: { category?: CategoryId }) {
  const c = categoryInfo(category)
  return (
    <span
      data-slot="category-badge"
      className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] whitespace-nowrap text-muted-foreground"
    >
      {c.emoji} {c.label}
    </span>
  )
}

/** Enter로 추가하는 입력창. 한글 조합 중 Enter는 무시한다. */
export function AddTodoInput({
  onAdd,
  children,
}: {
  onAdd: (text: string, extra: TodoExtra) => void
  children?: React.ReactNode
}) {
  const [draft, setDraft] = React.useState("")
  const [color, setColor] = React.useState<ColorId>("yellow")
  const [time, setTime] = React.useState("")
  const [category, setCategory] = React.useState<CategoryId>("mine")

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        <input
          className={inputClass}
          placeholder="할 일을 입력하고 Enter를 누르세요"
          aria-label="새 할 일"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || e.nativeEvent.isComposing) return
            const text = draft.trim()
            if (!text) return
            onAdd(text, { color, time: time || undefined, category })
            setDraft("")
          }}
        />
        {children}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <select
          aria-label="분류"
          className={cn(inputClass, "h-7 w-auto text-xs")}
          value={category}
          onChange={(e) => setCategory(e.target.value as CategoryId)}
        >
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.emoji} {c.label}
            </option>
          ))}
        </select>
        <ColorPicker value={color} onChange={setColor} size="sm" />
        <input
          type="time"
          aria-label="시간 (선택)"
          className={cn(inputClass, "h-7 w-auto text-xs")}
          value={time}
          onChange={(e) => setTime(e.target.value)}
        />
      </div>
    </div>
  )
}
