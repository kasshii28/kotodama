各依頼の開始時に C:/Users/fkass/.agents/rules/common.md を読み、役割分担と文体の指定に従ってください。委任された担当は再委任しません。

# Kotodama 開発ルール（AGENTS.md）

本ドキュメントは `kotodama` リポジトリで作業するすべての AI エージェントが厳守すべき固有の開発ルールを定義します。

## 必須開発ルール

### 1. 仕様とスコープ確認

- 作業着手前に必ず以下の仕様書を確認してください。
  - [app-specs/README.md](./app-specs/README.md)
  - [app-specs/07-art-style-and-feature-matrix.md](./app-specs/07-art-style-and-feature-matrix.md)
- 各機能の **`[MVP]` / `[Phase 2]` / `[検討候補]`** の区分を厳守し、スコープ外の機能を先走って実装しないでください。
- 初回 MVP は完全無料版として公開し、Apple IAP / RevenueCat 課金は `[Phase 2]` で追加します。

### 2. 細かい単位での分割コミット（Scoped Atomic Commits）

- 複数の変更を 1 つのコミットに詰め込まないでください。
- パッケージや責務の単位（`shared` / `api` / `mobile` / `docs` / ルート設定など）で論理的に細かく分割してコミットしてください。
- コミットメッセージは **Conventional Commits** 形式（例: `feat(api): ...`, `fix(mobile): ...`, `docs: ...`, `chore: ...`）に従ってください。
- Claude（`light` / `build` / `complex` 担当）が実装・修正をコミットする際は、GitHub の Contributors に Claude が記録されるよう、コミットメッセージ末尾に `Co-Authored-By` トレーラー（例: `Co-Authored-By: Claude <noreply@anthropic.com>`）を必ず付与してください。

### 3. Issue 先行 → Sub-issues 分割 → ブランチ → PR フロー

- 初回構築以降の機能追加・変更・修正において、`main` および `develop` ブランチへの直接コミットは禁止します。
- 必ず先に GitHub Issue（`.github/ISSUE_TEMPLATE/feature_request.yml` 準拠）を作成し、概要・対象区分・対象パッケージ・受入条件を詳細に記載してください。
- **変更規模・責務に応じた Issue 運用（親 Issue → 子 Issue 分割と単体 Issue の使い分け）**:
  - すべての作業で一律に子 Issue（Sub-issues）を作成するのではなく、**変更規模と責務の大きさに応じて判断**してください。
  - **変更規模が大きい場合**（複数機能の組み合わせ、パッケージ横断、画面 Artifact 更新＋画面実装＋ロジックなど、1 PR にすると変更が大きくなりすぎる場合）: 大きな機能単位（現在起票済みの `#3`〜`#9` など）は **親 Issue（`epic` ラベル、`[Epic]` 接頭辞）** として管理し、親 Issue に対して直接巨大な PR を作成することは禁止します。GitHub 公式の **Sub-issues 機能**（REST API: `gh api --method POST repos/kasshii28/kotodama/issues/<親番号>/sub_issues -F sub_issue_id=<子Issueの数値ID>`）を用いて、単一責務・レビューしやすい小さな変更規模の **子 Issue** に分割し、**`1 子 Issue = 1 小 PR`** の原則で `develop` 宛に小さな PR を出してください。
  - **変更規模が小さい・単一責務でそのまま 1 つの小さな PR に収まる場合**（単一の小機能追加、バグ修正、設定・ドキュメント更新など）: 子 Issue は作成せず、その Issue 単体に対してそのまま PR を出して完結させてください。
  - 親 Issue からの子 Issue 作成は **Just-in-Time 方式**を基本とします。まず Step 1 の親 `#3` を子 `#10`〜`#13` に分解済みとし、後続の親 `#4`〜`#9` は各 Step に着手する直前に、その時点の最新コード構造に合わせて子 Issue へ分解してください。
- **通常開発（`develop` 起点）**: `develop` から `feat/*` / `fix/*` / `chore/*` ブランチを作成して実装し、`develop` 宛の Pull Request を提出します。作業ブランチ内で細かく分けたコミット履歴および Claude の `Co-Authored-By`（Contributors 反映）をそのまま保持できるよう、`develop` 宛の日常 PR でも **通常の Merge Commit（GitHub の標準 `Merge pull request` ボタン / Create a merge commit）を標準・推奨** とします（1 コミットのみの軽微 PR 等での Squash Merge も許容します）。
- **リリース統合（`develop` → `main`）**: リリース時は `apps/mobile/app.json` の `expo.version` を上げたうえで、`develop` → `main` の Pull Request を **通常の Merge Commit（Create a merge commit）必須** で統合してください。Squash すると `develop` と `main` の共通祖先が断絶し、次回以降の統合や同期で同一変更の重複差分・コンフリクトが発生するため、**Squash Merge は禁止**します。
- **緊急修正（`main` 起点 `hotfix/*`）**: 緊急修正は `main` から `hotfix/*` ブランチを作成し、`apps/mobile/app.json` の `expo.version` を上げて `main` へ統合してください。`main` 統合後は、共通祖先を維持して次回コンフリクトを防ぐため、必ず `main` → `develop` へ **通常の Merge Commit（Create a merge commit）必須（Squash Merge 禁止）** で取り戻してください。
- **CI と自動リリース**: `develop` / `main` 両ブランチの PR および push で CI が実行されます。GitHub Releases は、`main` への push に対する CI 検証が成功した**同一 SHA** に対してのみ自動発行されます。

### 4. GitHub Issue Artifacts（`Add artifact`）登録 ＆ 画面作成・UI 変更時の必須手順

