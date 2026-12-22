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

1. **Issue 先行**: 機能追加・変更・修正は必ず先に GitHub Issue（`.github/ISSUE_TEMPLATE/feature_request.yml` 準拠）を作成します。
   - 既定ブランチが `main` のため、`develop` 宛の PR 本文に `Closes #<番号>` を記載してもマージ時に Issue は自動終了しません（`main` 統合時に自動終了するか、必要に応じて手動管理します）。
2. **ラベル分類と Project 連携**: Issue / PR 作成時は以下のラベルを適切に付与し、GitHub Project へ追加します。
   - **汎用ラベル**: `type:*`, `area:*`, `phase:*`
   - **アプリ固有ラベル**: `pixel-art`, `scenario`, `ai-judge`, `battle-negotiation`, `kotodama-book`, `ui-artifact`
3. **UI Artifact 作成（画面・UI 変更時）**: 新規画面や UI 構成・動線の変更を行う場合は、本実装前に Claude で画面用 Artifact を `app-specs/wireframes/` 配下に作成し、Issue に紐付けます。
4. **細かい分割コミット**: 変更はパッケージ・責務単位で小さく論理的に分割してコミットします（Conventional Commits 形式）。
5. **ブランチ戦略とマージ方法**:
   - **通常開発（`develop` 起点）**: `develop` から `feat/*` / `fix/*` / `chore/*` ブランチを作成し、`develop` 宛の PR を **Squash and merge** で統合します。
   - **リリース統合（`develop` → `main`）**: `apps/mobile/app.json` の `expo.version` を上げたうえで、`develop` → `main` の PR を **Create a merge commit** で統合します。Squash すると `develop` と `main` の共通祖先が断絶し、次回以降の統合や同期で重複差分・コンフリクトが発生するため **Squash は禁止** です。
   - **緊急修正（`main` 起点 `hotfix/*`）**: `main` から `hotfix/*` ブランチを作成し、`apps/mobile/app.json` の `expo.version` を上げて `main` へ統合した後、`main` → `develop` へ **Create a merge commit** で取り戻します。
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
