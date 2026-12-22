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

PR 提出前や変更確認時に以下を実行します。

```bash
# 全ワークスペースの型チェック
npm run typecheck

# 単体テスト（packages/shared, apps/api）
npm test

# Expo 依存パッケージ整合性チェック
npm exec -w apps/mobile -- expo install --check

# Expo iOS エクスポート検証
npm exec -w apps/mobile -- expo export --platform ios --output-dir dist

# Cloudflare Workers ドライランビルド検証
npm exec -w apps/api -- wrangler deploy --dry-run --outdir dist
```

## 開発ワークフロー概要

本リポジトリでは、品質維持と仕様逸脱防止のため以下のフローを徹底します。

1. **Issue 先行**: 機能追加・変更・修正は必ず先に GitHub Issue（`.github/ISSUE_TEMPLATE/feature_request.yml` 準拠）を作成します。
2. **UI Artifact 作成（画面・UI 変更時）**: 新規画面や UI 構成・動線の変更を行う場合は、本実装前に Claude で画面用 Artifact を `app-specs/wireframes/` 配下に作成し、Issue に紐付けます。
3. **細かい分割コミット**: 変更はパッケージ・責務単位で小さく論理的に分割してコミットします（Conventional Commits 形式）。
4. **検証と PR 提出**: 必須検証コマンドを通過させたうえで、ブランチから Pull Request を作成します。

開発ルールの詳細は [AGENTS.md](./AGENTS.md) を参照してください。
