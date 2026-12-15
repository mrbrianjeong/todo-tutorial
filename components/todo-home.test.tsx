import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import { TodoApp } from "@/components/todo-app"
import { openList } from "@/components/test-helpers"

const monthTitle = (d: Date) => `${d.getFullYear()}년 ${d.getMonth() + 1}월`

describe("Home 버튼", () => {
  it("첫 화면은 월별 일정표이고 오늘이 있는 달이 보인다", () => {
    render(<TodoApp />)

    expect(screen.getByRole("button", { name: "월별" })).toHaveAttribute("aria-pressed", "true")
    expect(screen.getByText(monthTitle(new Date()))).toBeInTheDocument()
  })

  it("다른 화면(목록)에서 홈 버튼을 누르면 월별 일정표로 돌아간다", async () => {
    const user = userEvent.setup()
    render(<TodoApp />)
    await openList(user)
    expect(screen.getByRole("button", { name: "월별" })).toHaveAttribute("aria-pressed", "false")

    await user.click(screen.getByRole("button", { name: "홈" }))

    expect(screen.getByRole("button", { name: "월별" })).toHaveAttribute("aria-pressed", "true")
    expect(screen.getByRole("button", { name: "목록" })).toHaveAttribute("aria-pressed", "false")
  })

  it("다른 달을 보다가 홈 버튼을 누르면 오늘이 있는 달로 돌아온다", async () => {
    const user = userEvent.setup()
    render(<TodoApp />)
    const now = new Date()
    const next = new Date(now.getFullYear(), now.getMonth() + 1, 1)

    await user.click(screen.getByRole("button", { name: "다음" }))
    expect(screen.getByText(monthTitle(next))).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "홈" }))

    expect(screen.getByText(monthTitle(now))).toBeInTheDocument()
  })
})
