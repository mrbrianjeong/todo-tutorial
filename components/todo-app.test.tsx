import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { TodoApp } from "@/components/todo-app"

/** 입력창에 텍스트를 쓰고 Enter를 누른다. */
async function addTodo(user: ReturnType<typeof userEvent.setup>, text: string) {
  await user.type(screen.getByLabelText("새 할 일"), `${text}{Enter}`)
}

/** 목록의 항목(li)들 */
const items = () => screen.getAllByRole("listitem")

describe("Todo 앱 성공 기준", () => {
  it("1. 입력창에 '장보기'를 입력하고 Enter를 누르면 목록 맨 위에 추가된다", async () => {
    const user = userEvent.setup()
    render(<TodoApp />)

    await addTodo(user, "라면 사기")
    await addTodo(user, "장보기")

    expect(items()).toHaveLength(2)
    expect(within(items()[0]).getByText("장보기")).toBeInTheDocument()
    expect(within(items()[1]).getByText("라면 사기")).toBeInTheDocument()
    // 추가 후 입력창은 비워진다
    expect(screen.getByLabelText("새 할 일")).toHaveValue("")
  })

  it("2. 체크박스를 클릭하면 완료로 표시되고 텍스트에 취소선이 그어진다", async () => {
    const user = userEvent.setup()
    render(<TodoApp />)
    await addTodo(user, "장보기")

    const checkbox = screen.getByRole("checkbox", { name: "장보기 완료" })
    const text = screen.getByText("장보기")
    expect(checkbox).not.toBeChecked()
    expect(text).not.toHaveClass("line-through")

    await user.click(checkbox)

    expect(checkbox).toBeChecked()
    expect(text).toHaveClass("line-through")
  })

  it("3. 항목을 하나 더 추가하고 그 항목의 삭제 버튼을 누르면 그 항목만 사라진다", async () => {
    const user = userEvent.setup()
    render(<TodoApp />)
    await addTodo(user, "장보기")
    await addTodo(user, "청소하기")
    expect(items()).toHaveLength(2)

    await user.click(screen.getByRole("button", { name: "청소하기 삭제" }))

    expect(screen.queryByText("청소하기")).not.toBeInTheDocument()
    expect(items()).toHaveLength(1)
    expect(screen.getByText("장보기")).toBeInTheDocument()
  })

  it("4. '장보기'를 더블클릭해 '우유 사기'로 고치면 그 자리에서 텍스트가 바뀐다", async () => {
    const user = userEvent.setup()
    render(<TodoApp />)
    await addTodo(user, "청소하기")
    await addTodo(user, "장보기")
    const position = items().findIndex((li) => within(li).queryByText("장보기"))

    await user.dblClick(screen.getByText("장보기"))
    const editor = screen.getByLabelText("할 일 수정")
    await user.clear(editor)
    await user.type(editor, "우유 사기{Enter}")

    expect(screen.queryByText("장보기")).not.toBeInTheDocument()
    expect(screen.queryByLabelText("할 일 수정")).not.toBeInTheDocument()
    expect(items()).toHaveLength(2)
    // 같은 자리(순서)에서 바뀐다
    expect(within(items()[position]).getByText("우유 사기")).toBeInTheDocument()
  })

  it("5. 페이지를 새로고침해도 목록과 완료 표시가 그대로 남아 있다", async () => {
    const user = userEvent.setup()
    const first = render(<TodoApp />)
    await addTodo(user, "청소하기")
    await addTodo(user, "장보기")
    await user.click(screen.getByRole("checkbox", { name: "장보기 완료" }))
    first.unmount()

    // 새로고침: 화면을 없애고, 모듈 상태까지 초기화한 뒤 다시 불러온다.
    // (localStorage만 남는다)
    vi.resetModules()
    const { TodoApp: Reloaded } = await import("@/components/todo-app")
    render(<Reloaded />)

    expect(items()).toHaveLength(2)
    expect(within(items()[0]).getByText("장보기")).toBeInTheDocument()
    expect(within(items()[1]).getByText("청소하기")).toBeInTheDocument()
    expect(screen.getByRole("checkbox", { name: "장보기 완료" })).toBeChecked()
    expect(screen.getByText("장보기")).toHaveClass("line-through")
    expect(screen.getByRole("checkbox", { name: "청소하기 완료" })).not.toBeChecked()
  })
})
