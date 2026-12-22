// ファンタジー英会話RPG ワイヤーフレーム（Claude Artifacts 互換の単一 React コンポーネント）
// 単体版の index.html と同じ画面構成・状態遷移です。変更する場合は両方を更新してください。
import React, { useEffect, useReducer } from 'react';

// ---------- データ ----------
const TURNS = [
  { kind: '交渉', who: '門番', line: 'Halt! Why are you here?', ja: '薬を届けると伝えよう', words: ['deliver（届ける）', 'medicine（薬）'],
    choices: ['I am here to deliver medicine.', 'I have medicine for the village.'] },
  { kind: '交渉', who: '門番', line: 'The bridge is closed because of the mist.', ja: '通行を頼もう', words: ['cross（渡る）', 'bridge（橋）'],
    choices: ['Can I cross the bridge?', 'Please let me cross the bridge.'] },
  { kind: '戦闘', who: '霧狼 ＆ 仲間の弓使い', line: 'A wolf! What should I do?', ja: '仲間に指示して狼を追い払うか警戒しよう', words: ['scare away（追い払う）', 'watch out（気をつけて）'],
    choices: ['Help me scare it away!', 'Watch out! Stay back!'] },
];
const PHRASES = [
  { id: 'can', en: 'Can I ...?', rpg: 'Can I cross the bridge?', real: '駅で "Can I use this ticket?"（この切符使えますか？）' },
  { id: 'here', en: 'I am here to ...', rpg: 'I am here to deliver medicine.', real: '受付で "I am here to see Ms. Smith."（スミスさんに会いに来ました）' },
  { id: 'watch', en: 'Watch out!', rpg: 'Watch out! Stay back!', real: '道で "Watch out! A bike!"（危ない、自転車！）' },
];

// ---------- 状態と遷移（index.html と同一ロジック） ----------
const INITIAL = {
  screen: 'onboard', age: false, voice: false, sheet: false,
  turn: 0, trust: 0, hp: 3, enemy: 2, hint: false, choices: false, msg: null, pending: null,
  result: 'polish', bonus: false, cleared: false, ai: 4, equip: [], practiced: null, toast: null, view: 'phone',
};

function questAt(s, turn) {
  return { ...s, screen: 'quest', sheet: false, turn, trust: Math.min(turn, 2), hp: 3, enemy: 2,
    hint: false, choices: false, msg: null, pending: null, bonus: false, result: 'polish', toast: null };
}

function succeed(s, choice) {
  const next = { ...s, pending: { kind: 'advance', ms: 1400 } };
  if (s.turn < 2) {
    next.trust = s.turn + 1;
    next.msg = `成功！「${TURNS[s.turn].choices[choice]}」 信頼ゲージ +1`;
  } else if (choice === 0) {
    next.enemy = 0;
    next.msg = `成功！「${TURNS[2].choices[0]}」 弓使いと狼を追い払った`;
  } else {
    next.msg = `成功！「${TURNS[2].choices[1]}」 突進を回避、狼は退散した`;
  }
  return next;
}

