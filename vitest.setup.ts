import "@testing-library/jest-dom/vitest"
import { cleanup } from "@testing-library/react"
import { afterEach, beforeEach, vi } from "vitest"

// Radix UI(체크박스)가 쓰는 ResizeObserver는 jsdom에 없어서 빈 구현을 넣는다.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub

// 테스트마다 저장소를 비워 서로 영향을 주지 않게 한다.
// 외부 일정·배경 사진 API 호출은 네트워크 없이 빈 결과로 대신한다.
beforeEach(() => {
  window.localStorage.clear()
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ events: [], images: [], teams: [] }))
  )
})

afterEach(() => {
  cleanup()
})
