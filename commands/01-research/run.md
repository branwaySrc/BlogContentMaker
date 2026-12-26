# 조사 재개

시장 상태의 stages[0].command를 연다. `node scripts/flow.mjs next`가 가리키는 한 작업부터 시작한다. 내부 단계는 같은 호출에서 이어가며 finish 1 또는 실제 차단 사유가 있을 때만 저장하고 종료한다.
