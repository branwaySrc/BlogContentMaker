# BlogContentMaker

네이버 블로그 콘텐츠 기획, 조사, 작성 및 버전 관리를 위한 저장소다.

## 실행 모드

| 명령 | 모드 | 참조 문서 | 용도 |
| --- | --- | --- | --- |
| `mode host` | HOST | [HOST.md](HOST.md) | 저장소 구조, 프롬프트 및 운영 규칙 수정 |
| `run content` | CONTENT | [CONTENT.md](CONTENT.md) | 다음 미완료 단계 하나 실행 |
| `mode content` | CONTENT | [CONTENT.md](CONTENT.md) | 콘텐츠 모드 전환 |
| 일반 콘텐츠 요청 | CONTENT | [CONTENT.md](CONTENT.md) | 기본 콘텐츠 작업 |

[AGENT.md](AGENT.md)를 공통 진입점으로 사용한다. 새 대화의 기본 모드는 CONTENT이며 현재 대화에서는 전환한 모드를 유지한다.

## 콘텐츠 워크플로우

[workflow.json](workflow.json)은 총 4개 단계의 작업과 완료 상태를 관리한다.

```json
{
  "stages": [
    {"id": 1, "task": null, "checked": false},
    {"id": 2, "task": null, "checked": false},
    {"id": 3, "task": null, "checked": false},
    {"id": 4, "task": "svg_visual_refinement_and_quality_gate", "checked": false}
  ]
}
```

- `id`: 단계 번호
- `task`: 수행할 작업 (null은 미정의 상태)
- `checked`: 완료 여부 (true: 완료, false: 미완료)

### 실행 방식

`run content`를 입력할 때마다 최신 workflow.json을 조회하고 첫 번째 미완료 단계 하나만 실행한다. 해당 단계의 작업, 검토, 결과 저장 및 완료 체크까지 사용자 승인 없이 수행하고 커밋한 뒤 종료한다.

| 호출 | 실행 대상 | 완료 후 상태 (1~4단계) |
| --- | --- | --- |
| 첫 번째 | 조사 및 전략 | true, false, false, false |
| 두 번째 | 상세 원고·최종 검수·HTML 패키징·이미지 위치 지정 | true, true, false, false |
| 세 번째 | SVG 제작·저장·연결 | true, true, true, false |
| 네 번째 | SVG 고도화·검수·배포 | true, true, true, true |

위 표는 모든 단계가 미완료인 상태에서 시작하여 각 단계가 성공하는 경우의 예시다. 실제 실행은 저장된 상태를 기준으로 이어서 진행한다.

실패하거나 작업이 미정의된 경우 완료 표시를 하지 않고 원인을 보고한다. 모든 단계가 완료되면 종료하고 다음 run content 호출에서 기존 산출물 보존을 확인한 뒤 신규 Stage 1을 자동 실행한다. 외부 발행, 민감정보 공개 및 파괴적 변경은 별도 승인이 필요하다.

## 사용 예시

- `mode host` → 운영 모드 진입
- `mode host` + `workflow.json의 1단계 작업을 정의해줘` → 단계 설정 수정
- `run content` → 다음 미완료 단계 실행 및 완료 상태 저장
- `run content` → 저장된 상태를 기준으로 다음 단계 실행

## 파일 구조

```text
BlogContentMaker/
├── AGENT.md      # 공통 진입점 및 모드 분기
├── HOST.md       # 저장소 운영 및 수정 지침
├── CONTENT.md    # 콘텐츠 제작 및 단계 실행 규칙
├── workflow.json # 4단계 작업 정의 및 완료 상태
└── README.md     # 사용자용 안내서
```

향후 필요에 따라 `guidelines/`, `templates/`, `research/`, `drafts/`, `published/`를 추가한다.

## 운영 원칙
최신 지침을 조회한 후 작업한다. 모드 전환만으로 임의 수정이나 발행을 수행하지 않는다. 저장소 변경 시 변경 내용과 커밋을 보고한다.

## 콘텐츠 아카이브 / Vercel

Vercel에서 이 저장소의 main 브랜치를 연결하고 Root Directory는 저장소 루트, Framework Preset은 Other로 설정한다. vercel.json은 `node scripts/build.mjs`와 출력 디렉터리 `dist`를 지정한다. 빌드 시 tests/ 및 contents/의 개별 디렉터리에서 metadata.json, 완료된 workflow.json, index.html을 읽어 날짜별 아카이브를 자동 생성한다. SVG는 images/에 둔다. 새 글은 고유한 날짜-슬러그 디렉터리에 저장하고 기존 글을 덮어쓰지 않는다. 테스트 글도 테스트 표시와 함께 공개 배포 대상이므로 민감한 자료는 넣지 않는다. 실제 네이버 발행과는 별개다.

