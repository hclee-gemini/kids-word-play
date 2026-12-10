# Word Play 프로젝트 인수인계 문서

마지막 갱신: 2026-12-07 · 기준 커밋: `557a0ff` (main)

새 세션은 이 문서를 먼저 읽고 "5. 해야 할 일"의 위에서부터 이어가면 됩니다.

## 1. 한눈에 보기

- **목표:** 영어 단어를 입력하면 그림, 발음, 여러 놀이를 자동으로 만들어 주는 유아용 영단어 웹서비스
- **저장소:** https://github.com/hclee-gemini/kids-word-play (기본 브랜치 `main`)
- **인프라:** GitHub + Cloudflare Pages (무료). `main`에 push하면 자동 배포되도록 사용자가 연결함
- **현재 단계:** 놀이 7종과 단어장 편집이 동작함. Cloudflare Worker로 OpenClipart 검색과 복구 코드 기반 단어장 서버 저장을 제공함
- **사용자와의 소통:** 한국어. 설계와 기획은 대화하면서 결정하는 방식

## 2. 확정된 결정과 가정

사용자가 직접 정한 것과, 제가 기본값으로 가정하고 진행한 것을 구분해 둡니다.

| 항목 | 내용 | 근거 |
|---|---|---|
| 인프라 | GitHub + Cloudflare (무료 테스트) | 사용자가 정함 |
| 대상 연령 | 알파벳을 아는 아이 (4~7세로 가정) | 사용자: "알파벳은 알고 있고" |
| 기기 | Android 태블릿 우선, Android 휴대폰 Chrome 지원 | 사용자가 정함 |
| 입력하는 사람 | 부모 또는 선생님 | **가정.** 사용자가 답하지 않음 |
| 단어 입력 | 영어 단어 + 선택적 한글 뜻 | **가정** |
| 그림 | Twemoji, OpenMoji, OpenClipart 컬러 그림 자동 검색, 사진 업로드 | 사용자가 정함 |
| 발음 | 브라우저 내장 음성(Web Speech API) | **가정.** 무료, 서버 불필요 |
| 기술 스택 | Vite + React 18 + TypeScript | 제가 제안. 사용자가 반대하지 않음 |

가정한 항목은 사용자가 실제로 써 본 뒤 바뀔 수 있으니, 바꾸자고 하면 그대로 반영합니다.

## 3. 설계

### 3.1 구조

```
src/
  main.tsx, App.tsx      # 진입점. App이 해시 라우트를 보고 페이지를 고름
  styles.css             # 전체 스타일 한 파일. 색은 :root 변수
  lib/
    types.ts             # Word, WordSet
    parse.ts             # 입력 텍스트 -> Word[] (줄바꿈, 쉼표, 세미콜론 구분)
    emoji.ts             # 영어 단어 -> 이모지 사전(약 330개) + 복수형 처리
    storage.ts           # localStorage 저장소 + useWordSets() 훅
    router.ts            # 해시 라우터: useRoute(), go()
    speech.ts            # speak(), spell() (브라우저 TTS)
    sfx.ts               # Web Audio로 합성한 효과음 (파일 없음)
    utils.ts             # uid, shuffle, pickOthers, resizeImage
  components/
    WordPicture.tsx      # 그림 표시: 사진 > 선택된 OpenClipart 그림 또는 이모지 카탈로그 > 첫 글자 타일
    GameFrame.tsx        # 상단바, 별 진행도, 완료 화면, 색종이, 버튼
  pages/                 # Home, EditSet, SetHub
  games/                 # 놀이 7종 + registry.ts + useRounds.ts
scripts/e2e-smoke.cjs    # Playwright 전체 놀이 통과 테스트
```

### 3.2 데이터 모델

```ts
Word    { id, text, meaning?, emoji?, image?, clipartId? }   // image는 320px JPEG data URL
WordSet { id, title, words: Word[], createdAt, updatedAt }
```

단어장은 브라우저의 `kwp.sets.v1`에 저장한 뒤 Cloudflare SQLite Durable Object에 동기화합니다. 브라우저 데이터가 지워지면 보관한 복구 코드로 서버 단어장을 다시 불러옵니다. 화면과 그림 난이도 설정은 `kwp.play-settings.v1`에 저장하며 모든 단어장의 놀이에 적용합니다. 처음 열면 과일과 동물 샘플 단어장 2개가 들어갑니다.
이전 버전의 브라우저 단어장은 같은 키에서 읽어 서버 저장 대기 목록으로 옮깁니다.

### 3.3 라우팅

해시 라우터입니다. 정적 호스팅에서 새로고침해도 404가 나지 않게 하려는 선택입니다.

