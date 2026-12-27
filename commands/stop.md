# 중단·재개

- HOLD는 해당 단계의 조사 또는 채점 또는 검증을 실제 수행한 경우만 사용한다. 지정된 변경과 next를 함께 저장·확인한다. success=false, status=HOLD, reason 코드, lists_ok, lists_failed, candidates(실제 후보 수), top_score(없으면 null)를 포함한다. 이번 호출에서 목록을 읽지 않았으면 조회 수는 0이다.
- 상태가 일치하지 않거나 필수 도구가 없거나 호출이 실패하면 상태를 넘기지 않는다. success=false, status=ERROR, reason에 실패 도구·경로·실제 오류, last_ok에 마지막으로 확인한 작업, next에 실제 저장된 번호, sha에 확인된 work SHA(미확인만 null)를 적는다. 개별 사이트의 접근 제한은 단계 규칙을 따른다. 충돌은 CONFLICT, 덮어쓰기 금지.
- 저장 결과 불명은 최신 work부터 대조한다. 4~7단계 미완료 글은 저장 가능할 때만 B와 next를 유지하고 두 workflow의 resume에 미완료 항목만 남긴다. 다음 호출에 누락분만 이어서 완료하면 resume을 제거한다. 7의 main 반영 실패는 [발행 복구](release.md)만 한다.