function reduce(s, a) {
  switch (a.type) {
    case 'toggle': return { ...s, [a.key]: !s[a.key] };
    case 'view': return { ...s, view: a.view };
    case 'go': return { ...s, screen: a.screen, sheet: false, pending: null, msg: null, toast: null, practiced: null };
    case 'start': return s.age && s.voice ? { ...s, screen: 'home' } : s;
    case 'quest': return questAt(s, 0);
    case 'jump': {
      const t = a.target;
      const base = { ...s, sheet: false, pending: null, msg: null, toast: null, practiced: null, view: 'phone' };
      if (t.startsWith('quest')) return { ...questAt(base, Number(t.slice(5))), view: 'phone' };
      if (t === 'result' || t === 'reward') {
        return { ...base, screen: 'result', turn: 2, trust: 2, result: t === 'result' ? 'polish' : 'reward', bonus: false };
      }
      if (t === 'paywall') return { ...base, screen: 'home', sheet: true };
      return { ...base, screen: t };
    }
    case 'mic': return s.pending || s.ai <= 0 ? s : { ...s, msg: '聞き取り中…（疑似判定）', pending: { kind: 'mic', ms: 900 } };
    case 'choose': return s.pending ? s : succeed(s, a.index);
    case 'misheard': return s.pending ? s : { ...s, msg: '聞き取れませんでした。HP・ゲージは変化なし。もう一度どうぞ' };
    case 'nocounter': return s.pending ? s : { ...s, hp: Math.max(1, s.hp - 1), msg: '対処せず行動が確定 → 突進を受けた（HP -1）' };
    case 'polish': return s.pending || s.ai <= 0 ? s : { ...s, pending: { kind: 'polish', ms: 900 } };
    case 'skip': return { ...s, pending: null, result: 'reward' };
    case 'claim': return { ...s, screen: 'home', cleared: true, pending: null };
    case 'resolve': {
      if (!s.pending) return s;
      const kind = s.pending.kind;
      if (kind === 'mic') return succeed({ ...s, ai: s.ai - 1, pending: null }, 0);
      if (kind === 'polish') return { ...s, ai: s.ai - 1, bonus: true, result: 'reward', pending: null };
      if (s.turn < 2) return { ...s, turn: s.turn + 1, hint: false, choices: false, msg: null, pending: null };
      return { ...s, screen: 'result', result: 'polish', msg: null, pending: null };
    }
    case 'practice': return { ...s, practiced: a.id };
    case 'equip': {
      if (s.equip.includes(a.id)) return { ...s, equip: s.equip.filter((x) => x !== a.id), toast: null };
      if (s.equip.length >= 2) return { ...s, toast: '装備スロットは2つまで' };
      return { ...s, equip: [...s.equip, a.id], toast: null };
    }
    case 'toast': return { ...s, toast: a.text };
    case 'reset': return { ...INITIAL };
    default: return s;
  }
}

function currentKey(s) {
  if (s.screen === 'home') return s.sheet ? 'paywall' : 'home';
  if (s.screen === 'quest') return 'quest' + s.turn;
  if (s.screen === 'result') return s.result === 'polish' ? 'result' : 'reward';
  return s.screen;
}

const EXITS = {
  onboard: ['はじめる（ゲストで開始）／Appleでサインイン → ホーム'],
  home: ['第1話ノード → クエスト Turn 1', '言霊帳タブ／本日の復習依頼 → 言霊帳', '[＋上限解放] → 課金シート'],
  paywall: ['閉じる → ホーム'],
  quest0: ['成功（発話 or 2択） → Turn 2', '中断 → ホーム'],
  quest1: ['成功（発話 or 2択） → Turn 3', '中断 → ホーム'],
  quest2: ['成功（追い払う or 警戒） → 磨き直し', '中断 → ホーム'],
  result: ['もう一度言ってみる／スキップ → クリア報酬'],
  reward: ['ギルドへ戻る → ホーム'],
  book: ['ギルドタブ → ホーム'],
};

