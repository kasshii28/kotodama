# Kotodama

大人が物語に没入しながら、日常・海外旅行・ビジネスでそのまま使える実用英会話を「発話して状況を動かす」体験として身につける、ファンタジーRPG × 実用英会話 iOS アプリのモノレポです。

## モノレポ構成

| パス | 役割 |
| :--- | :--- |
| `apps/mobile` | Expo (React Native / TypeScript) による iOS クライアントアプリ |
| `apps/api` | Hono (Cloudflare Workers 想定 / TypeScript) による API サーバー |
| `packages/shared` | クライアント・API 間で共有する Zod スキーマ、型定義、ピクセルアート基準定数 |
| `app-specs/` | 企画・ゲーム仕様・第1話台本・技術設計・課金/原価計画・美術規約・ワイヤーフレーム |

仕様の詳細は以下を参照してください。

- 仕様書インデックス: [app-specs/README.md](./app-specs/README.md)
- 美術・UX・機能区分正本マトリクス: [app-specs/07-art-style-and-feature-matrix.md](./app-specs/07-art-style-and-feature-matrix.md)

## 現在の実装ステータス

- **実装済み（初期雛形）**:
  - モノレポ基盤構成（`apps/mobile`, `apps/api`, `packages/shared`）
  - 共通 Zod スキーマおよびピクセルアート基準定数（`packages/shared`）
  - Hono による固定判定スタブ API（`apps/api`）
  - Expo アプリからの共有パッケージ連携（`apps/mobile`）
  - 単体テスト 31 件（`packages/shared`, `apps/api`）
- **今後の実装予定（Issue 駆動で順次実装）**:
  - 実音声録音および音声データ即破棄フロー
  - 実 LLM API 通信および厳格 JSON 判定・コスト安全装置
  - 認証および Supabase 永続化
- **公開・課金方針**:
  - 初回 MVP は **完全無料版** として最速公開します。
  - Apple IAP / RevenueCat による有料サブスクリプション課金実装は **`[Phase 2]`** で追加します。

## 動作前提・セットアップ

### 動作前提

- OS: Windows
- Node.js: 24 以上
- npm: 11 以上

### 依存関係のインストール

```bash
npm ci
```

### 開発サーバー起動

API サーバーとモバイルアプリは、それぞれ別のターミナルで起動してください。

```bash
# ターミナル 1: API サーバー起動
npm run dev:api

# ターミナル 2: モバイルアプリ起動
npm run dev:mobile
```

## 検証コマンド一式

CI（Node.js 24 環境）および PR 提出前・変更確認時に以下を実行します。

```bash
# 依存関係インストール
npm ci

# 全ワークスペースの型チェック
npm run typecheck

# 単体テスト（packages/shared, apps/api）
npm test

# Expo 依存パッケージ整合性チェック
npm exec -w apps/mobile -- expo install --check

# Expo 公開設定の解決チェック
npm exec -w apps/mobile -- expo config --type public

# Expo iOS エクスポート検証
npm exec -w apps/mobile -- expo export --platform ios --output-dir dist

# Cloudflare Workers ドライランビルド検証
npm exec -w apps/api -- wrangler deploy --dry-run --outdir dist
```

## 開発ワークフロー・ブランチ運用・リリース

本リポジトリでは、品質維持と仕様逸脱防止のため以下のフローを徹底します。

1. **Issue 先行と変更規模に応じた Sub-issues 分割運用**: 機能追加・変更・修正は必ず先に GitHub Issue（`.github/ISSUE_TEMPLATE/feature_request.yml` 準拠）を作成します。すべての作業で一律に子 Issue を作るのではなく、**変更規模と責務の大きさに応じて判断**します。
   - **変更規模が大きい場合**（複数機能の組み合わせ、パッケージ横断、画面 Artifact 更新＋画面実装＋ロジックなど、1 PR にすると変更が大きくなりすぎる場合）: 大きな機能単位（現在起票済みの `#3`〜`#9` など）は **親 Issue（`epic` ラベル、`[Epic]` 接頭辞）** として管理し、親 Issue に対して直接巨大な PR を作成することは禁止します。GitHub 公式の **Sub-issues 機能**（REST API: `gh api --method POST repos/kasshii28/kotodama/issues/<親番号>/sub_issues -F sub_issue_id=<子Issueの数値ID>`）を用いて、単一責務・レビューしやすい小さな変更規模の **子 Issue** に分割し、**`1 子 Issue = 1 小 PR`** の原則で `develop` 宛に小さな PR を出します。
   - **変更規模が小さい・単一責務でそのまま 1 つの小さな PR に収まる場合**（単一の小機能追加、バグ修正、設定・ドキュメント更新など）: 子 Issue は作らず、その Issue 単体に対してそのまま PR を出して完結させます。
   - 親 Issue からの子 Issue 作成は **Just-in-Time 方式**を基本とします（まず Step 1 の親 `#3` を子 `#10`〜`#13` に分解済みとし、後続の親 `#4`〜`#9` は各 Step に着手する直前に、その時点の最新コード構造に合わせて子 Issue へ分解します）。
   - 既定ブランチが `main` のため、`develop` 宛の PR 本文に `Closes #<番号>` を記載してもマージ時に Issue は自動終了しません（`main` 統合時に自動終了するか、必要に応じて手動管理します）。
