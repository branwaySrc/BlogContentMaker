# 한 단계 저장

- 완료한 단계만 checked=true로 한다. 신규 Stage 1은 B의 candidates.yaml, evidence.yaml, insight.yaml, writing-profile.yaml 및 두 workflow.json을 저장·재조회 확인한 뒤에만 next=2를 반환한다. M/workflow.json과 B/workflow.json을 동일하게 저장한다. 같은 데이터의 이중 파일은 만들지 않는다. 이전 완료 글은 보존한다. 완료 순서는 1→2→3→4→1이다. 다음 단계는 실행하지 않는다.
- 신규 Stage 1 HOLD는 새 B를 만들지 않고 기존 workflow·발행본을 보존한다. queue.yaml 변경분과 근거 검증 실패의 deferred.yaml 기록만 필요 시 work에 한 커밋으로 저장한다. 실제 조회·평가 또는 근거 검증 결과로만 status=HOLD, reason(조회 시도했으나 목록 전부 실패: SOURCE_UNAVAILABLE / 유효 후보 없음: NO_ELIGIBLE_CANDIDATE / 점수 미달: BELOW_MINIMUM / 근거 부족: EVIDENCE_UNVERIFIED), lists_ok, lists_failed, candidates, top_score(없으면 null)를 보고한다.
- 다른 중단은 미완료 B가 없으면 상태를 바꾸지 않는다. 미완료 B가 있으면 가능한 결과와 resume(미완료 항목·사유)를 남긴다. checked=false를 유지하고 다음 호출에서 완료분을 건너뛴다. 성공하면 resume을 제거한다. 같은 오류를 한 호출에서 반복하지 않는다.
- GitHub에서 W 트리를 바탕으로 변경분만 한 커밋(parent W)에 담는다. work를 expected_sha=W, force=false로 갱신하고 새 SHA와 파일을 대조한다. 충돌 시 덮어쓰지 않는다. 1~3단계는 main을 건드리지 않는다.
- 4단계는 publish.md의 main 반영까지 확인해야 성공이다. 확인되지 않은 저장은 실패로 보고한다. 다음 작업을 실행하지 않는다.

응답은 한 줄 JSON이다. 실제 단계·시장·SHA·다음 번호를 쓴다.

`{"success":true,"market":"kr","stage":1,"next":2,"sha":"…"}`

실패는 success=false, next=현재 번호, reason을 쓴다. 신규 Stage 1의 HOLD는 stage=1, next=1, sha=확인된 work SHA를 쓴다. 실제 도구 실패는 실패한 도구·작업·오류를 reason에 적는다. 미실행 상태를 오류나 HOLD로 보고하지 않는다. 저장 확인 전에는 재시도부터 하지 말고 최신 상태를 다시 확인한다.
