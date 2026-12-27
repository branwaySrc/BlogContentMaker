# 1 · 후보 수집

기존 글·조사 파일은 필요 없다. M/sources.yaml의 primary를 cursor % 목록 길이부터 순환해 최대 2곳 웹 조회한다. 최근 24시간만 본다. 광고·시각 불명·미래·중복은 제외한다. events.yaml·deferred.yaml·pending·rejected의 ID, URL, 유사 제목과 대조한다.
- 매체별 2건씩 모은다. 부족·접근 실패 또는 점수 미달 대비 예비 1건은 fallback 1곳을 같은 방식으로 순환 조회해 보충한다. fallback이 없으면 본 목록에서 보충한다. 목록 최대 3회, 총 5건, 실패 재시도 금지.
- M/candidates.yaml을 scanned_at(시간대 포함), lists_ok, lists_failed, items로 새로 쓴다(없으면 생성). 각 항목은 event_id(영소문자·숫자·하이픈), title, url, published_at(최초 시각·시간대), summary(한 줄). 채점·심층 검증은 생략한다.
- M/queue.yaml의 last_scan_at=scanned_at, cursor +1. items 또는 pending이 있으면 next=2. 둘 다 없으면 HOLD, next=1. 전부 실패는 SOURCE_UNAVAILABLE, 그 외 NO_ELIGIBLE_CANDIDATE.
