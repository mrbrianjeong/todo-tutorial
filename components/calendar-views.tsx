"use client"

import { AddTodoInput, TodoItem } from "@/components/todo-item"
import {
  WEEKDAYS,
  formatDay,
  monthGrid,
  parseKey,
  toKey,
  weekDays,
} from "@/lib/date"
import { colorOf, type Todo, type TodoActions } from "@/lib/todo"
import { cn } from "@/lib/utils"

export type View =
  | "list"
  | "day"
  | "week"
  | "month"
  | "year"
  | "calc"
  | "external"
  | "background"

type ByDate = Map<string, Todo[]>

type CommonProps = {
  cursor: string
  today: string
  byDate: ByDate
  actions: TodoActions
  /** 날짜를 선택한다. view를 주면 그 보기로 이동한다. */
  select: (key: string, view?: View) => void
  /** 일정을 포스트잇으로 연다 */
  open: (todo: Todo) => void
}

/** 달력 칸 안에 들어가는 한 줄짜리 일정. 누르면 포스트잇이 열린다. */
function Chip({ todo, open }: { todo: Todo; open: (t: Todo) => void }) {
  return (
    <button
      type="button"
      onClick={() => open(todo)}
      title={todo.text}
      className={cn(
        "block h-2 w-2 rounded-full sm:h-auto sm:w-full sm:truncate sm:rounded-sm sm:border-l-4 sm:px-1 sm:text-left sm:text-[11px] sm:hover:brightness-95",
        colorOf(todo.color).dot,
        "sm:bg-transparent",
        colorOf(todo.color).note,
        colorOf(todo.color).bar,
        todo.done && "text-muted-foreground line-through"
      )}
    >
      <span className="hidden sm:inline">
        {todo.time && <span className="mr-1 opacity-70">{todo.time}</span>}
        {todo.text}
      </span>
    </button>
  )
}

/** 선택한 하루의 Todo 목록 + 추가 입력창 */
export function DayPanel({
  date,
  byDate,
  actions,
  open,
}: Pick<CommonProps, "byDate" | "actions" | "open"> & { date: string }) {
  const todos = byDate.get(date) ?? []
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">{formatDay(date)}</h2>
      <AddTodoInput onAdd={(text, extra) => actions.add(text, date, extra)} />
      {todos.length === 0 ? (
        <p className="text-sm text-muted-foreground">할 일이 없습니다.</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {todos.map((t) => (
            <TodoItem key={t.id} todo={t} actions={actions} onOpen={open} />
          ))}
        </ul>
      )}
    </section>
  )
}

export function DayView(props: CommonProps) {
  return (
    <DayPanel
      date={props.cursor}
      byDate={props.byDate}
      actions={props.actions}
      open={props.open}
    />
  )
}

export function WeekView(props: CommonProps) {
  const { cursor, today, byDate, actions, select, open } = props
  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-2 md:grid-cols-7">
        {weekDays(cursor).map((key) => {
          const d = parseKey(key)
          const todos = byDate.get(key) ?? []
          return (
            <div
              key={key}
              className={cn(
                "flex min-h-32 flex-col gap-1 rounded-2xl border p-2",
                key === cursor && "border-ring bg-muted/50"
              )}
            >
              <button
                type="button"
                onClick={() => select(key)}
                className={cn(
                  "text-left text-sm font-medium hover:underline",
                  key === today && "text-primary"
                )}
              >
                {d.getMonth() + 1}/{d.getDate()} ({WEEKDAYS[d.getDay()]})
              </button>
              <div className="flex flex-col gap-0.5">
                {todos.map((t) => (
                  <Chip key={t.id} todo={t} open={open} />
                ))}
              </div>
            </div>
          )
        })}
      </div>
      <DayPanel date={cursor} byDate={byDate} actions={actions} open={open} />
    </div>
  )
}

export function MonthView(props: CommonProps) {
  const { cursor, today, byDate, actions, select, open } = props
  const month = parseKey(cursor).getMonth()
  const year = parseKey(cursor).getFullYear()
  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-7 gap-1">
        {WEEKDAYS.map((w) => (
          <div
            key={w}
            className="py-1 text-center text-xs text-muted-foreground"
          >
            {w}
          </div>
        ))}
        {monthGrid(year, month).map((key) => {
          const d = parseKey(key)
          const todos = byDate.get(key) ?? []
          return (
            <div
              key={key}
              className={cn(
                "flex min-h-14 flex-col gap-0.5 overflow-hidden rounded-xl border p-0.5 sm:min-h-24 sm:p-1",
                d.getMonth() !== month && "opacity-40",
                key === cursor && "border-ring bg-muted/50",
                key === today && "border-primary"
              )}
            >
              <button
                type="button"
                onClick={() => select(key)}
                className="self-start rounded px-1 text-xs font-medium hover:bg-muted"
              >
                {d.getDate()}
              </button>
              {todos.slice(0, 3).map((t) => (
                <Chip key={t.id} todo={t} open={open} />
              ))}
              {todos.length > 3 && (
                <button
                  type="button"
                  onClick={() => select(key)}
                  className="self-start px-1 text-[11px] text-muted-foreground hover:underline"
                >
                  +{todos.length - 3}개 더
                </button>
              )}
            </div>
          )
        })}
      </div>
      <DayPanel date={cursor} byDate={byDate} actions={actions} open={open} />
    </div>
  )
}

export function YearView(props: CommonProps) {
  const { cursor, today, byDate, select } = props
  const year = parseKey(cursor).getFullYear()
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: 12 }, (_, month) => (
        <div key={month} className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => select(toKey(new Date(year, month, 1)), "month")}
            className="text-left text-sm font-semibold hover:underline"
          >
            {month + 1}월
          </button>
          <div className="grid grid-cols-7 text-center text-[10px]">
            {WEEKDAYS.map((w) => (
              <span key={w} className="text-muted-foreground">
                {w}
              </span>
            ))}
            {monthGrid(year, month).map((key) => {
              const d = parseKey(key)
              if (d.getMonth() !== month) return <span key={key} />
              const todos = byDate.get(key) ?? []
              const first = todos[0]
              return (
                <button
                  type="button"
                  key={key}
                  title={todos.length ? `${todos.length}개` : undefined}
                  onClick={() => select(key, "day")}
                  className={cn(
                    "rounded-full py-0.5 hover:bg-muted",
                    first && cn("font-bold", colorOf(first.color).note),
                    key === today && "ring-1 ring-primary"
                  )}
                >
                  {d.getDate()}
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
