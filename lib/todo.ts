export const COLORS = [
  { id: "yellow", label: "노랑", dot: "bg-yellow-400", note: "bg-yellow-100 dark:bg-yellow-900/60", bar: "border-l-yellow-400" },
  { id: "pink", label: "분홍", dot: "bg-pink-400", note: "bg-pink-100 dark:bg-pink-900/60", bar: "border-l-pink-400" },
  { id: "red", label: "빨강", dot: "bg-red-400", note: "bg-red-100 dark:bg-red-900/60", bar: "border-l-red-400" },
  { id: "orange", label: "주황", dot: "bg-orange-400", note: "bg-orange-100 dark:bg-orange-900/60", bar: "border-l-orange-400" },
  { id: "green", label: "초록", dot: "bg-green-500", note: "bg-green-100 dark:bg-green-900/60", bar: "border-l-green-500" },
  { id: "blue", label: "파랑", dot: "bg-blue-400", note: "bg-blue-100 dark:bg-blue-900/60", bar: "border-l-blue-400" },
  { id: "purple", label: "보라", dot: "bg-purple-400", note: "bg-purple-100 dark:bg-purple-900/60", bar: "border-l-purple-400" },
  { id: "gray", label: "회색", dot: "bg-gray-400", note: "bg-gray-100 dark:bg-gray-800/80", bar: "border-l-gray-400" },
] as const

export type ColorId = (typeof COLORS)[number]["id"]

export function colorOf(id: string | undefined) {
  return COLORS.find((c) => c.id === id) ?? COLORS[0]
}

/** 일정의 분류: 내가 직접 하는 일인지, 영화·스포츠 같은 외부 일정인지 */
export const CATEGORIES = [
  { id: "mine", label: "내 일정", emoji: "✅" },
  { id: "movie", label: "영화", emoji: "🎬" },
  { id: "netflix", label: "넷플릭스", emoji: "📺" },
  { id: "sports", label: "스포츠", emoji: "🏟️" },
  { id: "celeb", label: "공연·연예인", emoji: "🎤" },
] as const

export type CategoryId = (typeof CATEGORIES)[number]["id"]

export function categoryInfo(id: string | undefined) {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0]
}

export type ExternalKind = "celeb" | "movie" | "navermovie" | "netflix" | "sports"

export type Todo = {
  id: string
  text: string
  done: boolean
  /** "YYYY-MM-DD" */
  date: string
  /** "HH:mm" (없으면 종일) */
  time?: string
  color: ColorId
  /** 분류. 없으면(예전 데이터) 내 일정으로 본다 */
  category?: CategoryId
  memo?: string
  /** 일정 몇 분 전에 알릴지. undefined면 알림 없음 */
  notify?: number
  /** 외부 일정에서 가져온 항목이면 구독 id */
  subId?: string
}

/** 외부 일정 종류에 해당하는 분류 */
export const KIND_CATEGORY: Record<ExternalKind, CategoryId> = {
  celeb: "celeb",
  movie: "movie",
  navermovie: "movie",
  netflix: "netflix",
  sports: "sports",
}

export type TodoExtra = Partial<Omit<Todo, "id" | "text" | "date">>

export type TodoActions = {
  add: (text: string, date: string, extra?: TodoExtra) => void
  toggle: (id: string, done: boolean) => void
  remove: (id: string) => void
  update: (id: string, patch: Partial<Todo>) => void
}

export const NOTIFY_OPTIONS = [
  { value: undefined, label: "알림 없음" },
  { value: 0, label: "정각" },
  { value: 10, label: "10분 전" },
  { value: 60, label: "1시간 전" },
  { value: 1440, label: "1일 전" },
] as const

/** 시간이 없는 일정은 오전 9시에 알린다. */
export const DEFAULT_ALERT_TIME = "09:00"

/** 날짜순(같은 날은 시간순)으로 정렬한 복사본 */
export function sortByDateTime(todos: Todo[]) {
  return [...todos].sort((a, b) =>
    `${a.date} ${a.time ?? "00:00"}`.localeCompare(
      `${b.date} ${b.time ?? "00:00"}`
    )
  )
}
