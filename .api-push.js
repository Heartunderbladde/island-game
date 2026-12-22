// 通过 GitHub API 推送本地 HEAD：重建 blob/tree/commit（sha 与本地一致），再更新 main 与 tag refs
const { execSync } = require('child_process');
const REPO = 'Heartunderbladde/island-game';
const TAG = process.argv[2] || 'v3.6';

const TOKEN = execSync('git credential fill', {input: 'protocol=https\nhost=github.com\n'})
  .toString().split('\n').find(l => l.startsWith('password=')).slice(9).trim();
const H = {Authorization: 'token ' + TOKEN, 'Content-Type': 'application/json', 'User-Agent': 'island-game-push'};

async function api(method, path, body){
  const r = await fetch('https://api.github.com/repos/' + REPO + path, {
    method, headers: H, body: body ? JSON.stringify(body) : undefined});
  const j = await r.json();
  if(!r.ok) throw new Error(method + ' ' + path + ' -> ' + r.status + ' ' + JSON.stringify(j).slice(0, 300));
  return j;
}
const git = cmd => execSync('git ' + cmd).toString();

(async () => {
  const headSha = git('rev-parse HEAD').trim();
  const commitRawBuf = execSync('git cat-file commit HEAD', {maxBuffer: 16 * 1024 * 1024});
  const sep = commitRawBuf.indexOf('\n\n');
  const message = commitRawBuf.slice(sep + 2).toString('utf8');
  const commitRaw = commitRawBuf.slice(0, sep).toString('utf8');
  const treeSha = commitRaw.match(/^tree ([0-9a-f]+)/m)[1];
  const parentSha = commitRaw.match(/^parent ([0-9a-f]+)/m)[1];
  const authorM = commitRaw.match(/^author (.+) (\d+) ([+-]\d{4})$/m);
  const committerM = commitRaw.match(/^committer (.+) (\d+) ([+-]\d{4})$/m);
  const toGitDate = (epoch, tz) => {
    const d = new Date(+epoch * 1000);
    // Git 提交里的时间是带时区偏移的本地时间；GitHub API 接受 ISO+offset
    const sign = tz[0], hh = tz.slice(1, 3), mm = tz.slice(3);
    const shifted = new Date(+epoch * 1000 + (sign === '+' ? 1 : -1) * (+hh * 3600 + +mm * 60) * 1000);
    return shifted.toISOString().replace('Z', '') .replace(/\.\d{3}$/, '') + tz.slice(0, 3) + ':' + mm;
  };
  const nameEmail = s => { const m = s.match(/^(.*?) <(.*?)>$/); return {name: m[1], email: m[2]}; };

  // 1. blob：用本地 blob 原始字节
  const changed = git('diff-tree --no-commit-id -r HEAD').split('\n').filter(Boolean)
    .map(l => l.split(/\s+/));
  console.log('changed entries:', changed.length);
  const entries = [];
  for(const c of changed){
    const newSha = c[3], path = c.slice(5).join(' ');
    const content = execSync('git cat-file blob ' + newSha, {maxBuffer: 64 * 1024 * 1024});
    const blob = await api('POST', '/git/blobs', {content: content.toString('base64'), encoding: 'base64'});
    if(blob.sha !== newSha) throw new Error('blob sha 不一致: ' + path + ' local=' + newSha + ' remote=' + blob.sha);
    entries.push({path, mode: '100644', type: 'blob', sha: blob.sha});
    console.log('blob ok', path, blob.sha);
  }
  // 2. tree
  const parentTree = git('cat-file commit ' + parentSha).match(/^tree ([0-9a-f]+)/m)[1];
  const tree = await api('POST', '/git/trees', {base_tree: parentTree, tree: entries});
  if(tree.sha !== treeSha) throw new Error('tree sha 不一致: local=' + treeSha + ' remote=' + tree.sha);
  console.log('tree ok', tree.sha);
  // 3. commit
  const author = {...nameEmail(authorM[1]), date: toGitDate(authorM[2], authorM[3])};
  const committer = {...nameEmail(committerM[1]), date: toGitDate(committerM[2], committerM[3])};
  const commit = await api('POST', '/git/commits', {message, tree: tree.sha, parents: [parentSha], author, committer});
  if(commit.sha !== headSha) throw new Error('commit sha 不一致: local=' + headSha + ' remote=' + commit.sha);
  console.log('commit ok', commit.sha);
  // 4. refs
  await api('PATCH', '/git/refs/heads/main', {sha: headSha, force: false});
  console.log('main -> ' + headSha);
  try {
    await api('POST', '/git/refs', {ref: 'refs/tags/' + TAG, sha: headSha});
    console.log('tag ' + TAG + ' created');
  } catch(e){
    if(String(e).includes('422')){
      await api('PATCH', '/git/refs/tags/' + TAG, {sha: headSha, force: true});
      console.log('tag ' + TAG + ' updated');
    } else throw e;
  }
  console.log('PUSH OK');
})().catch(e => { console.error('FAIL:', e.message); process.exit(1); });