const CSS = `
.wf, .wf * { box-sizing: border-box; margin: 0; padding: 0; }
.wf { min-height: 100vh; background: #ececec; color: #222; font-family: -apple-system, "Hiragino Sans", "Yu Gothic UI", "Meiryo", sans-serif; font-size: 13px; line-height: 1.5; }
.wf button, .wf input { font: inherit; color: inherit; }
.top { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: space-between; padding: 10px 16px; background: #fff; border-bottom: 1px solid #ccc; }
.top h1 { font-size: 15px; }
.legend { color: #666; font-size: 12px; }
.legend b { display: inline-block; width: 10px; height: 10px; background: #2f6fde; margin-right: 4px; }
.viewtabs { display: none; gap: 4px; }
.cols { display: flex; gap: 24px; justify-content: center; align-items: flex-start; padding: 16px; }
.map { width: 470px; background: #fff; border: 1px solid #ccc; border-radius: 10px; padding: 14px; }
.map h2 { font-size: 13px; margin-bottom: 10px; }
.row { display: flex; gap: 6px; align-items: center; justify-content: center; }
.node { border: 1.5px solid #888; border-radius: 6px; background: #fff; padding: 6px 8px; cursor: pointer; text-align: center; min-width: 92px; font-size: 12px; }
.node small { display: block; color: #777; font-size: 10px; }
.node.cur { border-color: #2f6fde; background: #e8f0fd; box-shadow: 0 0 0 3px #2f6fde55; font-weight: bold; }
.node.sub { border-style: dashed; }
.arrow { text-align: center; color: #666; font-size: 11px; padding: 4px 0; }
.arrow.side { padding: 0; white-space: nowrap; }
.group { border: 1px dashed #bbb; border-radius: 8px; padding: 8px; }
.group > p { font-size: 10px; color: #777; text-align: center; margin-bottom: 6px; }
.exits { margin-top: 12px; border-top: 1px solid #ddd; padding-top: 8px; font-size: 12px; }
.exits li { margin-left: 18px; }
.phonewrap { text-align: center; }
.phone { position: relative; width: 375px; height: 780px; border: 10px solid #333; border-radius: 46px; background: #fafafa; overflow: hidden; text-align: left; display: flex; flex-direction: column; }
.notch { height: 30px; flex: none; display: flex; justify-content: center; }
.notch i { width: 110px; height: 22px; margin-top: 5px; background: #333; border-radius: 12px; }
.screen { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.hdr { flex: none; display: flex; justify-content: space-between; align-items: center; gap: 6px; padding: 8px 12px; border-bottom: 1.5px solid #bbb; }
.body { flex: 1; min-height: 0; overflow-y: auto; padding: 12px; display: flex; flex-direction: column; gap: 10px; }
.body > * { flex: none; }
.tabbar { flex: none; display: flex; border-top: 1.5px solid #bbb; }
.tabbar button { flex: 1; border: 0; background: none; padding: 12px 0 16px; cursor: pointer; color: #888; }
.tabbar button.on { color: #2f6fde; font-weight: bold; border-top: 3px solid #2f6fde; }
.btn { border: 1.5px solid #2f6fde; color: #2f6fde; background: #fff; border-radius: 8px; padding: 8px 10px; cursor: pointer; }
.btn.fill { background: #2f6fde; color: #fff; }
.btn.plain { border-color: #999; color: #444; }
.btn.on { background: #e8f0fd; }
.btn.sm { padding: 3px 8px; font-size: 11px; }
.btn.wide { width: 100%; }
.btn:disabled { border-color: #ccc; background: #eee; color: #999; cursor: not-allowed; }
.box { border: 1.5px solid #bbb; border-radius: 8px; background: #fff; padding: 10px; }
.box.dash { border-style: dashed; color: #666; }
.ph { border: 1.5px dashed #aaa; border-radius: 8px; background: repeating-linear-gradient(45deg, #eee, #eee 8px, #f6f6f6 8px, #f6f6f6 16px); color: #666; text-align: center; display: flex; align-items: center; justify-content: center; }
.label { font-size: 10px; color: #777; }
.center { text-align: center; }
.check { display: flex; gap: 8px; align-items: flex-start; cursor: pointer; }
.check input { margin-top: 4px; accent-color: #2f6fde; }
.quest { display: block; width: 100%; text-align: left; border: 1.5px solid #bbb; border-radius: 8px; background: #fff; padding: 8px 10px; cursor: pointer; }
.quest.open { border-color: #2f6fde; }
.quest.locked { background: #eee; color: #888; }
.quest.future { border-style: dashed; background: none; color: #888; }
.link { text-align: center; color: #999; line-height: 1; }
.two { display: flex; gap: 8px; align-items: stretch; }
.two > * { flex: 1; min-width: 0; }
.status { display: flex; flex-wrap: wrap; gap: 6px; justify-content: space-between; align-items: center; }
.gauge { display: inline-block; width: 36px; height: 9px; border: 1px solid #777; margin-left: 3px; vertical-align: middle; }
.gauge.on { background: #555; }
.badge { display: inline-block; border: 1.5px solid #555; border-radius: 10px; padding: 0 8px; font-size: 11px; background: #fff; }
.bubble { border: 1.5px solid #888; border-radius: 12px; padding: 8px 10px; background: #fff; display: flex; gap: 8px; align-items: center; justify-content: space-between; }
.msg { border-left: 4px solid #555; background: #eee; padding: 6px 8px; }
.actions { flex: none; border-top: 1.5px solid #bbb; padding: 8px 12px 14px; display: flex; flex-direction: column; gap: 6px; max-height: 55%; overflow-y: auto; }
.actions > * { flex: none; }
.mic { padding: 14px; font-weight: bold; }
.debug { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; justify-content: center; }
.debug button { border: 1px dashed #999; background: none; border-radius: 4px; font-size: 10px; color: #666; padding: 2px 6px; cursor: pointer; }
.shade { position: absolute; inset: 0; background: #0006; display: flex; flex-direction: column; justify-content: flex-end; }
.sheet { background: #fafafa; border-radius: 18px 18px 0 0; padding: 14px 14px 20px; display: flex; flex-direction: column; gap: 10px; max-height: 88%; overflow-y: auto; }
.sheet > * { flex: none; }
.toast { position: absolute; left: 20px; right: 20px; bottom: 70px; background: #333; color: #fff; border-radius: 8px; padding: 8px 10px; text-align: center; cursor: pointer; }
.hintline { margin-top: 8px; color: #666; font-size: 11px; }
@media (max-width: 920px) {
  .viewtabs { display: flex; }
  .cols .map, .cols .phonewrap { display: none; }
  .cols.show-map .map { display: block; width: 100%; max-width: 470px; }
  .cols.show-phone .phonewrap { display: block; }
}
@media (max-width: 400px) {
  .cols { padding: 8px 0; }
  .phone { width: 100%; min-width: 320px; }
  .map .row { flex-wrap: wrap; }
}
`;

