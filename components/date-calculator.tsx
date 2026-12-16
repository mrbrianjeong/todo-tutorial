"use client"

import * as React from "react"

import { inputClass } from "@/components/todo-item"
import { Button } from "@/components/ui/button"
import {
  WEEKDAYS,
  addDays,
  addMonths,
  addYears,
  dday,
  diffDays,
  parseKey,
} from "@/lib/date"

type Unit = "day" | "week" | "month" | "year"

function withWeekday(key: string) {
  return `${key} (${WEEKDAYS[parseKey(key).getDay()]})`
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl border p-4">
      <h2 className="font-semibold">{title}</h2>
      {children}
    </section>
  )
}

/** 날짜 계산기: D-day, 날짜 더하기/빼기, 두 날짜 사이 일수. 결과를 일정으로 추가할 수 있다. */
export function DateCalculator({
  today,
  onAddEvent,
}: {
  today: string
  onAddEvent: (text: string, date: string) => void
}) {
  // D-day
  const [target, setTarget] = React.useState(today)
  const [label, setLabel] = React.useState("")

  // 더하기/빼기
  const [base, setBase] = React.useState(today)
  const [amount, setAmount] = React.useState(100)
  const [unit, setUnit] = React.useState<Unit>("day")
  const [sign, setSign] = React.useState<1 | -1>(1)

  // 두 날짜 사이
  const [from, setFrom] = React.useState(today)
  const [to, setTo] = React.useState(today)

  const n = sign * (Number.isFinite(amount) ? amount : 0)
  const result =
    unit === "day"
      ? addDays(base, n)
      : unit === "week"
        ? addDays(base, n * 7)
        : unit === "month"
          ? addMonths(base, n)
          : addYears(base, n)
  const unitLabel = { day: "일", week: "주", month: "개월", year: "년" }[unit]

  const gap = diffDays(from, to)

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card title="D-day 계산">
        <input
          type="date"
          className={inputClass}
          aria-label="목표 날짜"
          value={target}
          onChange={(e) => e.target.value && setTarget(e.target.value)}
        />
        <p className="text-2xl font-bold">{dday(target, today)}</p>
        <p className="text-sm text-muted-foreground">
          {withWeekday(target)} · 오늘({withWeekday(today)})부터{" "}
          {Math.abs(diffDays(today, target))}일 {diffDays(today, target) >= 0 ? "남음" : "지남"}
        </p>
        <input
          className={inputClass}
          placeholder="일정 이름 (예: 시험)"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
        />
        <Button
          size="sm"
          onClick={() => onAddEvent(label.trim() || "D-day", target)}
        >
          일정으로 추가
        </Button>
      </Card>

      <Card title="날짜 더하기 / 빼기">
        <input
          type="date"
          className={inputClass}
          aria-label="기준 날짜"
          value={base}
          onChange={(e) => e.target.value && setBase(e.target.value)}
        />
        <div className="flex gap-2">
          <input
            type="number"
            min={0}
            className={inputClass}
            aria-label="숫자"
            value={amount}
            onChange={(e) => setAmount(Math.max(0, Number(e.target.value)))}
          />
          <select
            className={inputClass}
            aria-label="단위"
            value={unit}
            onChange={(e) => setUnit(e.target.value as Unit)}
          >
            <option value="day">일</option>
            <option value="week">주</option>
            <option value="month">개월</option>
            <option value="year">년</option>
          </select>
          <select
            className={inputClass}
            aria-label="전후"
            value={sign}
            onChange={(e) => setSign(Number(e.target.value) as 1 | -1)}
          >
            <option value={1}>후</option>
            <option value={-1}>전</option>
          </select>
        </div>
        <p className="text-lg font-bold">{withWeekday(result)}</p>
        <p className="text-sm text-muted-foreground">
          {withWeekday(base)}에서 {amount}
          {unitLabel} {sign === 1 ? "후" : "전"}
        </p>
        <Button
          size="sm"
          onClick={() => onAddEvent(`${amount}${unitLabel} ${sign === 1 ? "후" : "전"}`, result)}
        >
          일정으로 추가
        </Button>
      </Card>

      <Card title="두 날짜 사이">
        <div className="flex gap-2">
          <input
            type="date"
            className={inputClass}
            aria-label="시작 날짜"
            value={from}
            onChange={(e) => e.target.value && setFrom(e.target.value)}
          />
          <input
            type="date"
            className={inputClass}
            aria-label="끝 날짜"
            value={to}
            onChange={(e) => e.target.value && setTo(e.target.value)}
          />
        </div>
        <p className="text-2xl font-bold">{Math.abs(gap)}일</p>
        <p className="text-sm text-muted-foreground">
          시작·끝 날짜를 포함하면 {Math.abs(gap) + 1}일 · {Math.floor(Math.abs(gap) / 7)}주{" "}
          {Math.abs(gap) % 7}일
        </p>
      </Card>
    </div>
  )
}
