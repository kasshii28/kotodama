# 03. 第1話台本『霧の橋と最後の薬便』＆MVP訓練依頼 `[MVP]`

## 1. エピソード概要 `[MVP]`

- **タイトル**: 第1話『霧の橋と最後の薬便』
- **想定プレイ時間**: 約3分30秒
- **構成**: 交渉2ターン ＋ 戦闘1ターン（別解あり） ＋ 任意磨き直し1回
- **登場キャラクター**:
  - **プレイヤー（案内人）**: 薬を運ぶ馬車の進行・交渉・指揮を担当。
  - **門番（Gatekeeper）**: 霧の橋を守る堅物な衛兵。封鎖令により通行を止めている。
  - **相棒（Partner / 護衛剣士）**: プレイヤーの英語指示に従って戦う・守る仲間。
  - **霧狼（Mist Wolf）**: 霧の中から襲いかかる魔獣（HP: 2、予告: 「次の行動後に突進 −1」）。
- **学習目標（現実場面からの逆算）**:
  1. 許可を求める（*"Can I ...?"*）
  2. 緊急性や理由を簡潔に伝える（*"It's an emergency. We have ..."*）
  3. 危険を知らせる／行動を指示する（*"Watch out!"*, *"Attack it!"*, *"Protect the cart!"*）
- **実用語彙率**: **目標90%以上（80%未満は不採用）**（確定集計前の断定値は置かず、台本確定時に異なり語数ベースで計測・検証する。架空語・呪文ゼロ）。また、**すべての選択肢・別解フレーズに漏れなく Real-life Example を紐付ける**ことを制作ルールとする。
- **実用語の判定基準**: 現代の日常・旅行・仕事の会話でそのまま使える英単語を実用語とする。架空語・固有名詞・古語と、世界観の題材としてしか使わない語（`wolf`）は含めない。対象はお手本2択・別解・磨き直し表現。語の一覧は `packages/shared/src/vocabulary.ts`、検査は同パッケージの単体テストで行う（訓練依頼2件も対象）。

---

## 2. タイムラインと全セリフ `[MVP]`

### 導入（約20秒）
- **背景**: 霧の橋・検問所（夕方〜霧）
- **ナレーション**: 麓の村へ最後の薬を運ぶ馬車が、霧の橋で止められた。日が落ちれば道は完全に閉ざされる。
- **門番**: *"Stop right there! The bridge is closed for today."*（そこまでだ！橋は本日封鎖されている。）

---

### ターン1：交渉パート1（通行許可を求める）
- **上部ゲージ**: 門番の信頼ゲージ `0 / 2`
- **日本語ミッション**: 橋を渡ってもいいか、丁寧に尋ねてみよう。
- **単語ヒント**: `Can I` / `cross` / `bridge`
- **お手本英文2択**:
  - A: *"Can I cross the bridge?"*（橋を渡ってもいいですか？）
  - B: *"May we pass through here?"*（ここを通ってもよろしいでしょうか？）
- **成功条件（`intent: "ask_permission"`）**: 通行・横断の許可を求める意図が伝わること。
- **成功時リアクション**:
  - 信頼ゲージ `0 → 1`
  - **門番（通常 `reply_id: "gate_ask_reason"`）**: *"Hmm... I have strict orders. Why are you in such a hurry?"*（うーん……厳命が出ているんだ。なぜそんなに急いでいる？）
  - **門番（緊急性のみ先行言及・薬に未言及時 `reply_id: "gate_ask_what_emergency"`）**: *"An emergency? What exactly are you carrying?"*（緊急だと？一体何を運んでいるんだ？）

---

### ターン2：交渉パート2（緊急の理由を伝える）
- **上部ゲージ**: 門番の信頼ゲージ `1 / 2`
- **日本語ミッション**: 緊急事態であること、薬を運んでいることを伝えよう。
- **単語ヒント**: `emergency` / `medicine` / `village`
- **お手本英文2択**:
  - A: *"It's an emergency. We have medicine."*（緊急なんです。薬を持っています。）
  - B: *"People are sick. We need to deliver this medicine."*（病人がいます。この薬を届ける必要があります。）
- **成功条件（`intent: "explain_emergency"`）**: 緊急性または薬・病人の事情が伝わること。
- **成功時リアクション**:
  - 信頼ゲージ `1 → 2`（満タン・開門！）
  - **門番**: *"Medicine for the village? All right, I'll open the gate. Be careful in the mist!"*（村への薬か？分かった、門を開けよう。霧の中では気をつけろよ！）

---

### ターン3：戦闘パート（霧狼の襲撃・1ターン決着＋別解分岐）
- **背景**: 霧の橋の上
- **ステータス表示**:
  - 味方HP: `♥♥♥`（3 / 3）
  - 霧狼HP: `2 / 2`
  - 敵の次行動予告: **「次の行動後に突進 −1」**