Stage 2에서 content.md, final.md, metadata.json, index.html, image-prompts.json을 저장한다. Stage 3은 기본 SVG 제작 및 연결, Stage 4는 추가 레퍼런스 조사·실제 렌더링·시각 개선·품질 검수 및 배포를 수행한다. 모든 단계는 GitHub에 즉시 반영하며, 완료된 기존 4단계 아카이브는 그대로 보존한다.

## GitHub 커밋 및 Vercel 배포 규칙
- 단계별 산출물과 루트 및 콘텐츠 workflow.json을 하나의 Git tree/commit으로 저장하고 main을 비강제 expected_sha 조건으로 갱신한다. 개별 파일 커밋 금지. 신규 순환 초기화도 Stage 1 커밋에 통합한다.
- 저장 전 최신 main HEAD를 확인하고 저장 후 HEAD 및 산출물을 확인한다. 충돌 시 중단한다.
- vercel.json의 git.deploymentEnabled=false로 자동 Git 배포를 차단한다. Stage 1~3은 배포를 요청하지 않는다. Stage 4 완료 후 지정된 운영 프로젝트에 정확한 main 커밋 SHA의 production 배포가 있는지 확인하고, 없으면 요청한다. 동일 SHA의 기존 배포를 먼저 조회하여 중복 요청을 피한다.
- 운영 프로젝트는 blogcontentmaker (prj_R67PU4oE2QyNrJzjqwyZq9v3qze2), team_9pqrrqkFXpmTY9vGpTrBxWBd 로 고정한다. 다른 프로젝트에 배포하지 않는다. 배포 상태 READY 및 커밋 SHA와 production 대상 일치를 확인한다. ERROR/CANCELED/권한/한도 문제는 보고하고 다음 run content에서 배포부터 재시도한다. 진행 중이면 중복 배포하지 않는다. 제작 완료와 배포 완료를 구분한다.
- 실제 사이트 표시 확인은 사용자가 수행한다. 공개 사이트 브라우저 확인은 수행하지 않는다. Stage 4 SVG 렌더링은 필수다. 네이버 발행은 별도다.

## 시각 자료 조사 및 White Theme
Stage 1은 기사 이미지와 별도 공식·기술 이미지 검색을 통해 실제 확인한 참고 자료를 research.json에 기록한다. Stage 2는 참고 자료별 모티브와 구성을 image-prompts.json에 연결하고 사실을 검증한다. Stage 3은 독자적 SVG를 제작하며 모든 신규 이미지는 흰색 #FFFFFF 배경을 필수로 한다. 접근 불가 자료는 확인했다고 표시하지 않으며 기존 콘텐츠는 보존한다. 상세 기준은 [CONTENT.md](CONTENT.md)를 따른다.

## Evidence Gate 및 복구
신규 제작은 evidence.json에 실제 조회 근거와 사실·이미지 검증 상태를 기록한다. Stage 1/2 완료 및 Stage 3/4 진입 시 근거를 확인한다. 접근 실패는 최대 2회 대체 시도하고 비핵심 정보는 제외, 이미지 실패는 독자적 도표로 대체한다. 이전 단계 오류는 현재 미완료 건만 복구한다. 복구 성공 시 동일 호출에서 현재 미완료 단계의 제작·렌더링·검수를 계속하고 단계 산출물과 함께 단일 커밋으로 저장한다. 실패 시 구체적인 blocker를 기록하고 다음 호출에서 미완료 작업부터 재개한다. 검증 근거가 유효한 완료 작업은 반복하지 않는다. 상세 규칙은 CONTENT.md를 따른다.

## Stage 4 품질 기준
상단 분류 배너 제거, 흰색 배경 유지, 이미지별 추가 참고 자료 3~5개 목표, 실제 렌더링 전후 비교, 85점 이상 및 최대 2회 개선. 검수 결과 image-review.json 저장. 신규 4단계 콘텐츠만 품질 게이트를 적용하며 기존 완료 콘텐츠는 보존한다. 파두 콘텐츠를 첫 이관 대상으로 사용한다.

## SVG 원본 고도화 및 직접 표시 검수

- Stage 4의 최종 산출물은 기존 SVG를 구조적으로 고도화한 편집 가능한 SVG 원본이다. PNG 변환·생성·저장·배포는 필수 작업이 아니며 최종 산출물로 대체하지 않는다. SVG 자체를 브라우저 또는 SVG 지원 뷰어에서 직접 표시하여 개선 전후를 비교한다. 필요할 때만 임시 래스터 미리보기를 검수 보조 수단으로 사용하며 저장소에 포함하지 않는다. 실제 표시 확인, 한글 가독성, viewBox, 잘림·겹침, 흰색 배경, 링크 및 파일 해시를 검수한다. 직접 표시가 실패하면 다른 SVG 지원 뷰어를 시도하고 모든 실제 표시 수단이 실패할 때만 BLOCKED로 기록한다.
