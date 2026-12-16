import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { TodoApp } from "@/components/todo-app"
import { addTodo, itemOf, openList, visibleTexts, within } from "@/components/test-helpers"

const base = { date: "2026-12-15", color: "yellow" }
// 분류가 없는 예전 데이터도 하나 넣는다 (내 일정으로 보여야 한다)
const SEED = [
  { ...base, id: "1", text: "보고서 쓰기", done: false, category: "mine" },
  { ...base, id: "2", text: "듄: 파트 3", done: false, category: "movie" },
  { ...base, id: "3", text: "슬픈 열대", done: true, category: "movie" },
  { ...base, id: "4", text: "현대캐피탈 vs 우리카드", done: false, category: "sports" },
  { ...base, id: "5", text: "예전에 만든 일", done: false },
]

const chip = (name: RegExp) => screen.getByRole("button", { name })
const badgeOf = (text: string) =>
  within(itemOf(text)).getByText(/./, { selector: '[data-slot="category-badge"]' })

describe("일정 분류", () => {
  beforeEach(() => {
    window.localStorage.setItem("todos", JSON.stringify(SEED))
  })

  it("항목마다 분류 표시가 붙고, 분류가 없던 예전 항목은 '내 일정'으로 보인다", async () => {
    const user = userEvent.setup()
    render(<TodoApp />)
    await openList(user)

    expect(badgeOf("듄: 파트 3")).toHaveTextContent("🎬 영화")
    expect(badgeOf("현대캐피탈 vs 우리카드")).toHaveTextContent("🏟️ 스포츠")
    expect(badgeOf("보고서 쓰기")).toHaveTextContent("✅ 내 일정")
    expect(badgeOf("예전에 만든 일")).toHaveTextContent("✅ 내 일정")
  })

  it("분류 버튼을 누르면 그 분류의 일정만 보인다 (개수도 표시)", async () => {
    const user = userEvent.setup()
    render(<TodoApp />)
    await openList(user)
    expect(chip(/^모든 분류 \(5\)/)).toBeInTheDocument()
    expect(chip(/^🎬 영화 \(2\)/)).toBeInTheDocument()

    await user.click(chip(/^🎬 영화/))
    expect(visibleTexts()).toEqual(["듄: 파트 3", "슬픈 열대"])

    await user.click(chip(/^🏟️ 스포츠/))
    expect(visibleTexts()).toEqual(["현대캐피탈 vs 우리카드"])

    await user.click(chip(/^✅ 내 일정/))
    expect(visibleTexts()).toEqual(["보고서 쓰기", "예전에 만든 일"])

    await user.click(chip(/^모든 분류/))
    expect(visibleTexts()).toHaveLength(5)
  })

  it("분류 필터와 상태 필터(진행중/완료)를 함께 쓸 수 있다", async () => {
    const user = userEvent.setup()
    render(<TodoApp />)
    await openList(user)
    await user.click(chip(/^🎬 영화/))

    await user.click(screen.getByRole("button", { name: "완료" }))
    expect(visibleTexts()).toEqual(["슬픈 열대"])

    await user.click(screen.getByRole("button", { name: "진행중" }))
    expect(visibleTexts()).toEqual(["듄: 파트 3"])
  })

  it("새 일정을 추가할 때 분류를 고르면 그 분류로 저장되고, 필터는 '모든 분류'로 돌아간다", async () => {
    const user = userEvent.setup()
    render(<TodoApp />)
    await openList(user)
    await user.click(chip(/^🏟️ 스포츠/))

    await user.selectOptions(screen.getByLabelText("분류", { selector: "select" }), "movie")
    await addTodo(user, "영화 보러 가기")

    expect(chip(/^모든 분류/)).toHaveAttribute("aria-pressed", "true")
    expect(visibleTexts()[0]).toBe("영화 보러 가기")
    expect(badgeOf("영화 보러 가기")).toHaveTextContent("🎬 영화")
  })

  it("외부 일정에서 가져온 영화는 자동으로 '영화' 분류가 된다", async () => {
    window.localStorage.clear()
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        Response.json(
          String(url).includes("/api/external?")
            ? { events: [{ extId: "x1", title: "🎬 듄: 파트 3 (개봉 예정)", date: "2026-12-16" }] }
            : { events: [], images: [] }
        )
      )
    )
    const user = userEvent.setup()
    render(<TodoApp />)
    await openList(user)

    expect(await screen.findByText("🎬 듄: 파트 3 (개봉 예정)")).toBeInTheDocument()
    expect(badgeOf("🎬 듄: 파트 3 (개봉 예정)")).toHaveTextContent("🎬 영화")
    expect(await screen.findByRole("button", { name: /^🎬 영화 \(1\)/ })).toBeInTheDocument()
  })
})
