# Todo Tutorial

[Claude Code Playbook](https://docs.claude-hunt.com) 강의에서 작은 할 일 앱을 직접 만들어 보며 Claude Code 쓰는 법을 배우는 연습용 저장소입니다.

## 관련 링크

- 강의 본문: https://docs.claude-hunt.com
- 수강생 결과물 공유: https://claude-hunt.com

## 기술 스택

- Next.js 16 (App Router, Turbopack)
- React 19
- Tailwind CSS v4
- shadcn/ui (radix-maia 스타일, taupe 베이스)
- TypeScript / ESLint / Prettier
- 패키지 매니저: bun 1.3.6

## 시작하기

처음 받은 개발자는 아래 순서대로 따라 하면 됩니다. 명령은 macOS·Linux 터미널, Windows의 PowerShell·Git Bash에서 모두 같습니다. 다른 경우에는 따로 적었습니다.

### 1. 준비물 설치

| 도구    | 버전                   | 확인 명령        |
| ------- | ---------------------- | ---------------- |
| Git     | 아무 최신 버전         | `git --version`  |
| Node.js | 20.9 이상 (Next.js 16) | `node --version` |
| bun     | 1.3.6                  | `bun --version`  |

Node.js는 [nodejs.org](https://nodejs.org)에서 LTS 버전을 설치합니다. `bun dev`는 내부에서 Next.js를 Node.js로 실행하고, bun도 npm으로 설치하므로 Node.js를 먼저 설치합니다.

bun은 Node.js를 설치한 뒤 npm으로 설치합니다.

```bash
npm install -g bun@1.3.6
```

설치가 끝나면 **터미널을 새로 열고** `bun --version`이 `1.3.6`을 출력하는지 확인합니다. 다른 설치 방법은 [bun.sh](https://bun.sh)를 참고합니다.

### 2. 저장소 받기

```bash
git clone https://github.com/mrbrianjeong/todo-tutorial.git
cd todo-tutorial
```

### 3. 의존성 설치

```bash
bun install
```

`bun.lock`에 적힌 버전대로 `node_modules`에 패키지를 설치합니다.

### 4. (선택) 환경 변수 설정

할 일 앱의 기본 기능은 환경 변수 없이 동작합니다. 아래 외부 연동 기능을 쓸 때만 설정합니다.

| 변수                                     | 쓰는 기능                        |
| ---------------------------------------- | -------------------------------- |
| `TMDB_API_KEY`                           | 영화·넷플릭스 개봉 일정 가져오기 |
| `KOPIS_API_KEY`                          | 연예인 공연 일정 가져오기        |
| `NEXT_PUBLIC_KAKAO_JS_KEY`               | 카카오톡 공유                    |
| `NAVER_CLIENT_ID`, `NAVER_CLIENT_SECRET` | 배경 사진 검색 (네이버 검색 API) |

`.env.example`을 `.env.local`로 복사한 뒤 필요한 값만 채웁니다. 키를 받는 주소는 `.env.example`에 적혀 있습니다. `.env.local`은 git에 올라가지 않습니다.

macOS·Linux·Git Bash:

```bash
cp .env.example .env.local
```

Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
```

값을 바꾼 뒤에는 개발 서버를 다시 시작해야 적용됩니다.

### 5. 개발 서버 실행

```bash
bun dev
```

터미널에 `✓ Ready`가 나오면 브라우저에서 [http://localhost:3000](http://localhost:3000)을 엽니다. 달력 화면이 보이면 성공입니다.

3000번 포트를 다른 프로그램이 쓰고 있으면 Next.js가 자동으로 3001처럼 다른 포트를 고릅니다. 이때는 터미널의 `Local:` 줄에 나온 주소를 엽니다. 서버는 터미널에서 `Ctrl+C`로 멈춥니다.

### 6. 동작 확인 (선택)

아래 명령이 모두 오류 없이 끝나면 개발 환경이 제대로 준비된 것입니다.

```bash
bun run test       # Vitest 테스트 실행
bun run typecheck  # 타입 검사
bun run lint       # ESLint 검사
```

## 자주 쓰는 스크립트

```bash
bun dev              # 개발 서버 실행 (Turbopack)
bun run build        # 프로덕션 빌드
bun run start        # 빌드 결과 실행 (먼저 build 필요)
bun run test         # 테스트 한 번 실행
bun run test:watch   # 파일이 바뀔 때마다 테스트 다시 실행
bun run lint         # ESLint
bun run typecheck    # tsc --noEmit
bun run format       # Prettier 포맷팅
bun run teams:update # 네이버 스포츠에서 팀 목록을 받아 data/sports-teams.txt 갱신
```

`bun run start`도 3000번 포트를 씁니다. 다른 포트를 쓰려면 `bun run start -- -p 3002`처럼 실행합니다.

## 문제 해결

- **`bun: command not found` 또는 `bun`을 실행할 수 없다는 오류**: bun을 설치한 뒤 터미널을 새로 열었는지 확인합니다. Windows에서 winget으로 설치한 bun이 실행되지 않으면 1단계의 `npm install -g bun@1.3.6`으로 다시 설치합니다.
- **`node`를 찾을 수 없다는 오류 또는 Next.js가 Node.js 버전을 요구하는 오류**: Node.js 20.9 이상을 설치하고 터미널을 새로 엽니다.
- **외부 일정·배경 검색에서 "설정되지 않았습니다" 메시지**: 4단계의 해당 환경 변수를 `.env.local`에 넣고 개발 서버를 다시 시작합니다.

## 레슨별 시작 브랜치

레슨마다 시작 시점의 코드를 `lesson/<레슨 이름>` 브랜치로 제공합니다. 레슨 본문이 안내하는 브랜치로 바꾼 뒤 따라가세요.

```shell
git checkout lesson/claude-md
```

## 컴포넌트 추가

shadcn/ui 컴포넌트는 다음과 같이 추가합니다.

```bash
bunx --bun shadcn@latest add button
```

`components/ui` 디렉토리에 컴포넌트가 추가됩니다.

## 컴포넌트 사용

```tsx
import { Button } from "@/components/ui/button"
```
