// 날짜는 로컬 시간 기준 "YYYY-MM-DD" 문자열(키)로 다룬다.

export const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"]

const pad = (n: number) => String(n).padStart(2, "0")

export function toKey(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function parseKey(key: string) {
  const [y, m, d] = key.split("-").map(Number)
  return new Date(y, m - 1, d)
}

export function todayKey() {
  return toKey(new Date())
}

export function addDays(key: string, n: number) {
  const d = parseKey(key)
  d.setDate(d.getDate() + n)
  return toKey(d)
}

export function addMonths(key: string, n: number) {
  const d = parseKey(key)
  const day = d.getDate()
  d.setDate(1)
  d.setMonth(d.getMonth() + n)
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
  d.setDate(Math.min(day, last))
  return toKey(d)
}

export function addYears(key: string, n: number) {
  return addMonths(key, n * 12)
}

export function startOfWeek(key: string) {
  return addDays(key, -parseKey(key).getDay())
}

/** 해당 주(일~토)의 날짜 키 7개 */
export function weekDays(key: string) {
  const start = startOfWeek(key)
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
}

/** 해당 월을 채우는 6주(42일)의 날짜 키 */
export function monthGrid(year: number, month: number) {
  const first = toKey(new Date(year, month, 1))
  const start = startOfWeek(first)
  return Array.from({ length: 42 }, (_, i) => addDays(start, i))
}

/** a부터 b까지 일수 (b가 더 늦으면 양수) */
export function diffDays(a: string, b: string) {
  const ms = Date.UTC(...ymd(b)) - Date.UTC(...ymd(a))
  return Math.round(ms / 86400000)
}

function ymd(key: string): [number, number, number] {
  const [y, m, d] = key.split("-").map(Number)
  return [y, m - 1, d]
}

/** "D-3", "D-Day", "D+2" */
export function dday(date: string, today: string) {
  const n = diffDays(today, date)
  return n === 0 ? "D-Day" : n > 0 ? `D-${n}` : `D+${-n}`
}

export function formatDay(key: string) {
  const d = parseKey(key)
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEKDAYS[d.getDay()]})`
}
