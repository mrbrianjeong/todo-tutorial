import { COLORS, type ColorId, type Todo } from "@/lib/todo"

/** 공유 링크에 담는 최소 정보 */
export type SharedEvent = { t: string; d: string; m?: string; c: ColorId }

/** URL 길이 제한 때문에 한 번에 공유할 수 있는 최대 개수 */
export const MAX_SHARE = 40

function toBase64Url(s: string) {
  const bytes = new TextEncoder().encode(s)
  let bin = ""
  bytes.forEach((b) => (bin += String.fromCharCode(b)))
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

function fromBase64Url(s: string) {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"))
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
}

export function encodeShare(todos: Todo[]) {
  const events: SharedEvent[] = todos.slice(0, MAX_SHARE).map((t) => ({
    t: t.text,
    d: t.date,
    ...(t.time ? { m: t.time } : {}),
    c: t.color,
  }))
  return toBase64Url(JSON.stringify(events))
}

/** 잘못된 값이면 null */
export function decodeShare(raw: string | null): SharedEvent[] | null {
  if (!raw) return null
  try {
    const data = JSON.parse(fromBase64Url(raw))
    if (!Array.isArray(data)) return null
    const ids = COLORS.map((c) => c.id) as string[]
    return data
      .filter(
        (e) =>
          e &&
          typeof e.t === "string" &&
          typeof e.d === "string" &&
          /^\d{4}-\d{2}-\d{2}$/.test(e.d)
      )
      .map((e) => ({
        t: e.t.slice(0, 200),
        d: e.d,
        m: typeof e.m === "string" && /^\d{2}:\d{2}$/.test(e.m) ? e.m : undefined,
        c: ids.includes(e.c) ? e.c : "yellow",
      }))
  } catch {
    return null
  }
}

export function shareUrl(todos: Todo[]) {
  return `${window.location.origin}/?share=${encodeShare(todos)}`
}

/** 카카오톡 텍스트(200자 제한)에 쓰는 요약 */
export function shareSummary(title: string, todos: Todo[]) {
  const lines = todos
    .slice(0, 10)
    .map((t) => `${t.date.slice(5)}${t.time ? ` ${t.time}` : ""} ${t.text}`)
  const more = todos.length > 10 ? `\n…외 ${todos.length - 10}건` : ""
  return `${title}\n${lines.join("\n")}${more}`.slice(0, 200)
}
