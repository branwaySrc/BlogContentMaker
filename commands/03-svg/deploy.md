# Stage 3 안에서만 배포

1. 세 checked가 true이고 양쪽 상태가 일치할 때만 진행한다. 대상은 방금 저장한 Stage 3 SHA다. 재호출이면 `git log -1 --format=%H -- <active_content>/workflow.json` 또는 GitHub의 `Release <active_content>` 커밋에서 main 이력과 해당 사본을 대조한다. 임의의 최신 SHA로 바꾸지 않는다.
2. Vercel team_9pqrrqkFXpmTY9vGpTrBxWBd / blogcontentmaker (prj_R67PU4oE2QyNrJzjqwyZq9v3qze2)의 **해당 SHA + production**만 조회한다. Git 자동 배포는 꺼 둔다. 조회 실패 시 신규 요청하지 않는다.
3. READY면 중복 요청하지 않는다. 진행 중이면 같은 배포를 확인한다. 없으면 정확한 SHA로 한 번 요청한다. ERROR/CANCELED는 원인을 보고하고 다음 호출에서 해결된 경우에만 재시도한다. 권한·한도·시간 초과 시 SHA와 상태를 보고한다. READY 전에는 새 글·기사 조사·SVG 재작업을 시작하지 않는다.
4. 이번 호출에서 제작·요청·대기·재시도를 했다면 결과와 SHA를 보고하고 종료한다. **새 호출 시작부터 READY**였고 이전 글 산출물과 상태가 보존됐으면 같은 호출에서 `node scripts/flow.mjs start <READY_SHA>`의 command로 신규 1단계만 실행한다. GitHub만 쓰면 시장 상태만 active_content null, checked 모두 false, research.step discovery로 초기화하고 editorial_blobs를 제거한다. 첫 command를 연다. 별도 배포 단계나 상태 커밋은 없다. 공개 사이트 확인은 사용자에게 맡긴다.
