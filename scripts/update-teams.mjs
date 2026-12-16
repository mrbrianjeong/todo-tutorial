// 네이버 스포츠 일정에서 종목별 팀 이름을 모아 data/sports-teams.txt 에 저장한다.
// 사용: bun run teams:update
import { execFile } from "node:child_process"
import { mkdir, writeFile } from "node:fs/promises"
import path from "node:path"
import { promisify } from "node:util"

const execFileAsync = promisify(execFile)
const UA = "Mozilla/5.0"
const CATEGORIES = [
  "kbaseball", "wbaseball", "kfootball", "wfootball",
  "kbasketball", "wbasketball", "kvolleyball", "golf", "winter",
]
// 시즌이 끝나 경기가 없는 종목을 위한 기본 팀 (경기에서 찾은 팀과 합친다)
const FALLBACK = {
  kbaseball: ["KIA", "삼성", "LG", "두산", "KT", "SSG", "롯데", "한화", "NC", "키움"],
}
// 플레이오프 대진 자리표시처럼 팀이 아닌 이름
const NOT_A_TEAM = /^(미정|SOOP|정규\d+위|준?PO승|.*승자)$/

const PAST_DAYS = 30
const FUTURE_DAYS = 180

const key = (d) => d.toISOString().slice(0, 10)
const shift = (n) => key(new Date(Date.now() + n * 86400000))

// 일부 네트워크에서는 Node의 연결만 막히고 curl은 통과한다.
// 한 번 fetch가 실패하면 이후에는 곧바로 curl을 쓴다.
let useCurl = false
async function getJson(url) {
  if (!useCurl) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(6000) })
      if (!res.ok) throw new Error(String(res.status))
      return await res.json()
    } catch {
      useCurl = true
    }
  }
  const { stdout } = await execFileAsync("curl", ["-sS", "-f", "-m", "20", "-A", UA, url], {
    maxBuffer: 50 * 1024 * 1024,
  })
  return JSON.parse(stdout)
}

// 한 번에 받을 수 있는 경기 수가 제한되어 있어 기간을 잘게 나눠 요청한다.
const WINDOW_DAYS = 4
const windows = []
for (let d = -PAST_DAYS; d <= FUTURE_DAYS; d += WINDOW_DAYS) {
  windows.push([shift(d), shift(Math.min(d + WINDOW_DAYS - 1, FUTURE_DAYS))])
}

async function teamsOf(category, [from, to]) {
  const sp = new URLSearchParams({
    fields: "basic", upperCategoryId: category, fromDate: from, toDate: to, size: "500",
  })
  try {
    const data = await getJson(`https://api-gw.sports.naver.com/schedule/games?${sp}`)
    return (data.result?.games ?? []).flatMap((g) => [g.homeTeamName, g.awayTeamName])
  } catch (e) {
    console.error(`${category} ${from}: 실패 (${e.message})`)
    return []
  }
}

const lines = [
  "# 스포츠 팀 목록 (종목<TAB>팀). bun run teams:update 로 갱신한다.",
  `# 갱신일: ${key(new Date())}`,
]
for (const category of CATEGORIES) {
  const names = new Set(FALLBACK[category] ?? [])
  // 6개씩 동시에 요청한다
  for (let i = 0; i < windows.length; i += 6) {
    const found = await Promise.all(windows.slice(i, i + 6).map((w) => teamsOf(category, w)))
    for (const n of found.flat()) {
      // 자리표시와 "(D)" 같은 하위 리그 표기는 제외한다
      if (n && !NOT_A_TEAM.test(n) && !n.includes("(D)")) names.add(n)
    }
  }
  const sorted = [...names].sort((a, b) => a.localeCompare(b, "ko"))
  console.log(`${category}: ${sorted.length}팀`)
  for (const n of sorted) lines.push(`${category}\t${n}`)
}

const file = path.join(import.meta.dirname, "..", "data", "sports-teams.txt")
await mkdir(path.dirname(file), { recursive: true })
await writeFile(file, lines.join("\n") + "\n", "utf-8")
console.log(`저장: ${file}`)
