import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// 先頭ゼロや接尾辞を許さない数字のみの X.Y.Z
const NUMBER = '(0|[1-9][0-9]*)';
const VERSION = new RegExp(`^${NUMBER}\\.${NUMBER}\\.${NUMBER}$`);

function parse(version) {
  const match = typeof version === 'string' ? VERSION.exec(version) : null;
  return match ? match.slice(1).map(BigInt) : null;
}

function compare(a, b) {
  const i = a.findIndex((part, index) => part !== b[index]);
  if (i === -1) return 0;
  return a[i] > b[i] ? 1 : -1;
}

const lines = (output) =>
  output
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

// run は gh の引数を受けて標準出力を返す。失敗時は例外を投げ、そのまま処理を止める。
export function release({ version, sha, repo, run }) {
  const current = parse(version);
  if (!current)
    throw new Error(`expo.version は数字の X.Y.Z が必要です: ${JSON.stringify(version)}`);
  if (version === '0.0.0') return 'skip-initial';
  if (!sha || !repo) throw new Error('GITHUB_SHA と GITHUB_REPOSITORY が必要です');

  const tag = `v${version}`;
  const refs = lines(
    run(['api', '--paginate', `repos/${repo}/git/matching-refs/tags/v`, '--jq', '.[].ref']),
  );
  const tags = refs.map((ref) => ref.replace(/^refs\/tags\//, ''));
  const newer = tags.find((name) => {
    const other = name.startsWith('v') ? parse(name.slice(1)) : null;
    return other !== null && compare(other, current) > 0;
  });
  if (newer) throw new Error(`${tag} は既存タグ ${newer} より古いバージョンです`);

  const releases = lines(
    run(['api', '--paginate', `repos/${repo}/releases`, '--jq', '.[].tag_name']),
  );
  if (releases.includes(tag)) return 'skip-released';

  const create = ['release', 'create', tag, '--repo', repo, '--title', tag, '--generate-notes'];
  if (tags.includes(tag)) {
    // commits API は注釈付きタグもコミットの SHA に解決する
    const tagged = run(['api', `repos/${repo}/commits/tags/${tag}`, '--jq', '.sha']).trim();
    if (tagged !== sha)
      throw new Error(`タグ ${tag} は別のコミット ${tagged} を指しています (対象: ${sha})`);
    run([...create, '--verify-tag']);
    return 'recovered';
  }

  run([...create, '--target', sha]);
  return 'created';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const app = JSON.parse(readFileSync('apps/mobile/app.json', 'utf8'));
  const result = release({
    version: app.expo?.version,
    sha: process.env.GITHUB_SHA,
    repo: process.env.GITHUB_REPOSITORY,
    run: (args) =>
      execFileSync('gh', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }),
  });
  console.log(`release: ${result}`);
}
