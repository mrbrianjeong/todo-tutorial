import { act, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it } from "vitest"

import { visibleFraction } from "@/components/background"

import { TodoApp } from "@/components/todo-app"

const IMAGE = { url: "/backgrounds/test/001.jpg", thumb: "/backgrounds/test/001.jpg" }

function seed(settings: Record<string, unknown>) {
  window.localStorage.setItem(
    "background",
    JSON.stringify({
      query: "테스트",
      images: [IMAGE],
      opacity: 60,
      enabled: true,
      rotate: false,
      pinned: 0,
      initialized: true,
      ...settings,
    })
  )
}

const photo = () => screen.getByTestId("bg-photo")
/** jsdom의 창 크기를 바꾸고 resize 이벤트를 보낸다. */
function setViewport(width: number, height: number) {
  act(() => {
    window.innerWidth = width
    window.innerHeight = height
    window.dispatchEvent(new Event("resize"))
  })
}

/** jsdom은 사진을 실제로 읽지 않으므로 원래 크기를 직접 정해 load 이벤트를 보낸다. */
function loadPhoto(width: number, height: number) {
  const img = photo() as HTMLImageElement
  Object.defineProperty(img, "naturalWidth", { value: width, configurable: true })
  Object.defineProperty(img, "naturalHeight", { value: height, configurable: true })
  fireEvent.load(img)
}

const panelBg = () => screen.getByTestId("panel-bg")

describe("배경 사진 투명도", () => {
  beforeEach(() => seed({}))

  it("기본값은 사진 60%, 내용 영역 배경 40%이다", () => {
    window.localStorage.clear()
    seed({ opacity: undefined })
    render(<TodoApp />)

    expect(panelBg()).toHaveStyle({ opacity: "0.4" })
  })

  it("사진 투명도를 100%로 하면 사진이 완전히 보이고, 내용 영역 배경이 사진을 70%나 덮지 않는다", () => {
    seed({ opacity: 100 })
    render(<TodoApp />)

    expect(photo()).toHaveStyle({ opacity: "1" })
    // 예전에는 항상 70%(흰 막 + 흐림 효과)가 덮고 있었다
    expect(Number(panelBg().style.opacity)).toBeLessThan(0.7)
    expect(photo().className).not.toContain("blur")
  })

  it("화면 위쪽 슬라이더로 사진 투명도를 바로 조절한다", () => {
    render(<TodoApp />)
    expect(photo()).toHaveStyle({ opacity: "0.6" })

    fireEvent.change(screen.getByLabelText("배경 사진 투명도"), { target: { value: "100" } })
    expect(photo()).toHaveStyle({ opacity: "1" })

    fireEvent.change(screen.getByLabelText("배경 사진 투명도"), { target: { value: "30" } })
    expect(photo()).toHaveStyle({ opacity: "0.3" })
  })

  it("배경 탭에서 내용 영역 배경 농도를 0%로 낮출 수 있다", async () => {
    const user = userEvent.setup()
    render(<TodoApp />)
    await user.click(screen.getByRole("button", { name: "배경" }))

    fireEvent.change(screen.getByLabelText("내용 영역 배경 농도"), { target: { value: "0" } })

    expect(panelBg()).toHaveStyle({ opacity: "0" })
  })

  it("사진을 로드하고 창 크기를 바꾸면 사진이 많이 잘릴 때 전체 보기로 자동 전환된다", () => {
    setViewport(1000, 1000)
    render(<TodoApp />)
    // 정사각형 사진 + 정사각형 창 → 안 잘리므로 꽉 채운다
    loadPhoto(1000, 1000)
    expect(photo()).toHaveAttribute("data-fit", "cover")

    // 창을 아주 넓게 → 사진의 위아래가 많이 잘리므로 전체 보기 + 흐린 배경으로 바뀐다
    setViewport(2000, 500)
    expect(photo()).toHaveAttribute("data-fit", "contain")
    expect(screen.getByTestId("bg-fill")).toBeInTheDocument()

    // 다시 창을 원래 모양으로
    setViewport(1000, 1000)
    expect(photo()).toHaveAttribute("data-fit", "cover")
    expect(screen.queryByTestId("bg-fill")).not.toBeInTheDocument()
  })

  it("크기 맞춤을 '화면 채우기'로 정하면 창이 바뀌어도 계속 채운다", () => {
    seed({ fit: "cover" })
    setViewport(2000, 500)
    render(<TodoApp />)
    loadPhoto(1000, 1000)

    expect(photo()).toHaveAttribute("data-fit", "cover")
  })

  it("visibleFraction은 안 잘리면 1, 많이 잘릴수록 작아진다", () => {
    expect(visibleFraction({ w: 100, h: 100 }, { w: 50, h: 50 })).toBe(1)
    expect(visibleFraction({ w: 100, h: 100 }, { w: 400, h: 100 })).toBeCloseTo(0.25)
    expect(visibleFraction({ w: 400, h: 100 }, { w: 100, h: 100 })).toBeCloseTo(0.25)
  })
})
