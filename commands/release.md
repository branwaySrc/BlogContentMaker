# 4단계에서만 main 갱신

- main의 현재 SHA P가 시작 work SHA W와 같거나 W의 조상인지 GitHub에서 확인한다. 갈라졌으면 CONFLICT로 멈춘다. 강제 갱신 금지.
- work의 vercel.json에서 git.deploymentEnabled가 main=true, work=false인지 확인한다. public에 완성된 글과 목록 외의 변경이 없는지 확인한다.
- [저장 규칙](save.md)에 따라 4단계 결과와 완료 상태를 work에 한 커밋 R로 저장한다. 메시지는 Release 뒤에 B 경로를 붙인다. main을 expected_sha=P, force=false로 R까지 전진시킨다. 이 반영으로 Vercel Git 배포를 요청한다. 별도 배포 요청은 하지 않는다.
- work 저장 후 main 반영에 실패했다면 success=false로 종료한다. 재개할 때 기존 work의 Release 커밋을 찾고 원고를 다시 만들지 않는다. main이 해당 커밋의 조상이고 공개 파일이 검증된 경우에만 main 반영만 재시도한다.
- main에서 해당 경로와 목록이 확인되면 success=true, next=1, deployment=REQUESTED로 보고한다. 실제 배포 성공을 확인한 경우에만 READY라고 쓴다. 배포 실패가 확인되면 원인을 보고하고 해당 발행 건만 복구한다.
