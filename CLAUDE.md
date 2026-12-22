# Kotodama (CLAUDE.md)

本リポジトリで作業する際は、必ず [AGENTS.md](./AGENTS.md) および `C:/Users/fkass/.agents/rules/common.md` を読み込み、記載された役割分担・文体・開発ルールをすべて遵守してください。委任された担当は再委任しません。

## 主要コマンド

```bash
# 依存関係インストール
npm ci

# 開発サーバー起動（別ターミナルで実行）
npm run dev:api
npm run dev:mobile

# 必須検証
npm run typecheck
npm test

# 変更範囲に応じた追加検証
npm exec -w apps/mobile -- expo install --check
npm exec -w apps/mobile -- expo config --type public
npm exec -w apps/mobile -- expo export --platform ios --output-dir dist
npm exec -w apps/api -- wrangler deploy --dry-run --outdir dist
```

## 必須ルール要点

1. **仕様・スコープ厳守**: 着手前に `app-specs/README.md` と `app-specs/07-art-style-and-feature-matrix.md` を確認し、`[MVP]` / `[Phase 2]` / `[検討候補]` を守る。
2. **Issue 先行 → ブランチ → PR**: `main` / `develop` への直コミット禁止。先に `.github/ISSUE_TEMPLATE/feature_request.yml` 準拠で Issue を作成し、ラベル付与・GitHub Project 追加を行う。
   - **通常開発**: `develop` 起点で `feat/*` / `fix/*` / `chore/*` を作成し、`develop` 宛 PR を **Squash and merge** で統合する。
   - **リリース（`develop` → `main`）**: `apps/mobile/app.json` の `expo.version` を上げ、`develop` → `main` PR は **Create a merge commit** 必須（共通祖先の断絶による重複差分・コンフリクトを防ぐため **Squash 禁止**）。
   - **緊急修正（`hotfix/*`）**: `main` 起点で `hotfix/*` を作成し、`expo.version` を上げて `main` へ統合後、`main` → `develop` へ **Create a merge commit** で同期する。
   - **CI / リリース自動発行**: `develop` / `main` 両ブランチの PR・push で CI を実行し、`main` push の検証成功と**同一 SHA** のみ GitHub Releases を自動発行する。
3. **UI 変更時の Claude Artifact 必須**: 新規画面や UI 構成・動線変更時は、本実装前に `app-specs/wireframes/` 配下へ画面用 Artifact（HTML / JSX 等）を作成し、ファイルパスと概要を該当 Issue に紐付けてから実装・PR 作成へ進む。
4. **細かい分割コミット**: `shared` / `api` / `mobile` / `docs` などのパッケージ・責務単位で論理的に分割し、Conventional Commits 形式でコミットする。
5. **Co-Authored-By トレーラー必須**: Claude（`light` / `build` / `complex` 担当）が実装・修正をコミットする際は、GitHub の Contributors に Claude が記録されるよう、コミットメッセージ末尾に `Co-Authored-By` トレーラー（例: `Co-Authored-By: Claude <noreply@anthropic.com>`）を必ず付与する。
6. **PR 前の検証**: `npm run typecheck` と `npm test`（および変更箇所に応じた Expo / Wrangler 検証）の通過を確認してから PR を提出する。
