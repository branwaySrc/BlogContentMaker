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
    {"id": 4, "task": null, "checked": false}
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
| 첫 번째 | 1단계 | true, false, false, false |
| 두 번째 | 2단계 | true, true, false, false |
| 세 번째 | 3단계 | true, true, true, false |
| 네 번째 | 4단계 | true, true, true, true |

위 표는 모든 단계가 미완료인 상태에서 시작하여 각 단계가 성공하는 경우의 예시다. 실제 실행은 저장된 상태를 기준으로 이어서 진행한다.

실패하거나 작업이 미정의된 경우 완료 표시를 하지 않고 원인을 보고한다. 모든 단계가 완료되면 종료 상태를 보고하며 자동 초기화하지 않는다. 외부 발행, 민감정보 공개 및 파괴적 변경은 별도 승인이 필요하다.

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
