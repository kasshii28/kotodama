# 04. 技術アーキテクチャ設計

## 1. 開発・ビルド環境とシステム全体構成 `[MVP]`

Windows PC単体での個人開発からApp Storeリリースまでを最短で回すため、**Expo (React Native / TypeScript)** と **EAS (Expo Application Services)** を採用します。

- **開発環境**: Windows PC + VS Code + Node.js / TypeScript
- **クライアント**: Expo (React Native / TypeScript) + **`expo-audio`**（録音・最大10秒制限・同梱音声再生） + `expo-speech`（端末標準TTS補助）
- **ビルド・配信**: EAS Build（クラウドiOSビルド） + EAS Submit（App Store Connect提出） + 実機iPhone（TestFlight / Development Build）でのマイク・音声・ドット絵表示検証
- **バックエンドAPI**: `TypeScript + Hono`（Cloudflare Workers Free枠 または Supabase Edge Functions）。フロントエンドと型定義・Zodスキーマを完全共有。
- **データベース・認証**: `Supabase`（PostgreSQL + Supabase Auth［ゲスト／Sign in with Apple］ + Row Level Security）
- **課金管理**: Apple IAP + RevenueCat `[Phase 2 / 課金有効化時]`

```mermaid
flowchart LR
    iOS["iOS App<br>(Expo / RN / TS)<br>端末標準TTS・最大10秒録音"] -->|HTTPS + JWT| API["Backend API<br>(TypeScript + Hono)<br>CF Workers / Edge Functions"]
    API -->|事前枠予約・状態更新<br>単一トランザクション| DB["Supabase<br>(PostgreSQL + Auth + RLS)"]
    API -->|音声文字起こし STT| STT["OpenAI STT<br>gpt-4o-mini-transcribe"]
    API -->|意図・条件判定 LLM| LLM["LLM Provider Adapter<br>OpenAI / Gemini 差し替え可能"]
    iOS <-->|IAP検証| RC["RevenueCat / Apple IAP"]
```

---

## 2. AI・音声パイプライン・iOS音声制御・LLM抽象化 `[MVP]`

### 処理パイプライン（1発話あたり）
1. **クライアント録音**: ユーザーがマイクボタンを押下。**最大10秒**で自動停止し、軽量フォーマット（m4a / wav等）でHono APIへ送信。
2. **認証・枠予約（サーバー）**: Hono APIがJWTを検証し、PostgreSQLの単一トランザクションでユーザー残枠およびアプリ全体の予算枠を事前予約（詳細は `05-monetization-cost-and-roadmap.md`）。
3. **STT（音声→テキスト）**: OpenAI `gpt-4o-mini-transcribe` 等で発話をテキスト化。**完了後、音声バッファは即時破棄**（DB・ストレージへは一切保存しない）。
4. **LLM意図判定**: テキストと現在ノードの定義をLLMへ送信し、厳格なJSONスキーマで判定結果を取得。
5. **サーバー側ルール確定**: LLMの出力を受け取り、**勝敗・ダメージ・HP増減・信頼ゲージ更新・解除ステップ進行はすべてサーバー側で計算・確定**してクライアントへ返す。
6. **音声再生（クライアント）**: NPCの返答やお手本・Real-life Exampleの読み上げは、コストゼロの**端末標準TTS**を使用する。

### iOS音声・マナーモード（サイレントスイッチ）対策 `[MVP]`
- **録音と再生のモード切替**: 録音時は必ず「TTS／効果音停止 → 録音開始 → 録音終了時に再生モードへ復帰」の順序を徹底する。電話着信やバックグラウンド移行が発生した場合は、進行中の録音を破棄し**自動送信しない**。
- **マイク権限拒否時の導線**: マイク権限が拒否された場合はOS設定画面への案内を表示するとともに、その場でお手本2択進行へスムーズに誘導する。
- **サイレントスイッチ（消音モード）対策**: `expo-speech`（iOS標準TTS）は実機の消音スイッチON時に音が出ない仕様であるため、**①常時字幕表示**、**②消音解除の案内表示**、**③第1話・訓練依頼の主要NPC定型セリフを同梱音声として `expo-audio` 側でサイレント時再生許可して再生**する3点対策を実装する。

