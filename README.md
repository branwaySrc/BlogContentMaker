# BlogContentMaker

`run content` 한 번에 기사 제작 단계 하나를 진행한다. 정상적으로 세 번 실행하면 마지막 호출 안에서 지정된 Vercel 프로젝트에 운영 배포를 요청하고 상태를 확인한다. 실제 네이버 발행은 별도다.

## 실행 경로

[AGENT.md](AGENT.md) → [workflow.json](workflow.json)에서 첫 `checked: false` → 그 항목의 `command` 하나만 읽는다. 진입할 때 이 안내서와 전체 지시서를 한꺼번에 읽을 필요가 없다. `mode host`는 [운영 규칙 변경](HOST.md), `mode content`는 제작 모드 전환이다.

| 호출 | 여는 지시서 | 완료 조건 |
| --- | --- | --- |
| 1 | [조사와 기획](commands/01-research/run.md) | research.json, evidence.json 및 핵심 사실 검증 |
| 2 | [원고와 근거 확정](commands/02-write/run.md) | 원고·HTML·이미지 계획·근거 등 6개 파일의 Git blob SHA 기록 |
| 3 | [SVG와 배포](commands/03-svg/run.md) | 계획 순서대로 제작·고도화·직접 표시 검수 후 빌드, 저장, Vercel 확인 |

저장할 때만 [저장 규칙](commands/save.md)을 연다. 3단계에서 [이미지 검수](commands/03-svg/review.md), [특정 항목 복구](commands/03-svg/repair.md), [배포](commands/03-svg/deploy.md)는 각각 해당 작업에 진입할 때만 읽는다.

## 중단 후 재개

- 날짜가 바뀌어도 현재 경로를 유지한다. 두 workflow.json의 상태와 실제 결과물을 한 커밋으로 저장한다. 오류가 남아 있으면 해당 단계는 미완료다.
- 원고와 계획은 2단계에서 경로까지 확정한다. 3단계는 변경된 파일이나 구체적인 사실 오류만 복구한다. 검수 결과와 파일 SHA-256이 일치한 SVG는 반복하지 않는다. 직접 확인하지 않은 렌더링을 통과 처리하지 않는다.
- 세 단계가 true면 제작 완료다. 배포 성공은 별도로 Vercel에서 같은 프로젝트·production·커밋 SHA의 READY로 확인한다. 아직 배포되지 않았으면 배포만 이어간다. 다음 호출 시작 시 READY라면 기존 글을 보존하고 새 주제의 1단계를 진행한다.
- Git 자동 배포는 꺼져 있다. GitHub 저장과 Vercel 요청은 에이전트가 수행한다. 아래 로컬 도구는 네트워크 요청, 사실 조사, 실제 화면 평가, 배포 상태 조회를 대신하지 않는다.

## 로컬 확인

저장소 루트에서 Node.js로 실행한다. 별도 패키지는 필요 없다.

```sh
node scripts/flow.mjs next
node --test scripts/flow.test.mjs
node scripts/build.mjs
```

`next`는 다음 지시서와 필요한 이미지 ID만 출력한다. 실제 산출물이 준비되면 `node scripts/flow.mjs finish 2`처럼 현재 번호를 지정해 상태 파일을 준비한다. 첫 글은 `finish 1 contents/YYYY-MM-DD-slug`, 다음 순환은 `finish 1 contents/YYYY-MM-DD-slug <이전_READY_SHA>`를 쓴다. SHA는 운영 배포를 직접 확인한 뒤 전달한다. Git 이력이 없는 환경은 저장 규칙의 GitHub 절차를 따른다.

Vercel은 루트의 [vercel.json](vercel.json)에 따라 dist를 사용한다. 완료된 contents와 tests만 아카이브에 포함한다. 과거 패키징 방식과 v2 SVG 검수 방식을 구분하며, v3은 단계 상태·근거·이미지 연결·검수 점수·렌더링 기록·파일 해시를 확인한다. 빈 이미지 계획에는 사유가 필요하다. 검수 파일과 조사 자료는 dist에 복사하지 않는다.