// ---------- 表示 ----------
function Btn({ cls = '', children, ...props }) {
  return <button type="button" className={`btn ${cls}`} {...props}>{children}</button>;
}

function Node({ s, d, id, title, sub, cls = '' }) {
  const cur = currentKey(s) === id;
  return (
    <button type="button" className={`node ${cls} ${cur ? 'cur' : ''}`} aria-current={cur ? 'page' : undefined}
      onClick={() => d({ type: 'jump', target: id })}>{title}<small>{sub}</small></button>
  );
}

function MapView({ s, d }) {
  const p = { s, d };
  return (
    <section className="map">
      <h2>① 画面動線マップ（クリックでジャンプ）</h2>
      <div className="row"><Node {...p} id="onboard" title="1. 登録・年齢確認" sub="初回のみ" /></div>
      <div className="arrow">↓ はじめる／Appleでサインイン</div>
      <div className="row">
        <Node {...p} id="paywall" title="課金シート" sub="重ねて表示" cls="sub" />
        <span className="arrow side">⇄<br />上限解放</span>
        <Node {...p} id="home" title="2. ホーム" sub="ギルド掲示板＋地図" />
        <span className="arrow side">⇄<br />タブ</span>
        <Node {...p} id="book" title="5. 言霊帳" sub="復習・図鑑" />
      </div>
      <div className="arrow">↓ 第1話を選択　／　↑ 中断で戻る</div>
      <div className="group"><p>3. クエスト（交渉・戦闘 共通UI）</p>
        <div className="row">
          <Node {...p} id="quest0" title="Turn 1" sub="交渉" />→
          <Node {...p} id="quest1" title="Turn 2" sub="交渉" />→
          <Node {...p} id="quest2" title="Turn 3" sub="戦闘" />
        </div>
      </div>
      <div className="arrow">↓ 3ターン達成（シート表示）</div>
      <div className="group"><p>4. 結果ボトムシート</p>
        <div className="row">
          <Node {...p} id="result" title="4A. 磨き直し" sub="任意" />→
          <Node {...p} id="reward" title="4B. クリア報酬" sub="EXP・フレーズ" />
        </div>
      </div>
      <div className="arrow">↺ ギルドへ戻る → 2. ホーム</div>
      <div className="exits">
        <strong>現在の画面から行ける先</strong>
        <ul>{EXITS[currentKey(s)].map((e) => <li key={e}>{e}</li>)}</ul>
      </div>
    </section>
  );
}

function Onboard({ s, d }) {
  const ok = s.age && s.voice;
  const check = (key, label) => (
    <label className="check box">
      <input type="checkbox" checked={s[key]} onChange={() => d({ type: 'toggle', key })} />
      <span>{label}</span>
    </label>
  );
  return (
    <div className="body">
      <div className="ph" style={{ height: 200 }}>アプリタイトル枠<br />（仮：ファンタジー英会話RPG）</div>
      <p className="label">ご利用の前に確認してください</p>
      {check('age', '私は18歳以上です')}
      {check('voice', 'AI判定のための音声送信に同意します（録音は保存されません）')}
      <div style={{ flex: 1 }} />
      {!ok && <p className="label center">2つにチェックすると開始できます</p>}
      <Btn cls="fill wide" disabled={!ok} onClick={() => d({ type: 'start' })}>はじめる（ゲストで開始）</Btn>
      <Btn cls="plain wide" disabled={!ok} onClick={() => d({ type: 'start' })}>　Appleでサインイン</Btn>
    </div>
  );
}

