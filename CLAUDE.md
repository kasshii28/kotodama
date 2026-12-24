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
2. **Issue 先行 → Sub-issues 分割 → ブランチ → PR**: `main` / `develop` への直コミット禁止。先に `.github/ISSUE_TEMPLATE/feature_request.yml` 準拠で Issue を作成し、ラベル付与（親 Issue は `epic`）・GitHub Project 追加を行う。
   - **変更規模・責務に応じた Issue 運用（Sub-issues 分割 vs 単体 Issue）**: どんな作業でも一律に子 Issue を作るのではなく、変更規模・責務の大きさで判断する。
     - **変更規模が大きい場合**（複数機能の組み合わせ、パッケージ横断、画面 Artifact 更新＋画面実装＋ロジックなど 1 PR で大きくなりすぎる場合）: 親 Issue（`epic` ラベル、`[Epic]` 接頭辞、例: `#3`〜`#9`）への直接の巨大 PR は禁止。GitHub 公式の Sub-issues 機能（REST API: `gh api --method POST repos/kasshii28/kotodama/issues/<親番号>/sub_issues -F sub_issue_id=<子Issueの数値ID>`）で単一責務・小規模な子 Issue に分割し、`1 子 Issue = 1 小 PR` で `develop` 宛に出す。子 Issue 作成は Just-in-Time 方式を基本とする（Step 1 の親 `#3` は子 `#10`〜`#13` に分解済み。後続の親 `#4`〜`#9` は各 Step 着手直前に最新コード構造に合わせて分解）。
     - **変更規模が小さい・単一責務で 1 つの小さな PR に収まる場合**（単一の小機能追加、バグ修正、設定・ドキュメント更新など）: 子 Issue は作らず、その Issue 単体に対してそのまま PR を出して完結させる。
   - **通常開発**: `develop` 起点で `feat/*` / `fix/*` / `chore/*` を作成する。作業ブランチ内の分割コミット履歴と Claude の `Co-Authored-By`（Contributors 反映）を保持するため、`develop` 宛の日常 PR でも **通常の Merge Commit（GitHub 標準 `Merge pull request` ボタン）を標準・推奨**とする（1 コミットのみの軽微 PR 等での Squash Merge も許容）。
   - **リリース（`develop` → `main`）**: `apps/mobile/app.json` の `expo.version` を上げ、`develop` → `main` PR は **通常の Merge Commit（Create a merge commit）必須**（共通祖先の断絶による重複差分・コンフリクトを防ぐため **Squash Merge 禁止**）。
   - **緊急修正（`hotfix/*`）**: `main` 起点で `hotfix/*` を作成し、`expo.version` を上げて `main` へ統合後、`main` → `develop` へ **通常の Merge Commit（Create a merge commit）必須（Squash Merge 禁止）** で同期する。
   - **CI / リリース自動発行**: `develop` / `main` 両ブランチの PR・push で CI を実行し、`main` push の検証成功と**同一 SHA** のみ GitHub Releases を自動発行する。
3. **GitHub Issue Artifacts（`Add artifact`）登録必須 ＆ UI 変更時の画面 Artifact**: Issue を作成・着手する際は、Issue 本文への記載だけでなく、**必ず GitHub ネイティブの Issue Artifacts（`Add artifact` セクション）に登録**する。
   - **① 全 Issue 共通（必須）**: タイトル（`name`）は **`仕様`**（`type: "generic"`、Markdown 形式）。その Issue の目的・実装方針・対象ファイル・仕様詳細・受入基準をまとめた仕様書を登録し、方針変更時は新規追加ではなく `PATCH` で上書き更新して GitHub の Artifact バージョン履歴を残す。
   - **② 画面作成・UI 変更がある Issue（追加必須）**: タイトル（`name`）は **`画面仕様`**（`type: "embedded_html"`、外部 CDN 非依存の自己完結型 HTML）。本実装前に **Claude（`build` / `complex` 担当）** でワイヤーフレーム／画面プロトタイプを作成・更新し（リポジトリ側の `app-specs/wireframes/` と同期）、該当 Issue の Artifacts に `画面仕様` として登録（既存がある場合は `PATCH` でバージョン更新）してから本実装・PR 作成へ進む。
     - **JS ゼロ形式必須**: GitHub `embedded_html` サンドボックスでの空白表示を避けるため、生の JSX や `<script>` を一切使わない **純粋な HTML + CSS（ラジオボタン `:checked` による画面切替など）** で作成・更新する（フル JS 版はローカル参照用として `app-specs/wireframes/index.html` に保持可）。
     - **変更箇所の赤枠強調**: 追加・更新時は変更対象の動線マップノード・画面内ブロック・ボタンを **赤枠 `#cf222e` 2px 以上 ＋ 薄赤背景 `#fff0f0` ＋ `変更` バッジ等** で強調し、未変更画面は通常枠のままにする。
   - **公式 REST API コマンド例**（`gh` CLI のバージョンに依存せず動作、JSON は標準入力 `--input -` で渡す）:
     - 作成: `gh api -X POST -H "Accept: application/vnd.github+json" -H "X-GitHub-Api-Version: 2026-03-10" repos/kasshii28/kotodama/issues/<番号>/artifacts --input -`（JSON キー: `name`, `type` [`"generic"` または `"embedded_html"`], `body`）
     - 一覧確認: `gh api -H "Accept: application/vnd.github+json" -H "X-GitHub-Api-Version: 2026-03-10" repos/kasshii28/kotodama/issues/<番号>/artifacts`
     - バージョン更新: `gh api -X PATCH -H "Accept: application/vnd.github+json" -H "X-GitHub-Api-Version: 2026-03-10" repos/kasshii28/kotodama/issues/<番号>/artifacts/<artifact_number> --input -`（JSON キー: `name`, `body`）
4. **細かい分割コミット**: `shared` / `api` / `mobile` / `docs` などのパッケージ・責務単位で論理的に分割し、Conventional Commits 形式でコミットする。
5. **Co-Authored-By トレーラー必須**: Claude（`light` / `build` / `complex` 担当）が実装・修正をコミットする際は、GitHub の Contributors に Claude が記録されるよう、コミットメッセージ末尾に `Co-Authored-By` トレーラー（例: `Co-Authored-By: Claude <noreply@anthropic.com>`）を必ず付与する。
6. **PR 前の検証 ＆ UI 変更チェックリスト**: `npm run typecheck` と `npm test`（および変更箇所に応じた Expo / Wrangler 検証）の通過を確認してから PR を提出する。UI・画面変更を含む PR 本文には、Windows 環境で iOS ネイティブ画面（`formSheet`・タッチ感・録音/TTS・消音スイッチ・ドット絵 2x/3x 等）を AI が直接確認できないため、必ず **「AI 確認済み」**（`lint` / `typecheck` / `test` / `expo export --platform ios` / ルーティングテスト 等）と **「実機 iPhone 未確認」**（人間確認用チェックリスト）を分けて記載する。
7. **レビュー指摘修正 ＆ 自動次 Issue 進行**: PR 上の自動レビュー指摘（`[MUST]` / `[IMO]` / `[NITS]` / `[ASK]`）の調査・修正・コミット・push・スレッド返信は Claude（`light` / `build` 担当）に任せる。1 つ手前の Issue が完了したら、続けて次の Issue の実装・PR 作成まで自動で進める。
