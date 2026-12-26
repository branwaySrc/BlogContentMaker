# 2 · 원고와 근거 확정

1. main SHA를 고정한다. active_content의 insight.json과 research.json을 먼저 읽는다. evidence.json과 news-graph.json은 연결된 ID만 확인한다. 검증된 사실은 재검색하지 않는다. 누락·상충·신규 주장과 실제 종목 링크만 확인한다. 대체 조회는 ID당 최대 2회로 제한하고 recovery에 누적한다. 비핵심 미확인 내용·링크는 제외한다. 핵심 실패는 gate에 ID와 사유를 남기고 완료하지 않는다.
2. 한국어로 작성한다. 글 폴더의 writing-profile.json이 있으면 사용하고, 없으면 시장의 writing.json을 사용한다. direction의 문체와 structure의 개수, labels의 제목을 따른다. 제목·도입 → 핵심 요약 → 소제목별 해설 → 선택 기업 → 관전 포인트·한 줄 정리·출처·해시태그 순서다. section_summary가 true일 때만 소제목 아래에 번호 요약 2~4개를 추가한다. 근거 ID는 검증용 JSON에만 남기고 본문에는 기준일과 불확실성을 명시한다.
   - Node가 있으면 `node scripts/terminal.mjs next`와 `apply ID`로 opening부터 package까지만 순서대로 실행한다. 원고를 한 번만 입력하고 생성된 파일을 검증한다. 이번 호출에서 바뀐 파일을 [저장](../save.md)하고 종료한다. finish 2를 다시 실행하지 않는다.
   - GitHub만 쓰면 content.md 초안 기준으로 final.md와 index.html을 맞추고 세 파일의 수치와 출처를 대조한다. 아래 3~4를 따른다.
3. 직접·간접 관계를 확인한 국내외 기업(한국장은 선택 사항, 별도 기업 사례는 최대 3곳)을 번호 소제목과 일반 문단으로 쓴다. 시장·티커·사업·기회·위험을 설명한다. 검증된 네이버증권 링크만 회사명에 건다. 고객·수혜·주가를 단정하거나 거래를 권유하지 않는다. HTML은 요약을 구분하고 본문을 펼친다. metadata.json은 date(YYYY-MM-DD), title, test:false.
   - 한국장의 추가 기업 사례는 2단계에서만 선택한다. facts 항목에 company_code(6자리 문자열), critical=false, status=VERIFIED를 쓰고 기업 공식 자료 1곳(official)과 해당 코드의 https://stock.naver.com/domestic/stock/<code>/price 종목 페이지 1곳(related)을 연결한다. 실제 회사 원문을 확인해야 하며 시세 페이지는 종목 코드 확인용이다. 이 두 URL은 조사 한도와 별도로 센다. 기업 사례는 핵심 주장 검증에 쓰지 않는다.
4. 같은 호출에서 [이미지 계획과 저장](package.md)을 진행한다.
