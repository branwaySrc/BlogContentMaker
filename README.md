# BlogContentMaker

새 채팅에 한 번 입력하세요.

> GitHub 커넥터로 https://github.com/branwaySrc/BlogContentMaker 의 work 브랜치 AGENT.md를 읽고 대기해 줘. 이후 run content마다 최신 work 상태에 따라 한 단계만 실행하고 저장·검증해 줘.

- 한국은 `run content`, 미국은 `run content us`. 웹 검색과 GitHub 읽기·쓰기가 필요합니다.
- ① 후보 수집 → ② 채점 → ③ 검증 → ④ 해석·관련 기업 → ⑤ 집필 → ⑥ SVG → ⑦ 점검·HTML 발행
- 기사·대기열은 YAML, 진행 상태는 workflow.json입니다. 유효한 대기열은 ③부터 이어갑니다. ⑦에서만 main에 발행하고 Vercel이 배포합니다.
- 성공 또는 HOLD 후 같은 명령을 입력하세요. 오류가 발생하면 실제 오류와 마지막 확인 작업을 확인하세요. 결과는 자연어로 보고합니다.
- 문체 변경 예시 — `mode host 다음 한국 글부터 질문으로 시작해 줘.`
