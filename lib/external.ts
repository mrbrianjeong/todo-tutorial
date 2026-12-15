import type { ColorId, ExternalKind } from "@/lib/todo"

export type SportsCategory =
  | "kbaseball"
  | "wbaseball"
  | "kfootball"
  | "wfootball"
  | "kbasketball"
  | "wbasketball"
  | "kvolleyball"
  | "golf"
  | "winter"

export const SPORTS_CATEGORIES: { id: SportsCategory; label: string; emoji: string }[] = [
  { id: "kbaseball", label: "야구(국내)", emoji: "⚾" },
  { id: "wbaseball", label: "야구(해외)", emoji: "⚾" },
  { id: "kfootball", label: "축구(국내)", emoji: "⚽" },
  { id: "wfootball", label: "축구(해외)", emoji: "⚽" },
  { id: "kbasketball", label: "농구(국내)", emoji: "🏀" },
  { id: "wbasketball", label: "농구(해외·NBA)", emoji: "🏀" },
  { id: "kvolleyball", label: "배구", emoji: "🏐" },
  { id: "golf", label: "골프", emoji: "⛳" },
  { id: "winter", label: "겨울 스포츠", emoji: "⛷️" },
]

export const KIND_LABEL: Record<ExternalKind, string> = {
  celeb: "연예인 공연·팬미팅",
  movie: "영화 개봉 (TMDB)",
  navermovie: "영화 상영·개봉예정 (네이버)",
  netflix: "넷플릭스 개봉",
  sports: "스포츠 경기",
}

export type Subscription = {
  id: string
  kind: ExternalKind
  /** 연예인 이름 / 팀 이름(스포츠). 영화·넷플릭스는 비워 둔다. */
  query: string
  category?: SportsCategory
  color: ColorId
}

export type SubStatus = { at: string; count: number; error?: string }

export type ExternalSettings = {
  subs: Subscription[]
  /** 매일 자동 갱신할 시각 "HH:mm" */
  updateTime: string
  /** 마지막으로 자동 갱신한 날짜 "YYYY-MM-DD" */
  lastRun: string
  status: Record<string, SubStatus>
  /** 첫 실행 때 기본 구독을 넣었는지 */
  seeded?: boolean
}

export const DEFAULT_EXTERNAL: ExternalSettings = {
  subs: [],
  updateTime: "09:00",
  lastRun: "",
  status: {},
}

/** API 라우트가 돌려주는 외부 일정 */
export type ExternalEvent = {
  extId: string
  title: string
  date: string
  time?: string
}

export function subLabel(sub: Subscription) {
  if (sub.kind === "sports") {
    const cat = SPORTS_CATEGORIES.find((c) => c.id === sub.category)
    return `${cat?.label ?? "스포츠"}${sub.query ? ` · ${sub.query}` : ""}`
  }
  return sub.query ? `${KIND_LABEL[sub.kind]} · ${sub.query}` : KIND_LABEL[sub.kind]
}
