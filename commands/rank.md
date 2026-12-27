# 공통 점수 기준

M/scoring.yaml의 weights와 minimum을 그대로 적용한다. 각 평점은 0~5, freshness는 max(0, 5−floor(발행 후 시간/4.8)). score=반올림(Σ가중치×평점/5). 기존 ratings는 freshness만 시간으로 다시 계산한다.
- 현재 시각 기준 24시간 초과·미래·시각 불명은 제외한다. M/events.yaml·deferred.yaml 관련 기록·rejected 및 다른 후보와 event_id·URL·유사 제목으로 중복 제거한다.
- 적격 pending은 score 내림차순, 동점은 최신순, queue_limit(10건) 이내. 미달은 rejected에 event_id·published_at만 남긴다(최근 24시간, 중복 없이 최신 20건).