2. **ラベル分類と Project 連携**: Issue / PR 作成時は以下のラベルを適切に付与し、GitHub Project へ追加します。
   - **汎用ラベル**: `epic`（親 Issue 用）, `type:*`, `area:*`, `phase:*`
   - **アプリ固有ラベル**: `pixel-art`, `scenario`, `ai-judge`, `battle-negotiation`, `kotodama-book`, `ui-artifact`
3. **GitHub Issue Artifacts（`Add artifact`）の登録必須**: Issue を作成・着手する際は、Issue 本文への記載だけでなく、**必ず GitHub ネイティブの Issue Artifacts（`Add artifact` セクション）に登録**します。
   - **全 Issue 共通（必須）**: タイトル **`仕様`**（`type: "generic"`、Markdown 形式）として、目的・実装方針・対象ファイル・仕様詳細・受入基準をまとめた仕様書を登録します。方針変更時は新規追加ではなく `PATCH` で上書き更新し、バージョン履歴を残します。
   - **画面作成・UI 変更がある Issue（追加必須）**: タイトル **`画面仕様`**（`type: "embedded_html"`、外部 CDN 非依存の自己完結型 HTML）として、本実装前に **Claude（`build` / `complex` 担当）** でワイヤーフレーム／画面プロトタイプを作成・更新し（`app-specs/wireframes/` と同期）、該当 Issue の Artifacts に登録（既存時は `PATCH` でバージョン更新）してから本実装・PR 作成へ進みます（GitHub の `embedded_html` サンドボックスでプレビューできるよう、生の JSX ではなく単体で動作する自己完結型 HTML を登録します）。
4. **細かい分割コミット**: 変更はパッケージ・責務単位で小さく論理的に分割してコミットします（Conventional Commits 形式）。
5. **ブランチ戦略とマージ方法**:
   - **通常開発（`develop` 起点）**: `develop` から `feat/*` / `fix/*` / `chore/*` ブランチを作成し、`develop` 宛の PR を提出します。作業ブランチ内で細かく分けたコミット履歴および Claude の `Co-Authored-By`（Contributors 反映）をそのまま保持できるよう、`develop` 宛の日常 PR でも **通常の Merge Commit（GitHub の標準 `Merge pull request` ボタン / Create a merge commit）を標準・推奨** とします（1 コミットのみの軽微 PR 等での Squash Merge も許容します）。
   - **リリース統合（`develop` → `main`）**: `apps/mobile/app.json` の `expo.version` を上げたうえで、`develop` → `main` の PR を **通常の Merge Commit（Create a merge commit）必須** で統合します。Squash すると `develop` と `main` の共通祖先が断絶し、次回以降の統合や同期で重複差分・コンフリクトが発生するため **Squash Merge は禁止** です。
   - **緊急修正（`main` 起点 `hotfix/*`）**: `main` から `hotfix/*` ブランチを作成し、`apps/mobile/app.json` の `expo.version` を上げて `main` へ統合した後、共通祖先を維持して次回コンフリクトを防ぐため、`main` → `develop` へ **通常の Merge Commit（Create a merge commit）必須（Squash Merge 禁止）** で取り戻します。
6. **CI と GitHub Releases 自動発行**:
   - `develop` および `main` の両ブランチに対する PR / push で CI（Node.js 24 上での上記検証コマンド群）を実行します。
   - `main` への push に対する CI 検証が成功した **同一 SHA** に限り、GitHub Releases を自動発行します。
   - 自動発行時のバージョン判定ルールは以下のとおりです。
     - `0.0.0` はスキップ（リリースを発行しない）。
     - 正式版 `X.Y.Z` 形式のみを対象とする。
     - 降版（既存最新リリースより低いバージョン）は拒否する。
     - 同一バージョンが既にリリース済みの場合は冪等に処理する。
     - 該当バージョンのタグのみ存在しリリースが未作成の場合は、同一 SHA であればリリースを復旧（作成）する。
7. **バージョン番号と将来の EAS Build 方針**:
   - リリース版は `apps/mobile/app.json` の `expo.version` で管理します。
   - 将来 EAS Build を導入する際は `cli.appVersionSource: "remote"` と `autoIncrement: true` を用いる前提のため、現時点では `apps/mobile/app.json` に `buildNumber` を記載しません。

開発ルールの詳細は [AGENTS.md](./AGENTS.md) を参照してください。
