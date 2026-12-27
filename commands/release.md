# 7단계에서만 main 갱신

- main의 현재 SHA P가 시작 work SHA W와 같거나 W의 조상인지 GitHub에서 확인한다. 갈라졌을 때만 아래 예외를 적용한다. 강제 갱신 금지.
- work의 vercel.json에서 git.deploymentEnabled가 main=true, work=false인지 확인한다. public에 완성된 글과 목록 외의 변경이 없는지 확인한다.
- [저장 규칙](save.md)에 따라 7단계 결과와 완료 상태를 work에 한 커밋 R로 저장한다. 중복 저장하지 않는다. 메시지는 Release 뒤에 B 경로를 붙인다. main을 expected_sha=P, force=false로 R까지 전진시킨다. 이 반영으로 Vercel Git 배포를 요청한다. 별도 배포 요청은 하지 않는다.
- work 저장 후 main 반영에 실패했다면 success=false로 종료한다. 재개 시 B에 대한 기존 Release 커밋 R을 찾아 main의 파일·목록을 먼저 대조한다. 원고 재생성·중복 커밋 금지. main이 R의 조상이며 공개 파일이 검증된 경우만 main을 R까지 전진시킨다. 불일치 시 CONFLICT. 복구 호출은 stage=7로 종료한다.
- main에서 해당 경로와 목록이 확인되면 success=true, next=1, deployment=REQUESTED로 보고한다. 실제 배포 성공을 확인한 경우에만 READY라고 쓴다. 배포 실패가 확인되면 원인을 보고하고 해당 발행 건만 복구한다.

## README만 변경된 경우

공통 조상부터 P까지의 최종 변경이 루트 README.md 수정뿐이고 W의 README가 공통 조상과 동일할 때만 허용한다. W 트리에서 README만 P 버전으로 교체해 부모 W와 P를 모두 가진 병합 커밋을 만든다. 두 브랜치가 그대로인지 확인한 뒤 work만 expected_sha=W, force=false로 갱신한다. 병합 결과와 P가 조상임을 확인하고 W를 새 SHA로 바꿔 7단계를 계속한다. 다른 차이·검증 불가·동시 변경은 CONFLICT로 중단한다.