- **相棒**: *"A wolf! Tell me what to do!"*（狼だ！どうすればいい、指示をくれ！）
- **日本語ミッション**: 相棒に「攻撃」「回避」「馬車の護衛」のいずれかを英語で指示しよう！
- **単語ヒント**: `Watch out!` / `Attack` / `Protect` / `cart`
- **お手本英文2択（基本）**:
  - A: *"Attack it now!"*（今すぐ攻撃しろ！）
  - B: *"Watch out! Stay back!"*（危ない！下がって！）

#### 分岐・別解テーブル

| ルート | プレイヤー発話例 | 判定・条件 | 処理結果・演出 |
| :--- | :--- | :--- | :--- |
| **通常攻撃勝利** | *"Attack it!"* / *"Hit the wolf!"* | 必須意図 `command_attack` 達成 | 相棒が攻撃（敵HP **−2** → 0）。敵撃退により予告攻撃は発動せず**無傷で勝利**。 |
| **会心（クリティカル）勝利** | *"Attack it from the side!"* / *"Hit it now before it jumps!"* | 必須意図 `command_attack` ＋ 任意条件（手段・タイミング等）達成 | **CRITICAL!** 相棒の一撃（敵HP **−3** → 0）。演出強化＋英語ボーナス（`+2 EXP / +2 G`）。無傷で勝利。 |
| **回避ルート（ノーダメージ）** | *"Watch out!"* / *"Stay back!"* | 必須意図 `command_evade` 達成 | 相棒が素早く回避して敵の「突進 −1」を空振りさせ、**直後の仲間の自動牽制で霧狼を撃退し戦闘終了（追加のAI判定ターン不要）**。無傷クリア。 |
| **護衛・突破ルート（別解勝利）** | *"Protect the cart!"* / *"Keep moving, get across!"* | 必須意図 `command_protect_or_escape` 達成 | 相棒が馬車を守りながら霧狼を牽制し、そのまま橋を渡り切る**別解勝利**（無傷クリア）。 |
| **発話失敗・沈黙** | （無音・認識不能・意図不明） | 行動未確定 | **被弾なし**。相棒が *"Say that again?"* と促し、ヒントを強調表示して再入力。 |

---

### クリア＆任意磨き直し（約30秒）
- **相棒**: *"We made it across! Nice call!"*（渡り切ったぞ！ナイス判断だ！）
- **リザルト・ボトムシート表示**:
  - 獲得フレーズと **Real-life Example** を一覧表示。基本報酬（`30 EXP / 20 G`）と英語ボーナス加算を分けて表示。
  - **任意1回の「磨き直しボーナス（★＋1）」**: 本話のベスト表現（例：*"It's an emergency. We have medicine."*）を1回だけ発話し直して熟練度アップ。
  - **熟練度★の加算ルール**: 戦闘での会心達成は「英語ボーナス（`+2 EXP / +2 G`）」に対応し、熟練度★の直接加算は「磨き直しボーナス（任意1回で `★＋1`、上限 `★3`）」に一本化することで重複・混乱を防ぐ。

---

## 3. Real-life Example 対応表 `[MVP]`

第1話で登場する全フレーズ（基本選択肢・別解含む）の現実世界への転用一覧です。

| ゲーム内フレーズ | Real-life Example（現実の英文） | 現実の場面 | 現実での和訳 |
| :--- | :--- | :--- | :--- |
| *"Can I cross the bridge?"* | *"Can I use this ticket?"* | 駅・施設 | この切符は使えますか？ |
| *"May we pass through here?"* | *"May I sit here?"* | 電車・カフェ | ここに座ってもよろしいですか？ |
| *"It's an emergency. We have medicine."* | *"It's an emergency. I need a doctor."* | 病院・受付 | 緊急です。医者が必要です。 |
| *"People are sick. We need to deliver this medicine."* | *"I'm not feeling well. I need some rest."* | 職場・旅行先 | 体調が悪いです。少し休む必要があります。 |
| *"Attack it now!"* | *"Do it now, please!"* | 仕事・急ぎの対応 | 今すぐお願いします！ |
| *"Watch out!"* | *"Watch out! There is a bike coming!"* | 街角・通行中 | 危ない！自転車が来るよ！ |
| *"Stay back!"* | *"Stay back! The floor is wet."* | 店舗・安全注意 | 下がって！床が濡れています。 |
| *"Protect the cart!"* | *"Please watch my bag for a minute."* | 空港・カフェ | 少しの間、私の荷物を見ていてください。 |
| *"Attack it!"* | *"Try it!"* | 買い物・食事 | 試してみて！ |
| *"Hit the wolf!"* | *"Hit the button."* | 機械の操作 | ボタンを押して。 |
| *"Attack it from the side!"* | *"Please enter from the side."* | 施設の入口 | 横からお入りください。 |
| *"Hit it now before it jumps!"* | *"Let's go now before it rains."* | 外出 | 雨が降る前に今行きましょう。 |
| *"Watch out! Stay back!"* | *"Watch out! There is a bike coming!"* | 街角・通行中 | 危ない！自転車が来るよ！ |
| *"Keep moving, get across!"* | *"Please keep moving."* | 混雑した通路 | 立ち止まらず進んでください。 |

