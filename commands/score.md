# 2 · 점수와 대기열

M/market.yaml의 한도를 따른다. 웹 조회 없이 M/candidates.yaml의 items와 M/queue.yaml의 pending을 [점수 기준](rank.md)으로 합친다. 기존 pending은 최신성만 갱신한다. scanned_at과 last_scan_at이 다르면 상태 오류다.
- pending 각 항목에 event_id, title, url, published_at, ratings(항목별), score, reason(한 줄)을 둔다. cursor·last_scan_at을 유지한다.
- 갱신한 queue.yaml을 저장한다. pending이 있으면 next=3. 없으면 HOLD, next=1. 목록 전부 실패면 SOURCE_UNAVAILABLE, 전부 미달이면 BELOW_MINIMUM, 만료·중복뿐이면 NO_ELIGIBLE_CANDIDATE. candidates.yaml은 1단계에서만 교체한다.
