# 1·3 분기 (별도 단계 아님)

next=1에 B가 있으면 직전 발행이다. 두 workflow 일치를 확인하고 main의 public/archive.json 항목과 public/B/index.html을 대조한다. 누락 시 [7단계 복구](release.md)만 수행한다. 조회 실패는 오류다. 발행 확인 후 이전 B는 보존하고 이번 작업에서만 B=null로 본다.

M/market.yaml과 M/queue.yaml을 읽는다. pending이 있으면 [점수 기준](rank.md)으로 갱신한다. 유효 후보와 last_scan_at이 있고 마지막 조사 후 queue_refresh_hours 미만이면 **3단계만**, 그 외는 **1단계만** 실행한다. 변경된 queue.yaml은 실행 결과와 함께 저장한다.
