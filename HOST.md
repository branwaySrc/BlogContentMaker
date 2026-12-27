# mode host

요청한 시장의 work 브랜치 설정만 수정한다. 요청이 없으면 기다린다.

- 글쓰기 방향은 writing.yaml의 direction, 개수는 structure, 제목은 labels를 바꾸고 version을 올린다.
- 매체·링크는 sources.yaml, 배점은 scoring.yaml에서 바꾼다. 가중치 합은 100이다.
- 확정한 writing-profile.yaml(기존 JSON 포함)과 기존 글·이미지는 유지한다. 다음 조사부터 새 설정을 적용한다.
- 시작 work SHA가 그대로일 때만 저장하고 다시 읽어 변경점과 적용 시점을 보고한다. 콘텐츠 실행과 발행은 하지 않는다.
