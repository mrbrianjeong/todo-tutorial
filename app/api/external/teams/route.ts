import { NextResponse, type NextRequest } from "next/server"

import { SPORTS_CATEGORIES } from "@/lib/external"
import { getJson } from "@/lib/server-fetch"

export const dynamic = "force-dynamic"

/** 시즌이 끝나 경기 데이터에 팀이 없을 때 쓰는 기본 팀 목록 */
const FALLBACK: Record<string, string[]> = {
  kbaseball: ["KIA", "삼성", "LG", "두산", "KT", "SSG", "롯데", "한화", "NC", "키움"],
}

type Game = { homeTeamName?: string; awayTeamName?: string }

function key(d: Date) {
  const p = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** 앞으로 90일 경기에서 팀 이름을 모아 가나다순으로 돌려준다. */
export async function GET(req: NextRequest) {
  const category = req.nextUrl.searchParams.get("category") ?? ""
  if (!SPORTS_CATEGORIES.some((c) => c.id === category)) {
    return NextResponse.json({ teams: [], error: "지원하지 않는 종목입니다." }, { status: 400 })
  }

  const from = new Date()
  const to = new Date()
  to.setDate(to.getDate() + 90)
  const sp = new URLSearchParams({
    fields: "basic",
    upperCategoryId: category,
    fromDate: key(from),
    toDate: key(to),
    size: "1000",
  })

  const names = new Set<string>(FALLBACK[category] ?? [])
  try {
    const data = await getJson(`https://api-gw.sports.naver.com/schedule/games?${sp}`)
    for (const g of (data.result?.games ?? []) as Game[]) {
      for (const n of [g.homeTeamName, g.awayTeamName]) {
        // "미정" 같은 자리표시와 "(D)" 같은 하위 리그 표기는 제외한다
        if (n && n !== "미정" && !n.includes("(D)")) names.add(n)
      }
    }
  } catch (e) {
    if (names.size === 0) {
      return NextResponse.json({
        teams: [],
        error: e instanceof Error ? e.message : "팀 목록을 가져오지 못했습니다.",
      })
    }
  }
  return NextResponse.json({ teams: [...names].sort((a, b) => a.localeCompare(b, "ko")) })
}
