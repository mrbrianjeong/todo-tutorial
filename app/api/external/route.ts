import { NextResponse, type NextRequest } from "next/server"

import { getJson, getText } from "@/lib/server-fetch"
import { SPORTS_CATEGORIES, type ExternalEvent } from "@/lib/external"

export const dynamic = "force-dynamic"

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

class ConfigError extends Error {}

// ───────── 영화 / 넷플릭스 (TMDB) ─────────

type TmdbItem = {
  id: number
  title?: string
  name?: string
  release_date?: string
  first_air_date?: string
}

function tmdbKey() {
  const key = process.env.TMDB_API_KEY
  if (!key) throw new ConfigError("TMDB_API_KEY가 설정되지 않았습니다 (.env.local).")
  return key
}

async function tmdbDiscover(
  type: "movie" | "tv",
  params: Record<string, string>
): Promise<TmdbItem[]> {
  const pages = await Promise.all(
    [1, 2].map((page) => {
      const sp = new URLSearchParams({
        api_key: tmdbKey(),
        language: "ko-KR",
        page: String(page),
        ...params,
      })
      return getJson(`https://api.themoviedb.org/3/discover/${type}?${sp}`)
    })
  )
  return pages.flatMap((p) => p.results ?? [])
}

async function movies(from: string, to: string): Promise<ExternalEvent[]> {
  const items = await tmdbDiscover("movie", {
    region: "KR",
    with_release_type: "2|3",
    "release_date.gte": from,
    "release_date.lte": to,
    sort_by: "primary_release_date.asc",
  })
  return items
    .filter((m) => m.release_date)
    .map((m) => ({
      extId: `m${m.id}`,
      title: `🎬 ${m.title}`,
      date: m.release_date!,
    }))
}

async function netflix(from: string, to: string): Promise<ExternalEvent[]> {
  const provider = { with_watch_providers: "8", watch_region: "KR" }
  const [mv, tv] = await Promise.all([
    tmdbDiscover("movie", {
      ...provider,
      "primary_release_date.gte": from,
      "primary_release_date.lte": to,
      sort_by: "primary_release_date.asc",
    }),
    tmdbDiscover("tv", {
      ...provider,
      "first_air_date.gte": from,
      "first_air_date.lte": to,
      sort_by: "first_air_date.asc",
    }),
  ])
  return [
    ...mv
      .filter((m) => m.release_date)
      .map((m) => ({
        extId: `nm${m.id}`,
        title: `📺 [넷플릭스] ${m.title}`,
        date: m.release_date!,
      })),
    ...tv
      .filter((t) => t.first_air_date)
      .map((t) => ({
        extId: `nt${t.id}`,
        title: `📺 [넷플릭스] ${t.name}`,
        date: t.first_air_date!,
      })),
  ]
}

// ───────── 네이버 검색: 현재상영영화 / 개봉예정영화 ─────────

function decodeEntities(s: string) {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .trim()
}

/** 네이버 검색 결과 페이지의 영화 카드(제목 + 개봉일)를 읽는다. */
function parseNaverMovies(html: string, tag: string): ExternalEvent[] {
  const out: ExternalEvent[] = []
  for (const card of html.split('class="card_item"').slice(1)) {
    const title = card.match(/class="this_text _text">([^<]+)<\/a>/)?.[1]
    const d = card.match(/<dt>개봉<\/dt>\s*<dd>(\d{4})\.(\d{2})\.(\d{2})\.?<\/dd>/)
    if (!title || !d) continue
    const date = `${d[1]}-${d[2]}-${d[3]}`
    const name = decodeEntities(title)
    out.push({ extId: `nv-${date}-${name}`, title: `🎬 ${name}${tag}`, date })
  }
  return out
}

async function naverMovies(from: string, to: string): Promise<ExternalEvent[]> {
  const pages = await Promise.all(
    [
      ["현재상영영화", ""],
      ["개봉예정영화", " (개봉 예정)"],
    ].map(async ([q, tag]) =>
      parseNaverMovies(
        await getText(
          `https://search.naver.com/search.naver?query=${encodeURIComponent(q)}`
        ),
        tag
      )
    )
  )
  // 이미 상영 중인 영화도 보이도록 30일 전 개봉작부터 포함한다
  const lo = addDaysKey(from, -30)
  const seen = new Set<string>()
  return pages
    .flat()
    .filter((e) => e.date >= lo && e.date <= to)
    .filter((e) => !seen.has(e.extId) && !!seen.add(e.extId))
}

// ───────── 연예인 공연 (KOPIS 공연예술통합전산망) ─────────

