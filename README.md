# BlogContentMaker

새 채팅에 아래 문장을 한 번 붙여 넣으세요.

> https://github.com/branwaySrc/BlogContentMaker 의 work에서 AGENT.md를 읽고, 앞으로 run content를 입력할 때마다 work 브랜치의 진행 상태에 따라 한 단계만 직접 수행하고 저장해 줘. 지금은 지침만 확인해 줘.

- `run content`는 한국, `run content us`는 미국 뉴스를 다룹니다. 웹 검색과 GitHub 읽기·쓰기가 필요합니다.
- ① 뉴스 조사·선정 → ② 원고 작성 → ③ SVG 제작 → ④ SVG 점검·개선과 HTML 발행
- 신규 기사 데이터와 후보 대기열은 YAML로 저장합니다. 대기열의 유효 후보부터 제작하며 기존 발행본은 유지합니다.
- `success:true`를 확인하고 다시 입력하세요. 실패하면 같은 단계에서 이어갑니다.
- 초안은 work에 저장합니다. ④에서만 main에 반영하고 Vercel이 public을 배포합니다.
- 변경 예시 — `mode host 다음 한국 글부터 도입을 질문으로 시작하고 핵심 요약은 3개로 해 줘.`
