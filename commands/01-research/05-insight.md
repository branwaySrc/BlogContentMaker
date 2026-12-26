# 1E · 집필용 인사이트

추가 검색 없이 이번 사건의 사실과 연결 정보를 압축한다. B/insight.json에 다음을 쓴다.

- thesis는 사건이 대상 시장에 전달되는 경로와 중요한 이유를 2~3문장으로 설명한다. 사실과 해석을 구분한다.
- thesis, risk, watch는 각각 비어 있지 않은 문자열 하나다. 여러 항목은 문장으로 잇는다.
- risk는 반론·불확실성, watch는 다음에 확인할 일정과 조건이다. 확인되지 않은 수혜나 방향을 단정하지 않는다.
- fact_ids는 모든 핵심 근거를 포함한 ID 배열, node_ids는 실제 사용한 연결 ID 배열이다. 연결 자료가 있으면 하나 이상을 쓴다.

B/research.json에 candidates.json의 date, 기사 title, angle, outline, companies(기업명·시장·티커·검증된 링크·근거 ID), visual_strategy, visual_references를 짧게 쓴다. 원천 전문과 중복 요약은 넣지 않는다. 수치 기준일과 원천 한계를 명시한다.

[저장](../save.md)의 finish 1로 이번 호출을 끝낸다. 원고는 다음 호출에서 작성한다.
