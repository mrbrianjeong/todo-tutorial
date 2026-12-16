import { execFile } from "node:child_process"
import { promisify } from "node:util"

export const execFileAsync = promisify(execFile)

const UA = "Mozilla/5.0"

/**
 * 일부 네트워크에서는 Node의 TLS 연결만 막히고 curl은 통과한다.
 * fetch가 실패하면 curl로 한 번 더 시도한다. (인자는 배열로 넘겨 셸을 거치지 않는다.)
 */
async function curlJson(url: string) {
  const { stdout } = await execFileAsync(
    "curl",
    ["-sS", "-f", "-m", "15", "-A", UA, url],
    { maxBuffer: 20 * 1024 * 1024 }
  )
  return JSON.parse(stdout)
}

async function curlText(url: string) {
  const { stdout } = await execFileAsync(
    "curl",
    ["-sS", "-f", "-m", "15", "-A", UA, url],
    { maxBuffer: 20 * 1024 * 1024 }
  )
  return stdout
}

export async function getText(url: string) {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": UA },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) throw new Error(`외부 서버 응답 오류 (${res.status})`)
    return await res.text()
  } catch (e) {
    try {
      return await curlText(url)
    } catch {
      throw e
    }
  }
}

export async function getJson(url: string) {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    })
    if (!res.ok) throw new Error(`외부 서버 응답 오류 (${res.status})`)
    return await res.json()
  } catch (e) {
    try {
      return await curlJson(url)
    } catch {
      throw e
    }
  }
}