function TabBar({ s, d }) {
  const tab = (screen, label) => (
    <button type="button" className={s.screen === screen ? 'on' : ''} onClick={() => d({ type: 'go', screen })}>{label}</button>
  );
  return <nav className="tabbar">{tab('home', 'ギルド（ホーム）')}{tab('book', '言霊帳（復習・図鑑）')}</nav>;
}

function Home({ s, d }) {
  const branch = (name) => (
    <button type="button" className={`quest ${s.cleared ? '' : 'locked'}`}
      onClick={() => d({ type: 'toast', text: s.cleared ? `「${name}」は本プロトタイプ未収録` : '第1話クリアで解放' })}>
      {s.cleared ? name : `🔒 ${name}`}<br /><span className="label">{s.cleared ? '解放済み（未収録）' : 'ロック中'}</span>
    </button>
  );
  return (
    <>
      <div className="hdr">
        <strong>Lv.1 <span className="label">EXP {s.cleared ? 30 : 0}/100</span></strong>
        <span>AI発話 残り {s.ai}/4回 <Btn cls="sm" onClick={() => d({ type: 'toggle', key: 'sheet' })}>[＋上限解放]</Btn></span>
      </div>
      <div className="body">
        <p className="label">クエスト地図（ノード接続型）</p>
        <button type="button" className="quest open" onClick={() => d({ type: 'quest' })}>
          <strong>第1話『霧の橋と最後の薬便』</strong><br />
          <span className="label">{s.cleared ? 'クリア済み・再挑戦できます' : '選択可 ▶'}</span>
        </button>
        <div className="link">┌────┴────┐</div>
        <div className="two">{branch('渡し船')}{branch('森の小道')}</div>
        <div className="link">┊</div>
        <div className="quest future">遺跡の謎解き（Phase 2）<br /><span className="label">将来拡張プレースホルダ</span></div>
        <div className="box">
          <p className="label">本日の復習依頼</p>
          <div className="status"><span>"Can I ...?" をもう一度</span><Btn cls="sm" onClick={() => d({ type: 'go', screen: 'book' })}>復習する</Btn></div>
        </div>
      </div>
      <TabBar s={s} d={d} />
    </>
  );
}

