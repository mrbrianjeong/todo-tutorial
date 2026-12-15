import "@testing-library/jest-dom/vitest"
import { cleanup } from "@testing-library/react"
import { afterEach, beforeEach } from "vitest"

// Radix UI(체크박스)가 쓰는 ResizeObserver는 jsdom에 없어서 빈 구현을 넣는다.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub

// 테스트마다 저장소를 비워 서로 영향을 주지 않게 한다.
beforeEach(() => {
  window.localStorage.clear()
})

afterEach(() => {
  cleanup()
})