| 경로 | 화면 |
|---|---|
| `#/` | 단어장 목록 |
| `#/new` | 새 단어장 |
| `#/edit/:id` | 단어장 고치기 |
| `#/set/:id` | 놀이 선택 |
| `#/play/:id/:gameId` | 놀이 |

### 3.4 새 놀이 추가하는 법

1. `src/games/NewGame.tsx`를 만듭니다. `GameProps`(`set`, `onRestart`)를 받고, `GameFrame`으로 감쌉니다.
2. `src/games/registry.ts`의 `GAMES` 배열에 항목을 추가합니다. 놀이 선택 화면에는 자동으로 나타납니다.
3. 한 판을 10문제로 끊는 놀이는 `useRounds(words)`를 쓰면 됩니다.

### 3.5 놀이 7종

| id | 이름 | 핵심 동작 |
|---|---|---|
| `cards` | 낱말 카드 | 그림이나 단어를 누르면 발음, 단어를 누르면 철자 읽기 |
| `listen` | 듣고 고르기 | 소리를 듣고 그림 4개 중 선택 |
| `first` | 첫 글자 찾기 | 첫 글자 3지선다. 그림 없는 단어는 `?` 타일 (정답 노출 방지) |
| `spell` | 보물상자 | 그림과 발음으로 단어를 맞힘. 맞힌 글자마다 상자가 조금씩 열리고, 완성하면 보물이 나옴. 2번 틀리면 힌트 |
| `balloon` | 해적선 대포 | 발음을 들으면 단어 잠수함이 떠오름. 정답 잠수함을 누르면 물보라와 함께 가라앉음. 2번 틀리면 그림 힌트 |
| `slice` | 낱말 베기 | 발음이 끝나면 그림과 단어 카드가 떨어짐. 맞는 카드를 누르면 두 조각으로 갈라짐 |
| `monsters` | 몬스터 새총 | 복도 안쪽에서 달려오는 몬스터의 가슴 그림과 단어를 보고 선택. 정답을 맞히면 플레이어가 전진 |

공통 규칙: 틀려도 감점이 없고, 맞을 때까지 다시 고를 수 있습니다. 정답이면 효과음과 별로 알려 줍니다.

### 3.6 구현하며 지킨 규칙

- 터치 대상은 넉넉하게(최소 52px, 놀이 버튼은 100px 이상)
- 라운드가 바뀔 때의 상태 초기화는 `useEffect`가 아니라 렌더 중 `roundId` 비교로 처리함 (깜빡임 방지)
- 애니메이션은 `prefers-reduced-motion`을 존중함
- 이모지 SVG는 jsDelivr에서, Jua와 Fredoka는 Google Fonts에서 불러옴

## 4. 한 일 (완료)

- GitHub 계정 연결, 비공개 저장소 `hclee-gemini/kids-word-play` 생성
- Vite + React + TS 프로젝트 구성, 빌드 통과(`npm run build`)
- 단어 입력(`apple 사과`, `ice cream - 아이스크림` 등), 단어장 편집, 사진 업로드와 이모지 직접 지정
- 놀이 7종 구현
- 효과음, 별 효과, 완료 화면(색종이)
- 브라우저 테스트: iPad 크기(1180x820)에서 6개 놀이를 끝까지 통과, 폰(390x844)에서 가로 넘침 없음, 콘솔 오류 없음
  - 테스트 중 고친 문제: 그림 없는 긴 단어가 중간에서 잘림, 첫 글자 놀이에서 정답 글자가 타일에 노출됨
- 이 문서와 `README.md`, `CLAUDE.md` 정리

## 5. 해야 할 일

### 5.1 먼저 확인할 것 (사용자 도움 필요)

1. **Cloudflare 배포 확인.** push 후 2분간 GitHub 커밋에 Cloudflare 빌드 상태가 나타나지 않았고, 이 세션은 배포 정보를 읽을 권한이 없어 확인하지 못했습니다.
   - 사용자에게 `*.pages.dev` 주소, 또는 Cloudflare의 빌드 오류 메시지를 받을 것
   - 새 Cloudflare 화면은 Workers가 기본일 수 있음. Workers로 연결됐다면 `wrangler.jsonc`(정적 에셋 설정)를 추가해야 함
   - Pages 설정값: Build command `npm run build`, Output `dist`, Node 22
2. **실제 Android 태블릿과 휴대폰에서 Chrome 확인.** 자동 테스트로는 소리를 들을 수 없었습니다. 확인할 것:
   - 발음 음성이 자연스러운지, 기기에 영어 음성이 있는지
   - 첫 자동 발음과 🔊 버튼을 눌렀을 때의 발음, 놀이 효과음 재생 여부
   - 이모지 모양은 기기마다 다름