function Quest({ s, d }) {
  const t = TURNS[s.turn];
  const battle = s.turn === 2;
  const busy = !!s.pending;
  return (
    <>
      <div className="hdr">
        <Btn cls="plain sm" onClick={() => d({ type: 'go', screen: 'home' })}>× 中断</Btn>
        <strong>Turn {s.turn + 1}/3 {t.kind}</strong>
        <span className="label">AI残 {s.ai}/4</span>
      </div>
      <div className="body">
        {battle ? (
          <div className="box status">
            <span>味方HP <strong>{'♥'.repeat(s.hp) + '♡'.repeat(3 - s.hp)}</strong>（{s.hp}/3）</span>
            <span>敵HP（霧狼）<strong>{s.enemy}/2</strong></span>
            <span className="badge">{s.enemy ? '⚠️ 予告: 次の行動後に突進 (-1)' : '追い払った'}</span>
            <span className="label">英語ミスだけでは被弾しない。行動確定後に判定</span>
          </div>
        ) : (
          <div className="box status">
            <span>相手の信頼ゲージ <i className={`gauge ${s.trust > 0 ? 'on' : ''}`} /><i className={`gauge ${s.trust > 1 ? 'on' : ''}`} /></span>
            <strong>{s.trust}/2</strong>
          </div>
        )}
        {battle ? (
          <div className="two">
            <div className="ph" style={{ height: 100 }}>立ち絵枠<br />霧狼</div>
            <div className="ph" style={{ height: 100 }}>立ち絵枠<br />仲間の弓使い</div>
          </div>
        ) : <div className="ph" style={{ height: 120 }}>立ち絵枠：門番</div>}
        <div className="bubble">
          <span><span className="label">{battle ? '弓使い' : t.who}</span><br />{t.line}</span>
          <Btn cls="sm" aria-label="音声再生" onClick={() => d({ type: 'toast', text: '音声再生（ダミー）' })}>🔊</Btn>
        </div>
        <div className="box"><span className="label">ミッション</span><br /><strong>{t.ja}</strong></div>
        {s.msg && <div className="msg" role="status">{s.msg}</div>}
      </div>
      <div className="actions">
        <Btn cls="fill wide mic" disabled={busy || s.ai <= 0} onClick={() => d({ type: 'mic' })}>🎤 タップで英語を話す（最大10秒）</Btn>
        {s.ai <= 0 && <p className="label center">今週の無料AI発話枠を使い切りました。お手本2択で進めます</p>}
        <div className="two">
          <Btn cls={s.hint ? 'on' : ''} aria-pressed={s.hint} onClick={() => d({ type: 'toggle', key: 'hint' })}>[💡 単語ヒント]</Btn>
          <Btn cls={s.choices ? 'on sm' : 'sm'} aria-pressed={s.choices} onClick={() => d({ type: 'toggle', key: 'choices' })}>[📖 お手本2択で進む（声なしOK）]</Btn>
        </div>
        {s.hint && <div className="box">{t.words.join('　/　')}</div>}
        {s.choices && t.choices.map((c, index) => (
          <Btn key={c} cls="wide" disabled={busy} onClick={() => d({ type: 'choose', index })}>{c}</Btn>
        ))}
        <div className="debug">
          <span className="label">状態確認用:</span>
          <button type="button" onClick={() => d({ type: 'misheard' })}>聞き取り失敗</button>
          {battle && <button type="button" onClick={() => d({ type: 'nocounter' })}>対処せず行動確定</button>}
        </div>
      </div>
    </>
  );
}

function Result({ s, d }) {
  return (
    <>
      <div className="hdr"><span className="label">第1話『霧の橋と最後の薬便』</span><span className="label">AI残 {s.ai}/4</span></div>
      <div className="body"><div className="ph" style={{ height: 160 }}>クエスト画面（背景）</div></div>
      <div className="shade">
        <div className="sheet">
          {s.result === 'polish' ? (
            <>
              <strong className="center">クエスト達成！</strong>
              <div className="box">
                <p className="label">ステップA（任意）磨き直しボーナス</p>
                <p>あなたの発話：<em>"Medicine for the village!"</em></p>
                <div className="link">↓</div>
                <p>自然な表現：<strong>"I am here to deliver medicine."</strong></p>
              </div>
              {s.pending && <div className="msg" role="status">聞き取り中…（疑似判定）</div>}
              <Btn cls="fill wide" disabled={!!s.pending || s.ai <= 0} onClick={() => d({ type: 'polish' })}>[🎤 もう一度言ってみる（★+1）]</Btn>
              {s.ai <= 0 && <p className="label center">AI発話枠がないためスキップしてください</p>}
              <Btn cls="plain wide" onClick={() => d({ type: 'skip' })}>[スキップして報酬へ]</Btn>
            </>
          ) : (
            <>
              <strong className="center">ステップB：クリア報酬</strong>
              {s.bonus && <div className="msg">磨き直し成功 ★+1</div>}
              <div className="box center"><strong>EXP +30</strong></div>
              <div className="box"><p className="label">習得フレーズ</p><strong>Can I ...?</strong></div>
              <div className="box dash"><p className="label">🌍 現実での使い道（Real-life Example）</p>{PHRASES[0].real}</div>
              <Btn cls="fill wide" onClick={() => d({ type: 'claim' })}>[ギルドへ戻る]</Btn>
            </>
          )}
        </div>
      </div>
    </>
  );
}