### LLMプロバイダ抽象化インターフェース `[MVP]`（Gemini実装は `[検討候補]`）
MVPでは実装工数を絞るため **OpenAI API 単独実装** とし、将来の差し替えに備えて交換用インターフェース型定義のみを用意します。

```typescript
export interface UtteranceJudgeInput {
  nodeKind: 'negotiation' | 'battle' | 'puzzle';
  nodeId: string;
  transcript: string;
  expectedIntents: string[];
  requiredConditions: string[];
  optionalConditions: string[];
  expectedSlots?: Record<string, string[]>; // Phase 2 puzzle用
}

export interface LlmJudgeProvider {
  readonly providerName: 'openai' | 'gemini';
  judgeUtterance(input: UtteranceJudgeInput): Promise<UtteranceJudgeResult>;
}
```

---

## 3. 厳格JSON判定スキーマ仕様・サーバー確定＆冪等性 `[MVP]`

LLMからの出力は Structured Outputs（JSON Schema強制）＋ Zodバリデーションで厳格に検証します。LLMに「HPをいくつ減らすか」「勝ったかどうか」を直接決めさせず、**言語理解（意図・条件・スロット抽出・改善提案）のみに責務を限定**します。

### 判定レスポンススキーマ（TypeScript / Zod イメージ）

```typescript
import { z } from 'zod';

export const UtteranceJudgeResultSchema = z.object({
  // 判定された意図（一致しない場合は "unknown"）
  intent: z.string(),

  // 達成した必須条件のID一覧
  fulfilled_conditions: z.array(z.string()),

  // 達成した任意条件のID一覧（戦闘の会心判定などに使用）
  optional_conditions: z.array(z.string()),

  // Phase 2（puzzle）拡張用：対象・色・方向・順序などの抽出スロット
  extracted_slots: z.record(z.string(), z.string()).optional(),

  // 自然さ評価（1: 意図のみ通じた, 2: 自然, 3: ネイティブ並みに自然）
  naturalness_tier: z.union([z.literal(1), z.literal(2), z.literal(3)]),

  // 事前定義されたNPC返答台本のID（ハルシネーション防止）
  reply_id: z.string(),

  // より自然な言い換え英文（磨き直しボーナス・フィードバック用）
  better_phrase_en: z.string(),

  // 1行の日本語ワンポイント解説
  tip_ja: z.string(),
});

export type UtteranceJudgeResult = z.infer<typeof UtteranceJudgeResultSchema>;
```

### サーバー確定・ホワイトリスト検証・冪等性原則 `[MVP]`
- **ホワイトリスト検証＆否定文テスト**: サーバー側でノードごとに許可された `intent`・`fulfilled_conditions`・`optional_conditions`・`reply_id` のホワイトリスト検証を行い、範囲外の値は安全にフォールバックする。また、否定文（例：*"Don't cross the bridge!"*）を誤って肯定（通行許可依頼）と判定しないための単体テストケースを必須化する。
- **状態永続化と冪等性（重複推論防止）**: クエスト進行・戦闘状態と楽観ロック用 `version` をサーバー側で永続化する。同一 `user / run / turn / attempt` の通信再送時は再推論せず保存済み結果を返し、タイムアウト時のクライアント自動再推論は禁止する。同時競合リクエストは先着1件のみ有効とする。
- **交渉（`negotiation`）**: `intent` が期待値と一致し、必須条件を満たしていればサーバーが信頼ゲージを `+1`。
- **戦闘（`battle`）**:
  - `intent === "unknown"` → 行動未確定（被弾なし・ターン経過なし）。
  - `intent === "command_attack"` → `optional_conditions.length > 0` なら会心（敵HP `-3`）、それ以外は通常ヒット（敵HP `-2`）。
  - `intent === "command_evade"` → 当ターンの敵予告攻撃を無効化（被弾0）。
  - `intent === "command_protect_or_escape"` → 別解勝利フラグを確定。
  - 残敵がいる場合のみ、サーバーが予告攻撃ダメージを味方HPから減算。
