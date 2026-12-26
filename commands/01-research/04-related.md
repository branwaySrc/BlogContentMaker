# 1D · 연결과 반대 근거

선정 사건과 검증된 사실 ID를 출발점으로 배경·공급망·영향·위험을 설명하는 관련 기사 최대 3건, 깊이 2까지만 조사한다. 반대 근거나 위험을 별도로 한 번 검색한다. 찾지 못했으면 검색어와 한계를 기록한다. 새 근거만 evidence.json에 role related로 추가한다. 동일 URL은 기존 role과 origin을 유지한다.

B/news-graph.json에 아래 구조를 쓴다. 부모가 자식보다 먼저 나온다. url은 fact_id의 실제 근거 중 하나다. node는 해당 위험·반론 ID 또는 null이다. 관련 자료가 없으면 nodes []와 empty_reason을 기록한다.
```json
{"root":"선정 event_id","nodes":[{"id":"N1","parent":"선정 event_id","relation":"IMPACTS","fact_id":"F2","url":"근거 URL","summary":"관계 설명"}],"counter_search":{"query":"실제 검색어","result":"결과 요지","node":null}}
```
관계는 CONFIRMS, CAUSES, IMPACTS, CONTRADICTS, PRECEDES, FOLLOWS, RISKS 중 하나다. 선후 관계만으로 인과를 단정하지 않는다.

`node scripts/flow.mjs advance related` 후 다음 command를 즉시 연다.
