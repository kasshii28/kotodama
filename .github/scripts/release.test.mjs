import assert from 'node:assert/strict';
import { test } from 'node:test';
import { release } from './release.mjs';

const SHA = 'a'.repeat(40);

function mock({ tags = [], releases = [], tagSha = SHA, failAt } = {}) {
  const calls = [];
  const run = (args) => {
    calls.push(args);
    const command = args.join(' ');
    if (failAt && command.includes(failAt)) throw new Error('API障害');
    if (command.includes('matching-refs')) return tags.map((t) => `refs/tags/${t}\n`).join('');
    if (command.includes('/releases ')) return releases.map((t) => `${t}\n`).join('');
    if (command.includes('/commits/tags/')) return `${tagSha}\n`;
    return '';
  };
  const created = () => calls.filter((args) => args[0] === 'release');
  return { run, calls, created };
}

const publish = (version, gh) => release({ version, sha: SHA, repo: 'owner/repo', run: gh.run });

test('厳格な X.Y.Z 以外は API を呼ばず停止する', () => {
  for (const version of [
    '1.0',
    '1.0.0.0',
    'v1.0.0',
    '1.0.0-rc.1',
    '1.0.0+1',
    '01.0.0',
    '1.0.0\n',
    ' 1.0.0',
    '',
    undefined,
    100,
  ]) {
    const gh = mock();
    assert.throws(() => publish(version, gh), /X\.Y\.Z/, JSON.stringify(version));
    assert.equal(gh.calls.length, 0);
  }
});

test('0.0.0 は API を呼ばず正常に skip する', () => {
  const gh = mock({ tags: ['v1.0.0'] });
  assert.equal(publish('0.0.0', gh), 'skip-initial');
  assert.equal(gh.calls.length, 0);
});

test('新版は対象 SHA を指定して作成する', () => {
  const gh = mock({ tags: ['v0.9.0'], releases: ['v0.9.0'] });
  assert.equal(publish('0.10.0', gh), 'created');
  assert.deepEqual(gh.created(), [
    [
      'release',
      'create',
      'v0.10.0',
      '--repo',
      'owner/repo',
      '--title',
      'v0.10.0',
      '--generate-notes',
      '--target',
      SHA,
    ],
  ]);
});

test('全タグの数値最大より古い版はエラー', () => {
  for (const [version, tag] of [
    ['0.9.0', 'v0.10.0'],
    ['1.0.0', 'v1.0.1'],
    ['9.0.0', 'v10.0.0'],
    ['1.0.9007199254740992', 'v1.0.9007199254740993'],
  ]) {
    const gh = mock({ tags: ['v0.0.1', tag], releases: [`v${version}`] });
    assert.throws(() => publish(version, gh), /古いバージョン/, `${version} < ${tag}`);
    assert.equal(gh.created().length, 0);
  }
});

test('vX.Y.Z 形式でないタグは比較しない', () => {
  const gh = mock({ tags: ['v9.0.0-rc.1', 'v9', 'vnext'] });
  assert.equal(publish('1.0.0', gh), 'created');
});

test('同版の Release があれば skip する', () => {
  const gh = mock({ tags: ['v1.0.0'], releases: ['v1.0.0'], tagSha: 'b'.repeat(40) });
  assert.equal(publish('1.0.0', gh), 'skip-released');
  assert.equal(gh.created().length, 0);
});

test('タグのみで同じ SHA なら --verify-tag で復旧する', () => {
  const gh = mock({ tags: ['v1.0.0'] });
  assert.equal(publish('1.0.0', gh), 'recovered');
  assert.equal(gh.created().length, 1);
  assert.ok(gh.created()[0].includes('--verify-tag'));
  assert.ok(!gh.created()[0].includes('--target'));
});

test('タグのみで異なる SHA なら停止する', () => {
  const gh = mock({ tags: ['v1.0.0'], tagSha: 'b'.repeat(40) });
  assert.throws(() => publish('1.0.0', gh), /別のコミット/);
  assert.equal(gh.created().length, 0);
});

test('API 障害は停止し、後続の呼び出しをしない', () => {
  for (const failAt of ['matching-refs', '/releases ', '/commits/tags/', 'release create']) {
    const gh = mock({ tags: ['v1.0.0'], failAt });
    assert.throws(() => publish('1.0.0', gh), /API障害/, failAt);
    assert.ok(gh.calls.at(-1).join(' ').includes(failAt));
  }
});
