# Word Play (kids-word-play)

유아용 영단어 학습 플랫폼입니다. 영어 단어를 입력하면 그림, 발음, 놀이가 자동으로 만들어집니다.
대상은 알파벳을 아는 4~7세이고, Android 태블릿을 우선으로 설계했으며 Android 휴대폰의 Chrome에서도 사용할 수 있습니다.

## 놀이 7종

| 놀이 | 내용 | 최소 단어 수 |
|---|---|---|
| 🃏 낱말 카드 | 그림, 단어, 발음 보기. 단어를 누르면 철자를 읽어 줌 | 1 |
| 👂 듣고 고르기 | 소리를 듣고 그림 4개 중 하나 고르기 | 2 |
| 🔤 첫 글자 찾기 | `_obot` 빈칸에 들어갈 알파벳 고르기 | 1 |
| 🧩 철자 퍼즐 | 섞인 알파벳을 순서대로 눌러 단어 완성. 두 번 틀리면 힌트 | 1 |
| 🏴‍☠️ 해적선 대포 | 발음을 듣고 물 위로 떠오른 단어 잠수함 맞히기 | 2 |
| ⚔️ 낱말 베기 | 발음을 듣고 내려온 그림·단어 카드 중 정답 베기 | 2 |
| 👾 몬스터 새총 | 발음을 듣고 다가오는 몬스터 중 맞는 단어를 입은 몬스터 고르기 | 2 |

한 판은 최대 10문제이고, 틀려도 감점 없이 다시 시도할 수 있습니다.

## 놀이 설정

단어장의 놀이 선택 화면에서 **⚙️**를 누르면 **태블릿용 / 휴대폰용**과 **그림 보기 / 그림 가리기**를 고를 수 있습니다. 설정은 이 브라우저에 저장되며 모든 놀이에 적용됩니다. 그림 가리기를 선택하면 듣고 고르기의 선택지가 영어 단어로 바뀌고, 다른 놀이의 그림 힌트도 표시되지 않습니다.

## 단어 입력 형식

```
apple 사과
banana - 바나나, cat, dog
ice cream: 아이스크림
```

- 한 줄에 하나씩 쓰거나 쉼표로 구분합니다. 한글 뜻은 선택입니다.
- 단어와 일치하는 그림을 Twemoji와 OpenMoji에서 찾아 붙입니다. 둘 다 없으면 OpenClipart 검색 결과에서 첫 컬러 그림을 넣고, 컬러 후보가 없으면 첫 글자 타일을 표시합니다.
- **그림 고르기**에서 다른 OpenClipart 컬러 그림을 선택하거나 그림을 뺄 수 있습니다. 📷 버튼은 사진 업로드에 사용합니다.

## 이모지 이미지 출처

- [Twemoji](https://github.com/jdecked/twemoji) 그래픽은 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)입니다.
- [OpenMoji](https://openmoji.org/) 그래픽은 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)입니다.
- 그림 파일은 jsDelivr에서 버전을 고정해 불러옵니다. 단어 검색은 앱에 포함된 목록으로 진행합니다.
- 목록을 갱신하려면 OpenMoji 릴리스의 `data/openmoji.json`과 두 릴리스의 GitHub 재귀 Git tree JSON을 받아 아래 명령을 실행합니다. `src/lib/emojiArtwork.ts`의 이미지 URL 버전도 함께 맞춥니다.

```bash
python3 scripts/index-emoji-artwork.py openmoji.json twemoji-tree.json openmoji-tree.json > src/lib/emoji-artwork.json
```

## 현재 구조 (1단계 MVP)

- Vite, React, TypeScript로 만든 사이트입니다. Cloudflare Worker는 OpenClipart 검색을 제공하고 SQLite 기반 Durable Object에 단어장을 저장합니다. Workers Free 플랜을 지원합니다.
- 단어장은 먼저 브라우저에 저장하고, 서버에 자동 동기화합니다. 홈에서 **백업·복구 → 코드 복사**를 눌러 코드를 보관하면 브라우저를 초기화한 뒤나 다른 기기에서도 같은 단어장을 불러올 수 있습니다. 서버에 저장됐는지는 홈에서 확인할 수 있습니다.
- 발음은 브라우저 내장 음성 합성(Web Speech API)을 쓰고, 효과음은 Web Audio로 합성합니다.

```
src/
  lib/          # 단어 파싱, 이모지 사전, 음성, 효과음, 저장소, 라우터
  components/   # WordPicture(그림), GameFrame(상단바·진행도·완료 화면)
  pages/        # 홈, 단어장 편집, 놀이 선택
  games/        # 놀이 7종 + registry.ts (새 놀이는 여기에 등록)
```

## 개발

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # 결과물은 dist/
```

## 배포 (Cloudflare Workers)

| 설정 | 값 |
|---|---|
| Framework preset | None (또는 Vite) |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Node 버전 | `.nvmrc`에 지정 (22) |

`main` 브랜치에 push하면 Cloudflare Workers에서 빌드 및 배포합니다. 로컬에서 이미지 검색과 서버 저장을 확인하려면 `npm run build` 후 `npx wrangler dev`를 실행합니다. 포트 4178에서 실행한 Worker에 대해 `node scripts/e2e-library.cjs`로 저장과 복구를 검증할 수 있습니다.

## 다음 단계 (예정)

- Cloudflare Workers AI로 그림과 발음을 생성하고, 결과를 R2에 캐싱
- D1에 단어장을 저장하고 링크로 공유
- 아이별 학습 기록과 부모·선생님용 리포트, 인쇄용 워크시트
