"use client"

import * as React from "react"
import { X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { MAX_SHARE, shareSummary, shareUrl } from "@/lib/share"
import type { Todo } from "@/lib/todo"

const KAKAO_KEY = process.env.NEXT_PUBLIC_KAKAO_JS_KEY
const KAKAO_SDK = "https://t1.kakaocdn.net/kakao_js_sdk/2.7.4/kakao.min.js"

type KakaoSdk = {
  isInitialized: () => boolean
  init: (key: string) => void
  Share: { sendDefault: (options: unknown) => void }
}

function loadKakao(): Promise<KakaoSdk> {
  const get = () => (window as unknown as { Kakao?: KakaoSdk }).Kakao
  return new Promise((resolve, reject) => {
    const ready = () => {
      const k = get()
      if (!k) return reject(new Error("카카오 SDK를 불러오지 못했습니다."))
      if (!k.isInitialized()) k.init(KAKAO_KEY!)
      resolve(k)
    }
    if (get()) return ready()
    const script = document.createElement("script")
    script.src = KAKAO_SDK
    script.async = true
    script.onload = ready
    script.onerror = () => reject(new Error("카카오 SDK를 불러오지 못했습니다."))
    document.head.appendChild(script)
  })
}

export function ShareDialog({
  title,
  todos,
  onClose,
}: {
  title: string
  todos: Todo[]
  onClose: () => void
}) {
  const [message, setMessage] = React.useState("")

  React.useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])

  const canNativeShare = typeof navigator !== "undefined" && "share" in navigator

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl(todos))
      setMessage("링크를 복사했습니다.")
    } catch {
      setMessage("복사하지 못했습니다. 브라우저 권한을 확인하세요.")
    }
  }

  async function kakao() {
    try {
      const sdk = await loadKakao()
      const url = shareUrl(todos)
      sdk.Share.sendDefault({
        objectType: "text",
        text: shareSummary(title, todos),
        link: { mobileWebUrl: url, webUrl: url },
        buttonTitle: "일정 보기",
      })
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "카카오톡 공유에 실패했습니다.")
    }
  }

  async function nativeShare() {
    try {
      await navigator.share({ title, text: shareSummary(title, todos), url: shareUrl(todos) })
    } catch {
      // 사용자가 취소한 경우 등은 무시한다
    }
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="일정 공유"
        onClick={(e) => e.stopPropagation()}
        className="flex w-full max-w-sm flex-col gap-3 rounded-2xl bg-background p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">일정 공유</h2>
          <Button variant="ghost" size="icon-sm" aria-label="닫기" onClick={onClose}>
            <X />
          </Button>
        </div>
        <p className="text-sm">
          {title} · 일정 {todos.length}개
        </p>
        {todos.length > MAX_SHARE && (
          <p className="text-xs text-muted-foreground">
            링크 길이 때문에 앞의 {MAX_SHARE}개만 공유됩니다.
          </p>
        )}
        <pre className="max-h-40 overflow-auto rounded-xl bg-muted p-3 text-xs whitespace-pre-wrap">
          {todos.length ? shareSummary(title, todos) : "공유할 일정이 없습니다."}
        </pre>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={kakao} disabled={!KAKAO_KEY || todos.length === 0}>
            카카오톡
          </Button>
          <Button size="sm" variant="outline" onClick={copyLink} disabled={todos.length === 0}>
            링크 복사
          </Button>
          {canNativeShare && (
            <Button size="sm" variant="outline" onClick={nativeShare} disabled={todos.length === 0}>
              다른 앱으로 공유
            </Button>
          )}
        </div>
        {!KAKAO_KEY && (
          <p className="text-xs text-muted-foreground">
            카카오톡 공유를 쓰려면 .env.local에 NEXT_PUBLIC_KAKAO_JS_KEY를 설정하고 개발 서버를 다시 시작하세요.
          </p>
        )}
        {message && <p className="text-sm">{message}</p>}
      </div>
    </div>
  )
}
