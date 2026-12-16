import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it } from "vitest"

import { TodoApp } from "@/components/todo-app"
import { openList, visibleTexts } from "@/components/test-helpers"

const today = new Date().toISOString().slice(0, 10)
const todo = (id: string, text: string, done: boolean) => ({
  id,
  text,
  done,
  date: today,
  color: "yellow",
})

// 완료 2개, 미완료 3개
const SEED = [
  todo("1", "장보기", true),
  todo("2", "청소하기", false),
  todo("3", "운동하기", true),
  todo("4", "책 읽기", false),
  todo("5", "빨래하기", false),
]

const clearButton = () =>
  screen.queryByRole("button", { name: /완료한 일 지우기/ })

beforeEach(() => {
  window.localStorage.setItem("todos", JSON.stringify(SEED))
})

describe("완료한 일 지우기", () => {
  it("완료한 항목이 있으면 개수와 함께 버튼이 보인다", async () => {
    render(<TodoApp />)
    await openList(userEvent.setup())
    expect(clearButton()).toHaveTextContent("(2)")
  })

  it("버튼을 누르면 완료한 항목만 지워지고 저장된다", async () => {
    const user = userEvent.setup()
    render(<TodoApp />)
    await openList(user)

    await user.click(clearButton()!)

    expect(visibleTexts().sort()).toEqual(["빨래하기", "책 읽기", "청소하기"])
    const saved = JSON.parse(window.localStorage.getItem("todos")!)
    expect(saved.map((t: { id: string }) => t.id)).toEqual(["2", "4", "5"])
    expect(clearButton()).not.toBeInTheDocument()
  })

  it("완료한 항목이 없으면 버튼이 보이지 않는다", async () => {
    window.localStorage.setItem(
      "todos",
      JSON.stringify(SEED.map((t) => ({ ...t, done: false })))
    )
    render(<TodoApp />)
    await openList(userEvent.setup())
    expect(clearButton()).not.toBeInTheDocument()
  })
})
