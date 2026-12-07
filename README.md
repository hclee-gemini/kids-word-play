# Word Play (kids-word-play)

유아용 영단어 학습 플랫폼입니다. 영어 단어를 입력하면 그림, 발음, 놀이가 자동으로 만들어집니다.
대상은 알파벳을 아는 4~7세이고, Android 태블릿을 우선으로 설계했으며 Android 휴대폰의 Chrome에서도 사용할 수 있습니다.

## 놀이 6종

| 놀이 | 내용 | 최소 단어 수 |
|---|---|---|
| 🃏 낱말 카드 | 그림, 단어, 발음 보기. 단어를 누르면 철자를 읽어 줌 | 1 |
| 👂 듣고 고르기 | 소리를 듣고 그림 4개 중 하나 고르기 | 2 |
| 🧠 짝 맞추기 | 오른쪽에 강조된 영어 단어의 발음을 듣고 왼쪽에서 그림 고르기 (최대 6쌍) | 2 |
| 🔤 첫 글자 찾기 | `_obot` 빈칸에 들어갈 알파벳 고르기 | 1 |
| 🧩 철자 퍼즐 | 섞인 알파벳을 순서대로 눌러 단어 완성. 두 번 틀리면 힌트 | 1 |
| 🎈 풍선 터뜨리기 | 들리는 단어가 적힌 풍선 터뜨리기 | 2 |

한 판은 최대 10문제이고, 틀려도 감점 없이 다시 시도할 수 있습니다.

## 단어 입력 형식

```
apple 사과
banana - 바나나, cat, dog
ice cream: 아이스크림
```

- 한 줄에 하나씩 쓰거나 쉼표로 구분합니다. 한글 뜻은 선택입니다.
- 흔한 단어 약 300개는 이모지 그림이 자동으로 붙습니다.
- 그림이 없는 단어는 📷 버튼으로 사진을 올리거나 이모지를 직접 적을 수 있습니다.

## 현재 구조 (1단계 MVP)

- Vite, React, TypeScript로 만든 정적 사이트입니다. 서버는 없습니다.
- 단어장은 브라우저 localStorage에 저장되며 기기 간 공유는 아직 안 됩니다.
- 발음은 브라우저 내장 음성 합성(Web Speech API)을 쓰고, 효과음은 Web Audio로 합성합니다.

```
src/
  lib/          # 단어 파싱, 이모지 사전, 음성, 효과음, 저장소, 라우터
  components/   # WordPicture(그림), GameFrame(상단바·진행도·완료 화면)
  pages/        # 홈, 단어장 편집, 놀이 선택
  games/        # 놀이 6종 + registry.ts (새 놀이는 여기에 등록)
```

## 개발

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # 결과물은 dist/
```

## 배포 (Cloudflare Pages)

| 설정 | 값 |
|---|---|
| Framework preset | None (또는 Vite) |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Node 버전 | `.nvmrc`에 지정 (22) |

`main` 브랜치에 push하면 운영 URL로 배포되고, 다른 브랜치는 미리보기 URL이 생깁니다.

## 다음 단계 (예정)

- Cloudflare Workers AI로 그림과 발음을 생성하고, 결과를 R2에 캐싱
- D1에 단어장을 저장하고 링크로 공유
- 아이별 학습 기록과 부모·선생님용 리포트, 인쇄용 워크시트
