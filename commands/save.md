# 저장 시점에만 읽기

- 산출물은 active_content 아래에 둔다. 기존 글과 tests, 운영 규칙은 변경하지 않는다. 공개 가능한 자료만 저장하며 네이버에는 발행하지 않는다.
- 로컬에서는 `node scripts/flow.mjs finish N`으로 **현재 단계 번호**를 지정한다. 신규 Stage 1만 끝에 새 경로를 붙인다. 이전 글이 완료 상태라면 READY 확인한 이전 배포 커밋 SHA도 마지막에 붙인다. 명령은 검증 후 두 workflow.json을 쓰며 원격 커밋은 하지 않는다.
- GitHub 도구만 있으면 동일하게 outputs 확인 후 해당 checked만 true로 바꾼다. 새 글은 이전 완료 글을 보존하고 editorial_blobs를 비우고 새 경로와 [true,false,false]로 초기화한다. Stage 2에서는 editorial_blobs에 evidence.json, content.md, final.md, metadata.json, index.html, image-prompts.json의 파일명별 Git blob SHA를 넣는다. 루트와 글의 workflow.json은 동일하게 쓴다.
- 실패 시 finish를 쓰지 않는다. checked를 유지하고 실제 작업분과 원인·다음 작업을 해당 gate에 남긴다. 새 글 실패 시 새 경로와 세 false를 양쪽에 기록해 이어간다. 같은 오류만 반복해 빈 커밋을 만들지 않는다.
- 로컬 Stage 3은 finish 3에 포함된 빌드가 성공해야 저장한다. GitHub만 쓰면 동일 항목을 점검하고 Vercel 빌드와 READY까지 확인한다. 현재 산출물과 양쪽 상태만 한 tree, 한 commit으로 저장한다. dist 제외. 시작 SHA와 최신 main이 다르면 중단한다. main을 expected_sha=시작 SHA, force=false로 갱신하고 HEAD와 파일을 재확인한다.
- 성공한 Stage 3 커밋 제목은 `Release <active_content>`로 고정한다. 곧바로 [배포](03-svg/deploy.md)한다. 그 외에는 현재 단계·커밋·다음 작업 또는 오류만 보고한다.
