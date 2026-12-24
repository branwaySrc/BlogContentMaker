# BlogContentMaker

네이버 블로그 콘텐츠 기획, 조사, 작성 및 버전 관리를 위한 저장소다.

## 실행 모드

| 명령 | 모드 | 참조 문서 | 용도 |
| --- | --- | --- | --- |
| `mode host` | HOST | [HOST.md](HOST.md) | 저장소 구조, 프롬프트 및 운영 규칙 상세 수정 |
| `run content` | CONTENT | [CONTENT.md](CONTENT.md) | 콘텐츠 기획, 조사 및 작성 |
| `mode content` | CONTENT | [CONTENT.md](CONTENT.md) | 콘텐츠 모드 명시적 전환 |
| 일반 콘텐츠 요청 | CONTENT | [CONTENT.md](CONTENT.md) | 기본 콘텐츠 작업 |

모든 실행은 [AGENT.md](AGENT.md)를 공통 진입점으로 사용한다. `mode host`는 현재 대화의 운영 작업에 적용되며, `run content` 또는 `mode content`로 콘텐츠 모드에 돌아간다. 새 대화의 기본값은 CONTENT다.

## 사용 예시

- `mode host` → 운영 모드 진입 후 수정할 사항 지정
- `mode host` + `CONTENT.md의 제목 작성 규칙을 수정해줘` → 프롬프트 수정
- `run content` → 콘텐츠 모드 실행 및 주제 확인
- `run content` + `주제: 네이버 블로그 SEO` → 해당 주제의 콘텐츠 제작

## 파일 구조

```text
BlogContentMaker/
├── AGENT.md    # 공통 진입점 및 모드 분기
├── HOST.md     # 저장소 운영 및 수정 지침
├── CONTENT.md  # 콘텐츠 제작 프롬프트
└── README.md   # 사용자용 안내서
```

향후 필요에 따라 `guidelines/`, `templates/`, `research/`, `drafts/`, `published/`를 추가한다.

## 운영 원칙
최신 지침을 조회한 후 작업한다. 모드 전환만으로 임의 수정이나 발행을 수행하지 않는다. 저장소 변경 시 변경 내용과 커밋을 보고한다.
