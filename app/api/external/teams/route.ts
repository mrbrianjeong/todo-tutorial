import { readFile } from "node:fs/promises"
import path from "node:path"
import { NextResponse, type NextRequest } from "next/server"

import { SPORTS_CATEGORIES } from "@/lib/external"

export const dynamic = "force-dynamic"

const FILE = path.join(process.cwd(), "data", "sports-teams.txt")

/**
 * 미리 받아 둔 팀 목록(data/sports-teams.txt)에서 종목별 팀을 돌려준다.
 * 네트워크를 쓰지 않아 바로 응답한다. 목록은 `bun run teams:update`로 갱신한다.
 */
export async function GET(req: NextRequest) {
  const category = req.nextUrl.searchParams.get("category") ?? ""
  if (!SPORTS_CATEGORIES.some((c) => c.id === category)) {
    return NextResponse.json({ teams: [], error: "지원하지 않는 종목입니다." }, { status: 400 })
  }

  let text: string
  try {
    text = await readFile(FILE, "utf-8")
  } catch {
    return NextResponse.json({
      teams: [],
      error: "팀 목록 파일이 없습니다. bun run teams:update 를 실행하세요.",
    })
  }

  const teams = text
    .split(/\r?\n/)
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => line.split("\t"))
    .filter(([c, name]) => c === category && name)
    .map(([, name]) => name)
  return NextResponse.json({ teams })
}