- **自然さ評価と報酬確定**: `naturalness_tier` は勝敗判定には一切使用せず、本編各ターンの最初の確定行動が本人発話で `naturalness_tier >= 2` または会心の場合の報酬ボーナス（`+2 EXP / +2 G`、1ターン1回）と助言のみに使用する。初回クリア報酬（基本 `30 EXP / 20 G` ＋英語ボーナス）は `ユーザーID × エピソードID` の一意キーで重複付与を防ぎ、残高・EXPを単一トランザクションで同時確定する。
- **謎解き（`puzzle`・Phase 2拡張）**: `extracted_slots`（例：`{ target: "wheel", direction: "left" }`）をサーバー側の正解定義と照合。一致すれば解除ステップ `+1`、不一致ならステップ維持（HP減少なし）。

---

## 4. データベース主要テーブル設計とRLSセキュリティ原則（Supabase / PostgreSQL） `[MVP]`

**重大セキュリティ原則**: クライアント側から `users` 等のテーブルへ直接 `UPDATE / INSERT` できると、`plan_tier`・`gold`・`exp` の改ざんが可能になります。そのため、**Supabaseのクライアント向けRLSは本人データの `SELECT`（参照）のみを許可**し、すべての状態更新・報酬確定・買い物・回復・枠消費は**認証済みHonoサーバー経由（Service Role）のみ**に限定します。

| テーブル名 | 主なカラム | 備考・RLS方針 |
| :--- | :--- | :--- |
| `users` | `id`, `age_confirmed_at`, `ai_consent_at`, `plan_tier`, `exp`, `level`, `gold`, `job_id`, `water_count`, `created_at` | クライアントは本人 `SELECT` のみ。更新はHonoサーバー限定。退会時はCASCADE削除。初期値 `level=1`, `water_count=1`（上限2）。 |
| `quest_runs` | `id`, `user_id`, `episode_id`, `node_id`, `state_json`, `version`, `updated_at` | クエスト進行・戦闘状態・ターン開始スナップショット（無料リトライ復元用）を永続化。 |
| `turn_attempts` | `user_id`, `run_id`, `turn_no`, `attempt_id`, `result_json`, `created_at` | `(user_id, run_id, turn_no, attempt_id)` 一意制約で通信再送時の再推論を防止。 |
| `episode_rewards` | `user_id`, `episode_id`, `base_exp`, `bonus_exp`, `base_gold`, `bonus_gold`, `claimed_at` | `(user_id, episode_id)` 一意制約により初回クリア報酬の重複付与を防止。 |
| `user_progress` | `user_id`, `episode_id`, `node_id`, `status`, `best_rank` | 進行状況・クリア履歴（クライアント `SELECT` のみ）。 |
| `kotodama_items` | `user_id`, `phrase_id`, `mastery_level`, `equipped_slot`, `next_review_at` | 言霊帳の熟練度・装備枠・復習予定日（1/3/7日後）。 |
| `ai_usage_ledger` | `id`, `user_id`, `attempt_id`, `date_jst`, `month_jst`, `estimated_cost_usd`, `status` | 日次・月次の個人枠および全体予算ロック用の台帳。`(user_id, attempt_id)` 一意制約で二重予約を防ぐ。予約・精算は Service Role 専用の RPC `reserve_ai_judge` / `settle_ai_judge` で行う。 |
| `global_budget_locks` | `period_key` (`day:YYYY-MM-DD` / `month:YYYY-MM`), `spent_usd`, `limit_usd` | 単一トランザクションで事前枠予約を行うためのロックテーブル。 |
