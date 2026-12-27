# 한 단계 저장

단계 산출물과 M/workflow.json의 next를 한 커밋으로 저장한다. active_content는 1·2·보류 시 null, 3 성공부터 B다. B 생성 시 B/workflow.json도 만들고 이후 두 상태를 일치시킨다. 이전 글은 수정하지 않는다.
GitHub에서 W 트리 기반 변경분만 create_tree → create_commit(parent W) → update_ref(work, expected_sha=W, force=false). SHA와 변경 파일을 재조회한다. 1~6은 main 변경 금지. 7은 발행 규칙까지 확인한다.

한 줄 JSON으로 success, market, stage(실행 번호), next, sha를 보고한다. 저장 확인 후만 성공. 상태 불일치·도구 실패는 ERROR. 도구 오류는 마지막 성공 작업과 실제 오류를 쓴다. 보류·실패는 [중단 규칙](stop.md)을 따른다. 추측 보고 금지.
