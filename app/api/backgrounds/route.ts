import { readdir } from "node:fs/promises"
import path from "node:path"
import { NextResponse } from "next/server"

export const dynamic = "force-dynamic"

const IMAGE_RE = /\.(jpe?g|png|webp|gif)$/i

/** public/backgrounds 아래에 저장된 사진 목록 (하위 폴더 포함) */
export async function GET() {
  const root = path.join(process.cwd(), "public", "backgrounds")
  const urls: string[] = []

  async function walk(dir: string, prefix: string) {
    for (const e of await readdir(dir, { withFileTypes: true })) {
      if (e.isDirectory()) await walk(path.join(dir, e.name), `${prefix}/${e.name}`)
      else if (IMAGE_RE.test(e.name)) urls.push(`${prefix}/${e.name}`)
    }
  }

  try {
    await walk(root, "/backgrounds")
  } catch {
    // 폴더가 없으면 빈 목록
  }
  return NextResponse.json({ images: urls.sort().map((url) => ({ url, thumb: url })) })
}
