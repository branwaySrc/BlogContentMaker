# GitHub 도구만 사용 가능한 경우

로컬 실행이 가능하면 이 문서를 건너뛴다. M은 markets/시장, B는 active_content다. 각 지시서의 산출물은 그대로 만든다. advance 대신 다음 상태를 작업 메모리에 누적하고 바로 다음 MD를 연다. 성공·차단 시 [저장](../save.md)한다.

- discovery → scoring. 설정 시간 밖, 미래, 타 도메인 및 중복 URL을 제외한다.
- scoring → verification. freshness는 max(1, 5−floor(경과시간×5/조회시간))이다. 각 0~5점×가중치/5의 합을 반올림한다. 기존 사건은 변화가 명시된 후속 건만 허용한다. 최소점 미달이면 discovery로 대기한다. 합계, 최신순, URL 순으로 1개를 고른다. B는 contents/시장/YYYY-MM-DD-event_id, B/candidates.json은 {date,selected,ranked}다. selected는 1위 후보의 필드와 정수 score를 포함한다.
- verification → related → insight. 근거 ID와 원천, 연결 깊이, 반대 검색 결과를 대조한다. 각 단계에서 research.step과 stages[0].command를 위 순서대로 01-discovery.md부터 05-insight.md까지 맞춘다.
- finish 1에서 research를 제거하고 stages[0].command를 최초 경로로 복원한다. 차단은 checked를 유지하고 research.failure에 id, reason, count, exhausted를 남긴다.
