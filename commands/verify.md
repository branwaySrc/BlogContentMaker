# 3 · 한 기사만 검증

먼저 M/queue.yaml의 pending 1위 URL을 연다. M/sources.yaml의 secondary 보도 1~2건, official 등 공식 자료 최대 2건을 대조한다. 핵심은 공식 원문 또는 독립 원천 2곳으로 검증한다. 같은 원천·전재는 하나다. 2차 보도가 없으면 사유와 공식 원문이 필요하다.
- 근거 부족은 해당 후보만 M/queue.yaml의 pending에서 빼고 M/deferred.yaml에 event_id·title·url·published_at·사유를 기록한다. B 없이 HOLD(EVIDENCE_UNVERIFIED), 다음 후보가 있으면 next=3, 없으면 1. 필수 도구 자체가 작동하지 않으면 후보를 유지하고 ERROR.
- 검증 성공 시 새 B=contents/시장/YYYY-MM-DD-event_id(시장 날짜). 덮어쓰기 금지. B/candidates.yaml에 date, ranked(상위 5건 점수·근거), selected(1위 객체 전체, 문자열 금지), reader_question을 둔다.
- B/evidence.yaml에 sources(ID·매체·URL·일자·원천), facts(ID·주장·단위·시점·출처 ID), 반대 근거를 쓴다. verbatim은 확인한 원문 한 문장만 선택 저장. selected는 발행까지 pending에 둔다. next=4.
