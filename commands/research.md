# 1 · 조사

신규 B=null이면 기존 콘텐츠 파일을 찾지 않는다. M의 market.yaml, sources.yaml, scoring.yaml, queue.yaml 및 events.yaml·deferred.yaml의 관련 기록만 읽는다. 미완료 B의 candidates.yaml에 selected가 있으면 1~3을 건너뛰고 그 기사로 4부터 미완료 작업만 재개한다. 빈 대기열은 실제 웹 조회를 시작하는 조건이다.

1. pending에서 events·deferred와 중복되거나 발행 24시간 초과인 기사를 제거한다. 저장 평점 중 최신성만 발행 후 4.8시간마다 5에서 1씩 감점한다(최소 0). 점수는 Σ(가중치×평점)/5의 반올림이다. 최저점 미달은 rejected로 이동한다. scoring.yaml 기준은 변경하지 않는다.
2. 유효 대기 기사가 없거나 last_scan_at 이후 queue_refresh_hours가 지났을 때만 신규 조사한다. primary는 cursor를 목록 길이로 나눈 나머지 위치부터 순환해 최대 2회 조회한다. 최근 24시간 기사에서 광고·시각 불명·중복을 제외하고 매체별 2건씩 최대 4건을 먼저 평가한다. 접근 실패·유효 후보 4건 미만·최고점 미달이면 fallback도 같은 방식으로 1곳 조회한다. fallback이 없거나 불필요하면 조회한 목록에서 5번째 후보를 보충할 수 있다. 목록 총 3회, 신규 후보 총 5건, 실패 재시도 금지. 이미 본 사건은 건너뛰고 다음 미확인 기사로 이동한다. 후보의 최초 발행 시각은 시간대를 포함하고 event_id는 영문 소문자·숫자·하이픈으로 작성한다.
3. 신규 후보의 각 항목을 0~5점으로 평가한다. pending에는 event_id, title, url, published_at, ratings(배점 항목별 평점), score, reason만 저장한다. events·deferred·pending·rejected의 사건 ID·제목·URL(있는 항목)을 대조한다. 최저점 미달 후보의 event_id와 published_at만 rejected에 남긴다. 매번 rejected는 24시간 이내 최신 20건만 유지한다. 유효 후보를 합쳐 최고점순(동점은 최신순) 최대 queue_limit건을 남긴다. 목록 조사 시에만 last_scan_at(시간대 포함 현재 시각)과 cursor(+1)를 갱신한다. 실제 조회·평가 후에도 후보가 없으면 HOLD.
4. pending 1위(재개는 기존 selected)의 본문, secondary에서 찾은 해당 주제의 독립적인 2차 보도 1~2건, 공식 자료 최대 2건을 대조한다. 핵심 주장은 공식 원문 또는 독립 원천 2곳으로 검증한다. 전재는 한 원천이다. 반론과 한계를 확인한다. 2차 보도 접근 실패는 사유를 남기고 공식 원문이 있어야 진행한다. 신규 기사의 핵심 근거가 확인 불가하면 deferred.yaml에 사유를 남기고 해당 후보를 pending에서 제거한 뒤 HOLD로 종료한다. 저장 중단된 B의 재개 실패는 resume으로 보존한다. 다른 후보는 유지한다. 한 호출에 한 기사만 심층 검증한다.
5. 신규 B=contents/시장/YYYY-MM-DD-event_id를 만들며 기존 경로를 덮어쓰지 않는다. 재개는 미완료 B의 누락분만 저장한다. 아래 파일을 짧게 저장한다. 이전 글은 보존한다.

- candidates.yaml — date, ranked(선정 기사 포함 최대 5건, 점수·근거), selected, 독자의 질문
- evidence.yaml — sources(출처 ID, 매체·기관명, 원문 URL, 날짜, 원천, 선택적 verbatim), facts(사실 ID, 주장·단위·시점, 출처 ID), 반대 근거
- insight.yaml — 핵심 해석, 한계, 관전 조건, 소제목 질문과 연결된 사실 ID(기본 2~3개 소제목)
- writing-profile.yaml — 선정 후 읽은 M/writing.yaml 사본

verbatim은 실제 원문에서 직접 확인한 짧은 인용 한 문장만 선택해 저장한다. 생략 시 [...]로 표시한다. 요약·번역·검색 미리보기는 직접 인용하지 않는다. 추가 조회는 필요 없다.

신규 B를 만들 때만 active_content=B, checked 네 개를 false로 초기화하고 이전 완료 정보는 제거한다. 중간 저장 이력이 있으면 해당 B에서 이어간다. queue.yaml 변경분과 결과·상태를 함께 저장하고 검증한 경우에만 완료한다. 선택 후보는 발행까지 유지한다.