function xmlTag(block: string, tag: string) {
  const m = block.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`))
  return (m?.[1] ?? "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim()
}

const compact = (key: string) => key.replace(/-/g, "")

function addDaysKey(key: string, n: number) {
  const [y, m, d] = key.split("-").map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + n))
  return dt.toISOString().slice(0, 10)
}

async function celeb(q: string, from: string, to: string): Promise<ExternalEvent[]> {
  const key = process.env.KOPIS_API_KEY
  if (!key) throw new ConfigError("KOPIS_API_KEY가 설정되지 않았습니다 (.env.local).")
  if (!q) throw new Error("연예인 이름을 입력하세요.")

  // KOPIS는 한 번에 최대 31일까지만 조회할 수 있어 구간을 나눈다.
  const windows: [string, string][] = []
  for (let s = from; s <= to; s = addDaysKey(s, 31)) {
    const e = addDaysKey(s, 30)
    windows.push([s, e < to ? e : to])
  }

  const results = await Promise.all(
    windows.slice(0, 4).map(async ([s, e]) => {
      const sp = new URLSearchParams({
        service: key,
        stdate: compact(s),
        eddate: compact(e),
        cpage: "1",
        rows: "50",
        shprfnm: q,
      })
      const res = await fetch(
        `http://www.kopis.or.kr/openApi/restful/pblprfr?${sp}`,
        { cache: "no-store", signal: AbortSignal.timeout(15000) }
      )
      if (!res.ok) throw new Error(`KOPIS 응답 오류 (${res.status})`)
      return res.text()
    })
  )

  const events = new Map<string, ExternalEvent>()
  for (const xml of results) {
    for (const block of xml.match(/<db>[\s\S]*?<\/db>/g) ?? []) {
      const id = xmlTag(block, "mt20id")
      const from = xmlTag(block, "prfpdfrom").replace(/\./g, "-")
      if (!id || !DATE_RE.test(from)) continue
      const venue = xmlTag(block, "fcltynm")
      events.set(id, {
        extId: id,
        title: `🎤 ${xmlTag(block, "prfnm")}${venue ? ` (${venue})` : ""}`,
        date: from,
      })
    }
  }
  return [...events.values()]
}

// ───────── 스포츠 (네이버 스포츠 일정) ─────────

type NaverGame = {
  gameId: string
  gameDate: string
  gameDateTime?: string
  homeTeamName?: string
  awayTeamName?: string
  cancel?: boolean
}

async function sports(
  category: string,
  q: string,
  from: string,
  to: string
): Promise<ExternalEvent[]> {
  const cat = SPORTS_CATEGORIES.find((c) => c.id === category)
  if (!cat) throw new Error("지원하지 않는 종목입니다.")
  const sp = new URLSearchParams({
    fields: "basic",
    upperCategoryId: cat.id,
    fromDate: from,
    toDate: to,
    size: "500",
  })
  const data = await getJson(`https://api-gw.sports.naver.com/schedule/games?${sp}`)
  if (!data.success) throw new Error(data.message ?? "스포츠 일정을 가져오지 못했습니다.")
  const games: NaverGame[] = data.result?.games ?? []
  return games
    .filter((g) => !g.cancel)
    .filter(
      (g) => !q || `${g.homeTeamName ?? ""} ${g.awayTeamName ?? ""}`.includes(q)
    )
    .slice(0, 200)
    .map((g) => {
      const home = g.homeTeamName
      const away = g.awayTeamName
      const time = g.gameDateTime?.slice(11, 16)
      return {
        extId: g.gameId,
        title: `${cat.emoji} ${home && away ? `${home} vs ${away}` : `${cat.label} 경기`}`,
        date: g.gameDate,
        time: time && time !== "00:00" ? time : undefined,
      }
    })
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams
  const kind = sp.get("kind") ?? ""
  const q = (sp.get("q") ?? "").trim().slice(0, 50)
  const category = sp.get("category") ?? ""
  const from = sp.get("from") ?? ""
  const to = sp.get("to") ?? ""

  if (!DATE_RE.test(from) || !DATE_RE.test(to)) {
    return NextResponse.json({ events: [], error: "날짜 범위가 올바르지 않습니다." }, { status: 400 })
  }

  try {
    let events: ExternalEvent[]
    if (kind === "movie") events = await movies(from, to)
    else if (kind === "navermovie") events = await naverMovies(from, to)
    else if (kind === "netflix") events = await netflix(from, to)
    else if (kind === "celeb") events = await celeb(q, from, to)
    else if (kind === "sports") events = await sports(category, q, from, to)
    else return NextResponse.json({ events: [], error: "알 수 없는 종류입니다." }, { status: 400 })
    return NextResponse.json({ events })
  } catch (e) {
    const message = e instanceof Error ? e.message : "일정을 가져오지 못했습니다."
    return NextResponse.json({ events: [], error: message })
  }
}
