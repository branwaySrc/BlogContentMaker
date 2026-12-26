# 1B · 주제 선정

M/inbox.json과 M/scoring.json을 읽는다. M/events.json은 후보와 관련된 항목만 추려 본다. 기존 사건은 동일 event_id를 재사용한다. 주체·행동·대상 중심의 소문자 영숫자와 하이픈으로 정하고 매체·제목 변경으로 새 ID를 만들지 않는다. 기존 사건의 실제 변경·정정만 새 ID와 follow_up_of(부모 ID), update(달라진 사실)를 붙인다.

후보 각각에 event_id, question(독자가 검색할 질문), reason(시장에 미칠 영향과 원문에 더할 해설), ratings를 추가한다. 본문 전수 조사 없이 제목과 공개 요약에 근거해 0~5 정수를 준다. 0은 근거 없음, 3은 산업 단위, 5는 시장 전반 또는 이례적 규모다.
```json
{"impact":0,"scale":0,"connections":0,"credibility":0,"novelty":0,"continuity":0}
```
순서대로 영향·금액 규모·연관성·신뢰도·신규성·지속성이다. 최신성·합계·중복은 코드가 처리한다.

`node scripts/flow.mjs advance scoring`을 실행한다. HOLD면 이번 호출을 끝낸다. 아니면 반환된 경로의 command를 즉시 연다. 이후 B는 active_content다.
