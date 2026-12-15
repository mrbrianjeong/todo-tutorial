import { screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

export type User = ReturnType<typeof userEvent.setup>

/** 목록 탭으로 이동한다. (앱의 첫 화면은 월별 일정표이다) */
export async function openList(user: User) {
  await user.click(screen.getByRole("button", { name: "목록" }))
}

/** 입력창에 텍스트를 쓰고 Enter를 누른다. */
export async function addTodo(user: User, text: string) {
  await user.type(screen.getByLabelText("새 할 일"), `${text}{Enter}`)
}

/** 목록의 항목(li)들 */
export const items = () => screen.getAllByRole("listitem")

/** 항목에서 날짜 표시를 뺀 텍스트 */
export const textOf = (li: HTMLElement) =>
  (li.textContent ?? "").replace(/\d{4}-\d{2}-\d{2}/, "").trim()

/** 지금 목록에 보이는 항목들의 텍스트 */
export const visibleTexts = () => screen.queryAllByRole("listitem").map(textOf)

/** 텍스트로 항목(li)을 찾는다. */
export const itemOf = (text: string) => {
  const li = items().find((el) => textOf(el) === text)
  if (!li) throw new Error(`항목을 찾지 못했습니다: ${text}`)
  return li
}

export { within }
