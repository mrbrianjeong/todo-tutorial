import { NextResponse, type NextRequest } from "next/server"

export const dynamic = "force-dynamic"

type NaverImage = { link?: string; thumbnail?: string }

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams
  const q = (sp.get("q") ?? "").trim().slice(0, 50)
  const count = Math.min(100, Math.max(1, Number(sp.get("count")) || 50))
  if (!q) return NextResponse.json({ images: [], error: "검색어를 입력하세요." }, { status: 400 })

  const id = process.env.NAVER_CLIENT_ID
  const secret = process.env.NAVER_CLIENT_SECRET
  if (!id || !secret) {
    return NextResponse.json({
      images: [],
      error: "NAVER_CLIENT_ID / NAVER_CLIENT_SECRET이 설정되지 않았습니다 (.env.local).",
    })
  }

  try {
    const url = new URL("https://openapi.naver.com/v1/search/image")
    url.searchParams.set("query", q)
    url.searchParams.set("display", String(count))
    url.searchParams.set("filter", "large")
    const res = await fetch(url, {
      headers: { "X-Naver-Client-Id": id, "X-Naver-Client-Secret": secret },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    })
    const data = await res.json()
    if (!res.ok) {
      return NextResponse.json({
        images: [],
        error: data.errorMessage ?? `네이버 검색 오류 (${res.status})`,
      })
    }
    const images = ((data.items ?? []) as NaverImage[])
      .filter((i) => i.thumbnail)
      .map((i) => ({
        // http 원본은 https 페이지에서 차단되므로 썸네일로 대신한다
        url: i.link?.startsWith("https://") ? i.link : i.thumbnail!,
        thumb: i.thumbnail!,
      }))
    return NextResponse.json({ images })
  } catch (e) {
    return NextResponse.json({
      images: [],
      error: e instanceof Error ? e.message : "이미지를 가져오지 못했습니다.",
    })
  }
}