3. **가정한 항목 확인** (2장 표). 특히 사용자가 부모인지 선생님인지, 연령대를 확정할 것

### 5.2 2단계: 서버와 AI 생성

- Cloudflare Workers(Hono) + D1 + R2 구성, `wrangler.jsonc` 추가
- 읽기 전용 **공유 링크**와 JSON 내보내기·가져오기
- Workers AI로 단어별 그림 생성(스타일 일관성 확인 필요), TTS로 발음 생성, 결과는 R2에 캐싱해서 같은 단어는 다시 만들지 않기
- 그림이 이모지에 없는 단어의 처리: AI 생성 또는 이미지 검색
- 한글 뜻 자동 채우기 (선택)
- 사진 업로드를 localStorage의 data URL에서 R2로 이전
- AI로 만든 이미지가 아이에게 적합한지 걸러내는 방법 정하기

### 5.3 3단계: 계정과 학습 기록

- 로그인, 아이별 프로필
- 학습 기록(맞춘 횟수, 어려워하는 단어)과 부모, 선생님용 리포트
- 어려운 단어를 더 자주 내는 적응형 출제
- 인쇄용 워크시트(PDF): 따라 쓰기, 색칠하기, 선 잇기
- 선생님용: 반 단위 단어장 공유

### 5.4 놀이와 품질 개선 후보

- 놀이 추가: 빙고, 숨은 그림 찾기, 끌어다 놓기 철자, 단어-그림 선 잇기
- 설정: 효과음과 발음 속도, 한 판 문제 수, 한글 뜻 표시 여부
- 아이가 실수로 나가거나 지우지 않도록 부모용 잠금(단어장 편집과 삭제)
- 홈 화면에 추가하는 PWA와 오프라인 사용
- 이모지 사전 확장, 다중 의미 단어 처리
- 테스트: 단위 테스트(parse, emoji)와 `scripts/e2e-smoke.cjs`를 CI(GitHub Actions)에 연결
- 접근성: 소리 없이도 진행 가능한지, 색 대비 점검

## 6. 알려진 한계

- 브라우저 데이터를 지우기 전에 홈에서 서버 저장 완료를 확인하고 복구 코드를 따로 보관해야 함
- localStorage 용량(약 5MB) 때문에 사진을 많이 올리면 저장이 실패함. 이때 오류 메시지는 표시함
- 영어로 시작하지 않는 항목(한글만 입력 등)은 건너뜀. 편집 화면에 안내 문구가 나옴
- 이모지와 OpenClipart 컬러 그림을 찾지 못하면 첫 글자 타일로 표시됨
- 발음은 기기의 영어 음성을 우선 사용함. 재생이 시작되지 않거나 오류가 나면 다른 음성 경로로 한 번 재시도하고, 계속 실패하면 화면에 기기 음성 설정 안내를 표시함
- 자동 테스트가 소리를 검증하지 못함

## 7. 개발과 테스트 방법

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # tsc + vite build -> dist/
npm run preview -- --port 4173 --strictPort
```

전체 놀이 통과 테스트 (이 환경처럼 Playwright가 설치된 곳에서):

```bash
npm run build && (npx vite preview --port 4173 --strictPort &)
mkdir -p /tmp/shots/tablet /tmp/shots/phone
node scripts/e2e-smoke.cjs /tmp/shots/tablet
node scripts/e2e-smoke.cjs /tmp/shots/phone phone
```

- Android Chrome을 에뮬레이션하며 태블릿(1180×820), 휴대폰(360×800) 모드에서 각각 새 단어장 생성과 놀이 7종을 터치로 검증합니다.
- 화면 가로 넘침, 놀이 미완료, 콘솔 오류가 있으면 테스트가 실패합니다. 실제 발음과 효과음은 Android 기기에서 확인합니다.
- 설치된 Chromium을 쓰려면 `CHROMIUM_PATH`에 실행 파일 경로를 지정할 수 있습니다.

## 8. 작업 규칙 메모

- 커밋은 `main`에 직접 합니다 (사용자가 PR을 요청하지 않음). PR은 사용자가 요청할 때만 만듭니다.
- 이 환경에서 GitHub는 REST API만 되고 GraphQL은 막혀 있습니다 (`gh repo create`는 실패, `gh api -X POST user/repos`는 성공).
- 비밀 정보(API 토큰, Cloudflare 키)는 저장소에 넣지 않습니다. Cloudflare는 Git 연동 방식이라 토큰이 필요 없습니다.
