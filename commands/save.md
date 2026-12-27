# 한 단계 저장

- 결과 확인 후 현재 단계만 checked=true로 한다. M/workflow.json과 B/workflow.json을 동일하게 저장한다. 신규 B의 data_format=yaml을 보존하며 기존 B는 형식을 바꾸지 않는다. YAML은 2칸 들여쓰기와 단순 키·목록을 쓰고 날짜·시각·종목코드·모호한 문자열은 따옴표로 감싼다. 해당 형식의 데이터만 저장하고 같은 내용의 이중 파일은 만들지 않는다. 이전 완료 글은 보존한다. 완료 순서는 1→2→3→4→1이다. 다음 단계는 실행하지 않는다.
- B가 없으면 HOLD만 보고한다. 중단 시 가능한 결과와 resume(미완료 항목·사유)를 남긴다. checked=false를 유지하고 다음 호출에서 완료분을 건너뛴다. 성공하면 resume을 제거한다. 같은 오류를 한 호출에서 반복하지 않는다.
- GitHub에서 W 트리를 바탕으로 변경분만 한 커밋(parent W)에 담는다. work를 expected_sha=W, force=false로 갱신하고 새 SHA와 파일을 대조한다. 충돌 시 덮어쓰지 않는다. 1~3단계는 main을 건드리지 않는다.
- 4단계는 publish.md의 main 반영까지 확인해야 성공이다. 확인되지 않은 저장은 실패로 보고한다. 다음 작업을 실행하지 않는다.

응답은 한 줄 JSON이다. 실제 단계·시장·SHA·다음 번호를 쓴다.

`{"success":true,"market":"kr","stage":1,"next":2,"sha":"…"}`

실패는 success=false, next=현재 번호, reason을 쓴다. 저장 확인 전에는 재시도부터 하지 말고 최신 상태를 다시 확인한다.
