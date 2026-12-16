import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it } from "vitest"

import { TodoApp } from "@/components/todo-app"
import { itemOf, openList, visibleTexts, within } from "@/components/test-helpers"

// 완료 2개, 미완료 3개
const SEED = [
  { id: "1", text: "미완료 A", done: false },
  { id: "2", text: "완료 B", done: true },
  { id: "3", text: "미완료 C", done: false },
  { id: "4", text: "완료 D", done: true },
  { id: "5", text: "미완료 E", done: false },
].map((t) => ({ ...t, date: "2026-12-15", color: "yellow" }))

const ACTIVE = ["미완료 A", "미완료 C", "미완료 E"]
const DONE = ["완료 B", "완료 D"]

const filterButton = (name: "전체" | "진행중" | "완료") =>
  screen.getByRole("button", { name })

describe("Todo 필터 성공 기준", () => {
  beforeEach(() => {
    window.localStorage.setItem("todos", JSON.stringify(SEED))
  })

  it("1. 5개(완료 2, 미완료 3)에서 '전체'를 선택하면 5개가 표시된다", async () => {
    const user = userEvent.setup()
    render(<TodoApp />)
    await openList(user)

    await user.click(filterButton("전체"))

    expect(visibleTexts()).toEqual(SEED.map((t) => t.text))
    expect(visibleTexts()).toHaveLength(5)
  })

  it("2. 같은 상태에서 '진행중'을 선택하면 미완료 3개만 표시된다", async () => {
    const user = userEvent.setup()
    render(<TodoApp />)
    await openList(user)

    await user.click(filterButton("진행중"))

    expect(visibleTexts()).toEqual(ACTIVE)
  })

  it("3. 같은 상태에서 '완료'를 선택하면 완료 2개만 표시된다", async () => {
    const user = userEvent.setup()
    render(<TodoApp />)
    await openList(user)

    await user.click(filterButton("완료"))

    expect(visibleTexts()).toEqual(DONE)
  })

  it("4. '완료' 필터에서 항목의 체크를 풀면 그 항목이 목록에서 사라진다", async () => {
    const user = userEvent.setup()
    render(<TodoApp />)
    await openList(user)
    await user.click(filterButton("완료"))

    await user.click(within(itemOf("완료 B")).getByRole("checkbox"))

    expect(visibleTexts()).toEqual(["완료 D"])
    // 사라진 항목은 '진행중'으로 옮겨 가 있다
    await user.click(filterButton("진행중"))
    expect(visibleTexts()).toContain("완료 B")
  })

  it("5. '완료' 필터에서 새 Todo를 추가하면 필터가 '전체'로 바뀌고 새 항목이 보인다", async () => {
    const user = userEvent.setup()
    render(<TodoApp />)
    await openList(user)
    await user.click(filterButton("완료"))
    expect(filterButton("완료")).toHaveAttribute("aria-pressed", "true")

    await user.type(screen.getByLabelText("새 할 일"), "새 항목{Enter}")

    expect(filterButton("전체")).toHaveAttribute("aria-pressed", "true")
    expect(filterButton("완료")).toHaveAttribute("aria-pressed", "false")
    expect(visibleTexts()).toHaveLength(6)
    expect(visibleTexts()[0]).toBe("새 항목")
  })
})