- Issue を作成・着手する際は、Issue 本文への記載だけでなく、**必ず GitHub ネイティブの Issue Artifacts（`Add artifact` セクション）に登録**してください。
  1. **全 Issue 共通（必須）**:
     - **タイトル（`name`）**: **`仕様`**（`type: "generic"`、Markdown 形式）
     - **内容**: その Issue の目的・実装方針・対象ファイル・仕様詳細・受入基準をまとめた仕様書を登録します。方針変更時は新規追加ではなく `PATCH` で上書き更新し、GitHub の Artifact バージョン履歴を残してください。
  2. **画面作成・UI 変更がある Issue（追加必須）**:
     - **タイトル（`name`）**: **`画面仕様`**（`type: "embedded_html"`、外部 CDN 非依存の自己完結型 HTML）
     - **内容**: 新しい画面の作成、または UI 構成・画面動線の変更を行う場合は、本実装に入る前に **Claude（`build` / `complex` 担当）** でワイヤーフレーム／画面プロトタイプを作成・更新し（リポジトリ側の `app-specs/wireframes/` と同期）、該当 Issue の Artifacts に `画面仕様` として登録（既存がある場合は `PATCH` でバージョン更新）してから本実装および PR 作成へ進んでください。
     - **JS ゼロ形式（純粋な HTML + CSS）必須**: GitHub の `embedded_html` サンドボックス上で `<script>` 依存の HTML が空白になる問題を避けるため、Issue に登録する `画面仕様` Artifact は生の JSX や `<script>` を一切使わない **純粋な HTML + CSS（ラジオボタン `:checked` による画面切替など）** で作成・更新してください（フル JS 版プロトタイプはローカル参照用として `app-specs/wireframes/index.html` に保持可）。
     - **変更箇所の赤枠強調（差分ハイライト）**: `画面仕様` Artifact を Issue に追加・更新する際は、どの画面・どの UI 要素が変わったかが一目で分かるよう、変更対象の動線マップノード・画面内ブロック・ボタンを他と違う目立つ色（**赤枠 `#cf222e` 2px 以上 ＋ 薄赤背景 `#fff0f0` ＋ `変更` バッジ等**）で強調してください（未変更の画面は通常枠のまま）。
- **REST API コマンド例（`gh` CLI のバージョンに依存せず確実に動作する公式 REST API / 標準入力 `--input -` で JSON を渡す方法）**:
  - **作成**:
    ```bash
    gh api -X POST -H "Accept: application/vnd.github+json" -H "X-GitHub-Api-Version: 2026-03-10" repos/kasshii28/kotodama/issues/<番号>/artifacts --input -
    ```
    - JSON キー: `name`, `type`（`"generic"` または `"embedded_html"`）, `body`
  - **一覧確認**:
    ```bash
    gh api -H "Accept: application/vnd.github+json" -H "X-GitHub-Api-Version: 2026-03-10" repos/kasshii28/kotodama/issues/<番号>/artifacts
    ```
  - **バージョン更新**:
    ```bash
    gh api -X PATCH -H "Accept: application/vnd.github+json" -H "X-GitHub-Api-Version: 2026-03-10" repos/kasshii28/kotodama/issues/<番号>/artifacts/<artifact_number> --input -
    ```
    - JSON キー: `name`, `body`

### 5. ラベル付与 ＆ GitHub Projects 連携

- Issue および PR を作成する際は、必ず以下のラベルを適切に付与してください。
  - **汎用ラベル**: `epic`（親 Issue 用）, `type:*`, `area:*`, `phase:*`
  - **アプリ固有ラベル**: `pixel-art`, `scenario`, `ai-judge`, `battle-negotiation`, `kotodama-book`, `ui-artifact`
- GitHub Project（カンバン）を作成した後は、作成した Issue / PR を必ず対象の Project にも追加してください。

### 6. PR 提出前の必須検証

- PR を提出する前に、必ず以下の基本検証を通過させてください。
  - `npm run typecheck`
  - `npm test`
- 変更範囲に応じて、以下の追加検証も実施してください。
  - `apps/mobile` 変更時:
    - `npm exec -w apps/mobile -- expo install --check`
    - `npm exec -w apps/mobile -- expo config --type public`
    - `npm exec -w apps/mobile -- expo export --platform ios --output-dir dist`
  - `apps/api` 変更時:
    - `npm exec -w apps/api -- wrangler deploy --dry-run --outdir dist`
- **UI / 画面変更 PR での「AI 確認済み / 実機 iPhone 未確認」チェックリスト必須化**:
  - Windows 環境では iOS ネイティブ画面（`formSheet` 表示・タッチ感・録音/TTS・消音スイッチ・ドット絵実倍率 2x/3x 等）を AI から直接撮影できないため、UI・画面変更を含む PR 本文には必ず以下を明確に分けて記載してください。
    - **AI 確認済み**: `lint` / `typecheck` / `test` / `expo export --platform ios` / ルーティングテスト など、AI が自動実行・確認した項目
    - **実機 iPhone 未確認**: 人間が実機 iPhone で確認すべき項目のチェックリスト

### 7. PR レビュー指摘修正の担当と自動次 Issue 進行

- PR 上の自動レビュー指摘（`[MUST]` / `[IMO]` / `[NITS]` / `[ASK]`）の調査・修正は **Claude（`light` / `build` 担当）** に任せ、修正コミット・push・該当レビュースレッドへの返信まで実施してください。
- 1 つ手前の Issue が完了したら、続けて次の Issue の実装・PR 作成まで自動で進行してください。