---

## 4. MVP同梱：同素材再利用の短い訓練依頼2件 `[MVP]`

第1話のみでは最大獲得EXPが `36 EXP` に留まり「Lv2成長（累計60 EXP・最大HP 4）」と「被弾時の水回復」をMVP内で体験・検証できないため、**第1話と同じドット絵アセットを再利用した短い訓練依頼2件（追加イラスト0枚）**を `[MVP]` に同梱します。

| 依頼名 | 構成・目的 | 報酬（基本） | 検証できる要素 |
| :--- | :--- | :---: | :--- |
| **訓練依頼1：霧の道案内** | 交渉2ターン（門番・相棒・検問所背景を再利用）。道順確認 *"Which way should we go?"* 等。 | `15 EXP / 10 G` | 交渉ループ・Real-life Example追加獲得 |
| **訓練依頼2：複数ターン護衛戦** | 戦闘2〜3ターン（橋上背景・相棒・霧狼を再利用）。**霧狼HP 5、予告「突進 −1 → 強襲 −2」**。被弾が発生しやすく、`[💧 水を頼む (HP +1)]` が自然に発動。 | `20 EXP / 10 G` | **被弾時の水回復**、**累計EXP 60到達によるLv2成長（最大HP 3→4）**、HP 0時の一括ロールバック無料リトライ |

### 4.1 訓練依頼1『霧の道案内』の台本

- **導入**: 村への届け物を頼まれた。霧で道が見えないので、検問所で道を確かめよう。／相棒: *"Let's ask the guard."*

| ターン | 門番のセリフ | 日本語ミッション | 単語ヒント | お手本2択 | 成功時の返答 |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | *"You look lost. Can I help you?"* | 村へ行くには、どの道を行けばいいか尋ねてみよう。 | `Which way` / `go` / `village` | *"Which way should we go?"* / *"Could you tell us the way to the village?"* | *"To the village? Cross the bridge and take the left road."* |
| 2 | （ターン1の返答） | 村までの距離か、かかる時間を尋ねてみよう。 | `far` / `How long` / `take` | *"Is it far from here?"* / *"How long does it take to get there?"* | *"It's about twenty minutes on foot. Look for the red roof."* |

- **聞き返し**: *"Say that again?"*
- **クリア**: 相棒 *"Great, now we know the way!"*

| ゲーム内フレーズ | Real-life Example（現実の英文） | 現実の場面 | 現実での和訳 |
| :--- | :--- | :--- | :--- |
| *"Which way should we go?"* | *"Which way should I go for the station?"* | 街角・道案内 | 駅へはどちらの道を行けばいいですか？ |
| *"Could you tell us the way to the village?"* | *"Could you tell me the way to the museum?"* | 旅行先 | 博物館への道を教えていただけますか？ |
| *"Is it far from here?"* | *"Is the hotel far from here?"* | 旅行先 | ホテルはここから遠いですか？ |
| *"How long does it take to get there?"* | *"How long does it take to get to the airport?"* | 駅・バス停 | 空港までどのくらいかかりますか？ |

### 4.2 訓練依頼2『霧の橋の夜間護衛』の台本

- **導入**: 夜の霧の橋を渡る馬車の護衛を引き受けた。霧狼は前よりも手ごわい。
- **相棒**: *"The wolf is back! What's our plan?"*
- **日本語ミッション**: 相棒に「攻撃」か「回避」を英語で指示して、馬車を守り抜こう！
- **敵**: 霧狼 HP 5。予告は「突進 −1」→「強襲 −2」の順で、以降は繰り返す。
- **行動**: 第1話の攻撃（−2、会心 −3）と回避を再利用し、フレーズと Real-life Example も同じ。回避してもそのターンの被弾を防ぐだけで戦闘は続く。護衛・突破の別解は置かない（1ターンで終わるため）。
- **聞き返し**: 相棒 *"Say that again?"*
- **クリア**: 相棒 *"The cart is safe. Good job!"*

---

## 5. 必要アセット一覧（第1話＋訓練依頼2件 MVP） `[MVP]`

すべて粗めドット絵（詳細は [07-art-style-and-feature-matrix.md](./07-art-style-and-feature-matrix.md)）で統一し、訓練依頼2件も下記アセットを完全再利用します。

| 種別 | 点数 | 内訳 |
| :--- | :---: | :--- |
| **背景イラスト** | 2枚 | ① 霧の橋・検問所（門が閉まっている状態）<br>② 霧の橋の上（視界の悪い橋上） |
| **キャラクター立ち絵** | 2枚 | ① 門番（通常・納得の表情差分は任意）<br>② 相棒（護衛剣士） |
| **敵イラスト** | 1枚 | ① 霧狼（Mist Wolf） |
| **UIアイコン** | 6個 | ① 味方HPハート（満／空）<br>② 敵HP・警告アイコン（予告攻撃用）<br>③ 信頼ゲージアイコン<br>④ マイク録音ボタン<br>⑤ ヒント電球アイコン<br>⑥ 音声再生スピーカーアイコン |
