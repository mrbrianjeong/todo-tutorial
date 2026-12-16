import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"

import { Button } from "@/components/ui/button"

export const metadata: Metadata = {
  title: "사용법 | todo",
  description: "Todo 앱의 기능과 사용 방법을 안내합니다.",
}

type Section = {
  id: string
  title: string
  steps: string[]
  tip?: string
}

const SECTIONS: Section[] = [
  {
    id: "start",
    title: "시작하기",
    steps: [
      "앱을 열면 이번 달의 월별 일정표가 보입니다.",
      "위쪽 탭을 눌러 보기를 바꿉니다.",
      "언제든 '홈' 버튼을 누르면 첫 화면으로 돌아갑니다.",
    ],
    tip: "할 일은 이 브라우저에 저장됩니다. 다른 브라우저나 기기에서는 보이지 않습니다.",
  },
  {
    id: "add",
    title: "할 일 추가하기",
    steps: [
      "'목록' 탭을 엽니다.",
      "입력창에 할 일을 적습니다.",
      "날짜를 고릅니다. 필요하면 분류와 시간도 고릅니다.",
      "Enter 키를 누릅니다.",
    ],
    tip: "시간을 비워 두면 종일 일정이 됩니다.",
  },
  {
    id: "manage",
    title: "할 일 관리하기",
    steps: [
      "체크 상자를 눌러 할 일을 완료로 표시합니다.",
      "글자를 눌러 제목을 고칩니다.",
      "상세 보기 버튼을 누르면 포스트잇 창이 열립니다.",
      "포스트잇 창에서 날짜, 시간, 분류, 색상, 알림, 메모를 바꿉니다.",
      "삭제 버튼을 눌러 할 일을 지웁니다.",
    ],
  },
  {
    id: "filter",
    title: "목록 거르기",
    steps: [
      "분류 버튼으로 내 일정, 영화, 넷플릭스, 스포츠, 공연·연예인 중 하나만 봅니다.",
      "'전체', '진행중', '완료' 버튼으로 상태별로 봅니다.",
      "'완료한 일 지우기'를 누르면 완료한 할 일을 모두 지웁니다.",
    ],
    tip: "완료한 일 지우기는 되돌릴 수 없습니다.",
  },
  {
    id: "calendar",
    title: "일정표 보기",
    steps: [
      "'일별', '주별', '월별', '연도별' 탭 중 하나를 고릅니다.",
      "‹ 버튼과 › 버튼으로 이전 기간과 다음 기간으로 이동합니다.",
      "'오늘' 버튼을 누르면 오늘이 있는 기간으로 돌아갑니다.",
      "날짜를 누르면 그 날짜의 일정을 봅니다.",
    ],
  },
  {
    id: "calc",
    title: "날짜 계산기",
    steps: [
      "'날짜 계산기' 탭을 엽니다.",
      "D-day 계산: 목표 날짜까지 남은 날 수를 봅니다.",
      "두 날짜 사이: 시작 날짜와 끝 날짜 사이의 날 수를 봅니다.",
      "날짜 더하기 / 빼기: 기준 날짜에 일, 주, 개월, 년을 더하거나 뺍니다.",
      "계산한 날짜에 일정 이름을 적어 바로 일정으로 추가할 수 있습니다.",
    ],
  },
  {
    id: "external",
    title: "외부 일정 구독하기",
    steps: [
      "'외부 일정' 탭을 엽니다.",
      "종류를 고릅니다. 예: 영화, 넷플릭스, 스포츠, 연예인.",
      "검색어나 팀 이름을 적고 '구독 추가'를 누릅니다.",
      "'새로고침'을 누르면 최신 일정을 다시 가져옵니다.",
      "자동 업데이트를 켜면 정한 시각에 일정을 가져옵니다.",
    ],
    tip: "가져온 일정은 알맞은 분류로 자동 표시됩니다.",
  },
  {
    id: "notify",
    title: "알림 받기",
    steps: [
      "위쪽의 '알림 허용' 버튼을 누릅니다.",
      "브라우저가 묻는 창에서 알림을 허용합니다.",
      "포스트잇 창에서 일정 몇 분 전에 알릴지 고릅니다.",
    ],
    tip: "시간이 없는 일정은 그날 오전 9시를 기준으로 알립니다. '알림 차단됨'이 보이면 브라우저 설정에서 알림을 허용하세요.",
  },
  {
    id: "share",
    title: "일정 공유하기",
    steps: [
      "공유할 기간의 보기를 엽니다. 예: 월별 보기.",
      "위쪽의 '공유' 버튼을 누릅니다.",
      "링크를 복사하거나 카카오톡으로 보냅니다.",
      "링크를 받은 사람은 '내 일정에 추가'를 눌러 일정을 가져옵니다.",
    ],
    tip: "포스트잇 창의 공유 버튼으로 일정 하나만 공유할 수도 있습니다.",
  },
  {
    id: "background",
    title: "배경 바꾸기",
    steps: [
      "'배경' 탭을 엽니다.",
      "검색어를 적고 사진을 가져옵니다.",
      "마음에 드는 사진을 고릅니다.",
      "투명도와 내용 영역 배경 농도를 조절합니다.",
      "크기 맞춤에서 '자동' 또는 '화면 채우기'를 고릅니다.",
    ],
    tip: "위쪽의 '배경' 슬라이더로 사진 투명도를 바로 바꿀 수 있습니다.",
  },
]

export default function GuidePage() {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-3xl flex-col gap-6 p-4 sm:p-8">
      <header className="flex flex-col gap-3">
        <Button asChild size="sm" variant="outline" className="self-start">
          <Link href="/">
            <ArrowLeft />
            앱으로 돌아가기
          </Link>
        </Button>
        <h1 className="bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 bg-clip-text text-3xl font-bold tracking-tight text-transparent">
          ✨ Todo 사용법
        </h1>
        <p className="text-sm text-muted-foreground">
          이 페이지는 Todo 앱의 기능과 사용 방법을 설명합니다.
        </p>
      </header>

      <nav aria-label="목차" className="rounded-2xl border bg-muted/40 p-4">
        <h2 className="mb-2 text-sm font-semibold">목차</h2>
        <ol className="grid list-decimal gap-1 pl-5 text-sm sm:grid-cols-2">
          {SECTIONS.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className="underline-offset-4 hover:underline">
                {s.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {SECTIONS.map((s, i) => (
        <section
          key={s.id}
          id={s.id}
          aria-labelledby={`${s.id}-title`}
          className="flex scroll-mt-4 flex-col gap-3 rounded-2xl border p-4 sm:p-5"
        >
          <h2 id={`${s.id}-title`} className="text-lg font-semibold">
            {i + 1}. {s.title}
          </h2>
          <ol className="flex list-decimal flex-col gap-1 pl-5 text-sm">
            {s.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          {s.tip && (
            <p className="rounded-xl bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
              💡 {s.tip}
            </p>
          )}
        </section>
      ))}
    </main>
  )
}
