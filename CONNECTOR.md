# run content · GitHub 커넥터 복원

터미널의 외부 통신이 막혀도 GitHub 커넥터로 읽고 쓰고, 로컬 Node로 검증한다. clone 재시도, 토큰 전달, 수동 checked 변경 금지. 한 번에 작업 하나만 진행한다.

## 1. 파일 복원

1. GitHub 커넥터에서 branwaySrc/BlogContentMaker의 commits/main을 조회한다. H=sha, T=commit.tree.sha로 고정한다. git/trees/T?recursive=1 결과가 truncated=false이며 sha=T인지 확인한다. 이 JSON을 새 임시 작업 폴더 **밖**의 tree.json에 저장한다.
2. 모든 파일은 커넥터 fetch_file(ref=H, encoding=base64)로 받고 디코딩 후 원래 경로에 쓴다. 반환된 blob SHA를 트리와 비교한다. 도구 간 데이터 전달로 묶어서 처리하고 원문은 채팅에 출력하지 않는다. 먼저 workflow.json, markets/kr/workflow.json을 받아 active_content 경로 B를 확인한다. 다른 시장은 kr을 해당 코드로 바꾼다.
3. 빈 폴더에 workflow.json, scripts/, commands/, markets/kr/, B/ 아래의 blob을 모두 복원한다. B가 null이면 B/ 생략. 이전 캐시가 있으면 blob SHA가 동일한 파일만 재사용한다. 새 디렉터리에 복사하고 과거 파일과 섞지 않는다.
4. 그 폴더에서 아래 두 명령을 실행한다. 검증 실패 시 누락·불일치 파일만 다시 받는다.

```sh
node scripts/connector.mjs check kr < ../tree.json
node scripts/terminal.mjs next --market kr
```

도구 조합 예시. 아래는 GitHub와 셸 도구를 함께 호출하는 환경에서 쓰는 JavaScript로, 단일 셸에서 직접 실행하지 않는다. root는 새 임시 폴더의 절대 경로, entries는 위에서 선택한 blob 배열이다. 경로는 안전한 문자만 허용하고 파일 내용은 명령으로 실행하지 않는다.

```js
async function restore(entries, H, root) {
  if (!/^\/[\w./-]+$/.test(root) || root.includes('..')) throw Error('root')
  for (let i=0;i<entries.length;i+=6) await Promise.all(entries.slice(i,i+6).map(async e=>{
    const path=e.path
    if (!/^[\w.-]+(\/[\w.-]+)*$/.test(path) || path.includes('..')) throw Error('path')
    const file=(await tools.mcp__codex_apps__github_fetch_file({
      repository_full_name:'branwaySrc/BlogContentMaker',ref:H,path,encoding:'base64'
    })).structuredContent
    const b=file.content.replace(/\s/g,'')
    if (file.sha!==e.sha || !/^[A-Za-z0-9+/=]*$/.test(b)) throw Error(path)
    const cmd="mkdir -p $(dirname "+path+") && echo '"+b+"' | base64 -d > "+path
    if ((await tools.exec_command({workdir:root,cmd})).exit_code!==0) throw Error(path)
  }))
}
```

## 2. 현재 작업만 실행

- 일반 작업은 [AGENTS.md](AGENTS.md)의 INPUT, AUTO 또는 중단 규칙을 따른다.
- release라면 apply 전에 트리에서 나머지 모든 blob을 같은 폴더에 복원하고 `node scripts/connector.mjs full kr < ../tree.json`을 실행한다. 부분 복원 상태에서는 빌드가 차단된다.
- DEPLOY는 [배포 지침](commands/03-svg/deploy.md) 1~3만 따른다. 커넥터의 commits?sha=H&path=B/workflow.json 이력과 Release 커밋을 확인한다. 대상 production의 READY와 실제 배포 ID가 확인되기 전에는 ready 명령을 실행하지 않는다.

## 3. READY에서만 Git 이력 보충

새 임시 폴더에 .git이 없을 때만 수행한다. R은 실제 READY 커밋이다. 다음 JSON을 커넥터 응답 원본으로 조립해 작업 폴더 밖에 history.json으로 저장한다.

- chain 배열에는 git/commits/H부터 parents의 SHA를 따라 git/commits/R까지 순서대로 넣는다. 양 끝을 포함하며 같으면 한 건이다. 일반 commits API와 구분한다.
- current에는 1단계 tree.json을 넣는다.
- deployed에는 git/trees/{R의 tree.sha}?recursive=1 결과를 넣는다.

```sh
node scripts/connector.mjs history H R < ../history.json
node scripts/terminal.mjs ready ID R 실제배포ID --market kr
```

H, R, ID는 각각 해당하는 실제 값으로 치환한다. 이력 복원은 로컬 Git이 필요하며 원본 커밋과 트리 해시가 일치할 때만 성공한다. 지원되지 않는 서명·시간대 등으로 실패하면 HISTORY_UNAVAILABLE로 중단하고 전체 Git 복제본을 사용한다. 이 절차는 실제 Vercel 확인을 대신하지 않는다.

## 4. 원격 저장

결과의 files만 읽어 GitHub create_tree(base_tree_sha=T) → create_commit(parent_sha=H) → update_ref(main, expected_sha=H, force=false) 순으로 저장한다. 결과 SHA와 트리를 재조회한다. 임시 파일, .git, dist는 제외한다. 충돌 시 중단한다. 커넥터 파일을 로컬로 전달할 수 없으면 SNAPSHOT_UNAVAILABLE과 실패한 작업을 보고한다.
