# BlogContentMaker

무료 AI로 한 작업씩 진행하려면 **run terminal**을 입력합니다. [운영 안내](TERMINAL.md)에서 채팅 연결, 문체 변경 예시, Python VM 실행과 중단 조건을 확인할 수 있습니다. [작업별 지시](commands/terminal.json)는 현재 작업 하나씩 전달하며 집필 결과는 한 원고에서 일괄 생성합니다. 네이버는 기존과 같이 완성된 HTML에서 복사합니다.

## 기존 run content 모드

`run content`와 `run content kr`는 한국장 기사를 한 단계씩 제작한다. 공통 진입점은 [AGENTS.md](AGENTS.md)다. 정상 경로는 **조사 → 집필 → SVG·검수·배포** 세 호출이다. [루트 라우터](workflow.json)에서 시장을 찾고 [한국장 진행 상태](markets/kr/workflow.json)의 첫 미완료 command 하나만 연다. 에이전트는 이 안내서를 매번 읽을 필요가 없다.

## 시장과 공통 엔진

| 파일 | 역할 |
| --- | --- |
| [market.json](markets/kr/market.json) | 시간대·조사 범위·시도 횟수 |
| [sources.json](markets/kr/sources.json) | 시작 매체와 보조 매체·공식 자료 |
| [scoring.json](markets/kr/scoring.json) | 100점 가중치와 최저점 |
| [writing.json](markets/kr/writing.json) | 글쓰기 방향, 구성, 표시 문구와 투자 안내 |
| [events.json](markets/kr/events.json) | 기존 발행 사건과 제작 완료 건의 ID, 제목, 경로 |
| [research.mjs](scripts/research.mjs) | 후보 필터, 점수, 출처와 관계 검증 |
| [flow.mjs](scripts/flow.mjs) | 다음 명령, 중단 지점, 상태 저장 |
| [build.mjs](scripts/build.mjs) | 기존 경로와 시장별 완료 글의 통합 빌드 |

시장별 상태는 독립적이다. 추가 시장은 별도 markets/코드 디렉터리에 설정·빈 사건 목록·초기 상태를 만들고 라우터에 등록한다. 실행 시 모든 로컬 명령에 `--market 코드`를 붙인다. 미등록 시장은 한국장으로 대체하지 않는다. 현재 운영 설정은 kr만 제공한다.

## 호출별 작업

1. **조사**. 매일경제 증권·경제에서 최근 24시간 후보 최대 5건을 고른다. 중복 제거 후 75점 이상 중 하나를 선정한다. 타 매체 최대 2건, 공식 자료 최대 2건, 깊이 2 이내 연관 자료 최대 3건을 살핀다. 반론 검색 결과와 한계를 남긴다.
2. **집필**. insight.json과 research.json에서 시작해 필요한 사실·관계 ID만 확인한다. `finish 2`에서 선정 기사의 발행일을 시장 시간대로 변환하고 final.md와 index.html의 제목 아래에 안내문을 한 번 삽입한다. 초안은 그대로 두고 최종 검사를 거쳐 6개 파일을 Git blob SHA로 고정한다.
3. **시각화·배포**. 미완료 SVG부터 기존 지침을 적용한다. 현재 지침은 별도 렌더링과 점수 평가를 생략하고 review_skipped로 기록한다. 빌드 후 GitHub에 저장하고 같은 호출에서 해당 SHA의 Vercel production 배포를 확인한다. Git 자동 배포는 꺼져 있다. 실제 네이버 게시와 정기 실행 예약은 별도다.

### 조사 재개

[후보](commands/01-research/01-discovery.md) → [선정](commands/01-research/02-scoring.md) → [교차 검증](commands/01-research/03-verification.md) → [연관 기사](commands/01-research/04-related.md) → [인사이트](commands/01-research/05-insight.md) 순서다. 각 advance는 로컬 상태를 저장하고 다음 명령 하나를 출력한다. 같은 호출에서 이어간다. GitHub에는 성공 또는 차단 시 해당 작업분을 한 커밋으로 저장한다. 로컬 저장 전에 세션이 종료되면 마지막으로 저장된 지점부터 재개한다.

- 기사 후보는 시장별 inbox.json에 적는다. 제목과 URL, 최초 발행 시각만 모은 뒤 평가와 사건 ID를 붙인다. 동일 event_id, 정규화한 제목 또는 URL이 일치하면 중복으로 본다. 제목이 달라도 같은 사건이면 같은 ID를 써야 한다. 실질적 후속 정보는 별도 ID와 follow_up_of, update로 연결한다.
- 평가 항목은 0~5 정수다. 최신성은 24시간을 5구간으로 나눠 자동 계산한다. 가중 합계를 반올림하고 동점이면 최신 발행 시각과 URL 순서로 정한다. 기준 미달이면 HOLD로 끝나고 다음 호출에서 새 후보를 찾는다.
- 같은 공시의 전재는 하나의 origin이다. 핵심 사실은 공식 원문 또는 서로 다른 원천 2곳이 필요하다. 검증 불가 시 [복구](commands/01-research/blocked.md)를 따른다. 실패가 계속되면 보류 목록으로 옮기며 미완료 글은 보존한다.
- 에이전트가 기사·이미지 조회, 의미 판단, 사실 확인, 원격 커밋 및 배포를 맡는다. 스크립트는 저장된 데이터의 형식과 연결, 점수, 진행 상태를 검증한다. Node가 없으면 [GitHub 절차](commands/01-research/manual.md)를 따른다.

## 로컬 확인

저장소 루트에서 Node.js 24, Python 3과 Git으로 실행한다.

```sh
node scripts/flow.mjs next --market kr
node --test scripts/flow.test.mjs scripts/terminal.test.mjs
node scripts/build.mjs
```

실제 산출물이 있을 때만 `node scripts/flow.mjs finish N`을 사용한다. 세 단계가 완료되면 [배포 지침](commands/03-svg/deploy.md)에서 READY와 커밋을 대조한다. 새 호출 시작부터 READY일 때만 `node scripts/flow.mjs start <READY_SHA>`로 다음 순환을 시작한다. 로컬 명령은 원격 배포를 직접 요청하거나 READY를 조회하지 않는다.

기존 contents 및 tests의 주소를 보존한다. 신규 글은 contents/kr/YYYY-MM-DD-event-id에 저장한다. dist에는 완료 글의 HTML, 계획에 연결한 이미지와 아카이브만 복사한다. GitHub 저장소 자체는 공개이므로 원문 전문·개인정보·인증정보는 저장하지 않는다.

main 저장 후 [GitHub Actions](.github/workflows/verify.yml)는 쓰기 권한 없이 문체 설정, 현재 단계, 회귀 테스트와 빌드를 확인한다. 실제 웹 조사나 배포를 실행하지 않는다. GitHub만 사용한 수동 작업의 경우 해당 커밋 검사가 통과했는지 확인한 뒤 다음 작업으로 넘어간다.
