# 1 · 조사

M의 market.json, sources.json, scoring.json과 events.json·deferred.json의 관련 기록만 확인한다. 아래를 한 호출에 처리한다.

1. primary 링크에서 최근 24시간 기사 최대 5건을 실제 조회한다. 광고·시각 불명·중복 사건은 제외한다. 후보마다 제목, URL, 최초 발행 시각(시간대 포함), 영문 소문자·숫자·하이픈 event_id를 기록한다.
2. 항목별 0~5점으로 평가한다. 최신성은 4.8시간마다 5에서 1씩 감점한다. 점수는 Σ(가중치×평점)/5를 반올림한다. 중복 사건은 events·deferred와 제목·URL·사건 ID를 대조한다. 최고점부터, 동점은 최신순으로 본다. 최저점 미달이거나 유효 후보가 없으면 새 글 없이 HOLD로 종료한다.
3. 1위의 본문, secondary의 독립적인 2차 보도 1~2건과 공식 자료 최대 2건을 대조한다. 핵심 주장은 공식 원문 또는 독립 원천 2곳으로 검증한다. 전재는 한 원천이다. 반론과 한계를 확인한다. 2차 보도 접근 실패는 사유를 남기고 공식 원문이 있어야 진행한다. 확인 불가한 핵심은 보류 목록에 사유를 남기고 무리하게 진행하지 않는다.
4. B=contents/시장/YYYY-MM-DD-event_id를 새로 만든다. 기존 경로는 덮어쓰지 않는다. 아래 파일을 짧게 저장한다. 이전 글의 상태는 그대로 둔다.

- candidates.json — date, ranked(점수·근거 포함), selected, 독자의 질문
- evidence.json — sources(출처 ID, 기관명, URL, 날짜, 원천), facts(사실 ID, 주장·단위·시점, 출처 ID), 반대 근거
- insight.json — 핵심 해석, 한계, 관전 조건, 소제목 질문과 연결된 사실 ID(기본 2~3개 소제목)
- writing-profile.json — M/writing.json 사본

신규 시작 시 active_content=B, checked 네 개를 false로 초기화하고 이전 완료 정보는 제거한다. 중간 저장 이력이 있으면 해당 B에서 이어간다. 검증한 경우에만 1단계를 완료한다.
