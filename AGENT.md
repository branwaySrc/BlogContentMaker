# run content [kr|us]

AI가 GitHub 커넥터로 직접 작업한다. 로컬 복제·터미널·스크립트·Actions는 사용하지 않는다. 최초 주입만 받으면 대기하고, run content를 받으면 확인 보고에 그치지 말고 즉시 실행한다. 설정 변경은 사용자 요청에 따라 [HOST.md](HOST.md)만 따른다.

1. 매 호출마다 work 최신 SHA W의 AGENT.md·workflow.json·M/workflow.json이 기준이다(대화 기억보다 우선). M=markets/시장(기본 kr), B=active_content. 등록된 시장만 실행한다.
2. 아래 조건을 위에서부터 적용한다.
   - B=null, checked 모두 false → **Stage 1** 신규 조사. 신규 글의 파일이 없는 것이 정상이다.
   - B 있음, checked 모두 true → B/workflow.json과 일치하는지 확인하고 main의 public/archive.json에서 해당 B를 확인한다. 있으면 이전 글을 보존하고 이번 호출의 B=null로 간주해 **Stage 1** 신규 조사를 실행한다. 없으면 [발행 복구](commands/release.md)만 한다.
   - B 있음, 미완료 단계 있음 → B/workflow.json과 시장 상태를 대조하고 첫 checked=false의 단계만 실행한다.
   - 그 외 또는 상태 불일치 → 실제 불일치 경로를 보고한다.
3. 선택된 command만 읽고 실제 도구로 작업한다. Stage 1은 신규 기사에 필요한 데이터(.yaml)를 **생성하는 단계**다. 이전 글의 조사 자료나 가상의 신규 B를 찾지 않는다. 날짜·시각·종목코드는 문자열로 저장한다. 기존 미완료 JSON 글만 기존 형식을 유지한다.
4. [저장 규칙](commands/save.md)에 따라 한 단계 결과와 상태를 함께 저장·검증하고 종료한다. 다음 단계는 다음 입력까지 대기한다. 규칙·설정을 임의 수정하거나 네이버에 직접 게시하지 않는다.

실제 상태 불일치·도구 이용 불가/실패·단계별 HOLD 조건이 확인될 때만 중단한다. 근거·완료 신호는 만들어 내지 않는다.
