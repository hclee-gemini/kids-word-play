# kids-word-play

유아용 영단어 학습 웹서비스 (Vite + React + TypeScript, Cloudflare Pages 배포).
사용자와는 한국어로 소통합니다.

**작업 시작 전에 `docs/PROJECT.md`를 읽으세요.** 설계, 완료한 일, 해야 할 일, 확정된 결정과 가정이 정리되어 있습니다.

## 자주 쓰는 명령

- `npm run dev`: 개발 서버
- `npm run build`: 타입 검사와 빌드 (커밋 전에 통과시킬 것)
- `node scripts/e2e-smoke.cjs <출력폴더> [phone]`: 7개 놀이 전체 통과 테스트 (먼저 `vite preview --port 4173`)

## 규칙

- 대상은 4~7세 유아이고 Android 태블릿이 우선이며 Android 휴대폰 브라우저도 지원합니다. 터치 대상은 크게, 글은 적게, 틀려도 감점 없이 합니다.
- 새 놀이는 `src/games/`에 만들고 `registry.ts`에 등록합니다.
- 놀이 라운드 간 상태 초기화는 `useEffect`가 아니라 렌더 중 `roundId` 비교로 처리합니다.
- 그림 없는 단어가 정답을 노출하지 않도록 `WordPicture`의 `fallback` 옵션을 씁니다.
- 비밀 정보는 저장소에 넣지 않습니다.