function Book({ s, d }) {
  const phraseState = (id) => {
    if (id === 'watch') return '熟練★';
    if (id === 'here') return s.bonus ? '熟練★' : '習得';
    return s.cleared ? '習得' : '発見';
  };
  return (
    <>
      <div className="hdr"><strong>言霊帳（フレーズ図鑑・復習）</strong></div>
      <div className="body">
        <p className="label">ボス戦ヒント装備スロット</p>
        <div className="two">
          {[0, 1].map((i) => (
            <div key={i} className={`box center ${s.equip[i] ? '' : 'dash'}`}>
              {s.equip[i] ? PHRASES.find((p) => p.id === s.equip[i]).en : '空き'}
            </div>
          ))}
        </div>
        <p className="label">状態：発見 → 習得 → 熟練★</p>
        {PHRASES.map((p) => (
          <div key={p.id} className="box">
            <div className="status"><strong>{p.en}</strong><span className="badge">{phraseState(p.id)}</span></div>
            <div className="two" style={{ margin: '6px 0' }}>
              <div className="box"><p className="label">⚔ RPG内のセリフ</p>{p.rpg}</div>
              <div className="box dash"><p className="label">🌍 現実での使い道（Real-life Example）</p>{p.real}</div>
            </div>
            <div className="two">
              <Btn cls="sm" onClick={() => d({ type: 'practice', id: p.id })}>[🔊 無料練習（AI枠消費なし）]</Btn>
              <Btn cls="plain sm" onClick={() => d({ type: 'equip', id: p.id })}>{s.equip.includes(p.id) ? '装備を外す' : 'ヒントに装備'}</Btn>
            </div>
            {s.practiced === p.id && <div className="msg" role="status" style={{ marginTop: 6 }}>お手本再生 → 練習OK（ダミー・AI枠消費なし）</div>}
          </div>
        ))}
      </div>
      <TabBar s={s} d={d} />
    </>
  );
}

function Paywall({ d }) {
  return (
    <div className="shade">
      <div className="sheet">
        <div className="status"><strong>有料プラン案内</strong><Btn cls="plain sm" onClick={() => d({ type: 'toggle', key: 'sheet' })}>閉じる</Btn></div>
        <p>AI判定 <strong>月360回</strong>まで</p>
        <div className="two">
          <div className="box center">月額<br /><strong>月1,480円</strong></div>
          <div className="box center">年額<br /><strong>年12,800円</strong></div>
        </div>
        <Btn cls="fill wide" onClick={() => d({ type: 'toast', text: '購入処理は本プロトタイプ未実装' })}>購入へ進む（ダミー）</Btn>
      </div>
    </div>
  );
}

const VIEWS = { onboard: Onboard, home: Home, quest: Quest, result: Result, book: Book };

export default function AppWireframe() {
  const [s, d] = useReducer(reduce, INITIAL);

  useEffect(() => {
    if (!s.pending) return undefined;
    const timer = setTimeout(() => d({ type: 'resolve' }), s.pending.ms);
    return () => clearTimeout(timer);
  }, [s.pending]);

  const Screen = VIEWS[s.screen];
  return (
    <div className="wf">
      <style>{CSS}</style>
      <header className="top">
        <h1>ファンタジー英会話RPG（仮）ワイヤーフレーム</h1>
        <span className="legend"><b />青＝操作箇所・現在地</span>
        <div className="viewtabs">
          <Btn cls={s.view === 'map' ? 'on sm' : 'sm'} onClick={() => d({ type: 'view', view: 'map' })}>① 動線マップ</Btn>
          <Btn cls={s.view === 'phone' ? 'on sm' : 'sm'} onClick={() => d({ type: 'view', view: 'phone' })}>② 画面プレビュー</Btn>
        </div>
        <Btn cls="plain sm" onClick={() => d({ type: 'reset' })}>最初からやり直す</Btn>
      </header>
      <main className={`cols show-${s.view}`}>
        <MapView s={s} d={d} />
        <section className="phonewrap">
          <div className="phone">
            <div className="notch"><i /></div>
            {/* 画面が変わったら key で作り直し、スクロール位置を先頭に戻す */}
            <div className="screen" data-screen={currentKey(s)} key={currentKey(s)}><Screen s={s} d={d} /></div>
            {s.screen === 'home' && s.sheet && <Paywall d={d} />}
            {s.toast && <button type="button" className="toast" onClick={() => d({ type: 'toast', text: null })}>{s.toast}（タップで閉じる）</button>}
          </div>
          <p className="hintline">② インタラクティブ画面プレビュー（iPhone縦）</p>
        </section>
      </main>
    </div>
  );
}
