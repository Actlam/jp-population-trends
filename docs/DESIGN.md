# 設計・技術選定ドキュメント

## 1. 設計方針の要旨

本アプリケーションは「都道府県別の人口構成推移グラフを表示する1画面SPA」である。画面規模に対して過剰な抽象化（Atomic Design やグローバル状態管理ライブラリ）を避けつつ、**実API運用を想定したセキュリティ・CSS設計・コンポーネント粒度・テスタビリティ**を明確に満たす構成を採る。

---

## 2. 技術選定と選定理由（ADR）

### フレームワーク・APIキー保護: Next.js (App Router) + Route Handler

- **守る価値**: `.env` のGit管理除外だけでなく、**ブラウザへの `X-API-KEY` 露出そのものを防ぐ**。
- **手段**:
  - 都道府県一覧（`/api/v1/prefectures`）は Server Component で初期取得してHTMLに含め、初回表示のちらつき（CLS）を抑える。
  - 人口構成データ（`/api/v1/population/composition/perYear`）は Route Handler（`/api/population`）でプロキシし、上流APIクライアントには `server-only` を付与してクライアントバンドルへの混入をビルド時に遮断する。
  - `next.config.ts` で `poweredByHeader: false` および基本セキュリティヘッダー（`X-Content-Type-Options: nosniff`、`X-Frame-Options: SAMEORIGIN`、`Referrer-Policy`、`Permissions-Policy`、`Strict-Transport-Security`）を一括付与し、MIME スニッフィングやクリックジャッキング等のブラウザ側リスクも抑止する。
- **トレードオフ**: GitHub Pages 等の純粋な静的ホスティング単体にはデプロイできなくなるが、Vercel 等のサーバーランタイムを利用することで設定負荷なくセキュアな構成を実現できる。

### スタイリング: Tailwind CSS v4

- **マークアップ単位のコロケーションと影響範囲の局所化**: ファイル分離とセレクタ命名をなくすことで、コンポーネントの修正・削除とスタイルのライフサイクルを一致させ、複数人開発で発生しやすい未使用CSS（Dead CSS）の残留や詳細度競合を構造的に防ぐ。
- **デザイントークンへの制約による一貫性**: `src/app/globals.css` の `@theme`（CSSカスタムプロパティ）で色・境界線・サーフェス等のセマンティックトークンを定義し、マジックナンバーの混入を防ぐ。
- **CSS基礎設計の明示**: 都道府県一覧のレスポンシブ配置にはブレークポイントの細かなハードコードではなく CSS Grid の `repeat(auto-fill, minmax(...))` を用い、モバイル一覧の開閉アニメーションには `grid-template-rows`（`0fr` ↔ `1fr`）トランジション、状態変化には `:focus-visible` や `data-*` 属性セレクタを活用する。
- **Apple HIG を意識したモバイル・タッチ操作設計**:
  - タッチ環境（モバイル幅および `@media (pointer: coarse)`）では主要コントロールに最小 `44×44pt`（`min-h-11`）のタップ領域を確保しつつ、マウス操作のデスクトップでは高密度なレイアウトを維持する。視覚サイズを抑えたい選択中チップは `::after` 擬似要素で当たり判定のみ拡張する。
  - `-apple-system`（SF Pro + ヒラギノ角ゴ）優先のフォント指定、数値の桁揺れを防ぐ `font-variant-numeric: tabular-nums`、`viewport-fit=cover` と `env(safe-area-inset-*)` による Safe Area 余白、`prefers-reduced-motion`（`motion-safe:`）を尊重した押下フィードバックを備える。

### ヘッドレスUI: React Aria (`react-aria-components`)

- **選定理由**: キーボード操作（矢印キーによるタブ移動・スペースキーによる選択）と WAI-ARIA 属性（`role="tablist"`, `aria-controls` 等）を標準準拠で担保するため。
- **Tailwind CSS v4 との相乗効果**: React Aria が出力する `data-selected` や `data-focus-visible` 属性に対し、Tailwind v4 標準の `data-selected:` / `data-focus-visible:` バリアントを追加プラグインなしで直結でき、JSでのクラス文字列分岐を最小化できる。
- **適用箇所**: 都道府県選択（`CheckboxGroup` / `Checkbox`）と人口区分切替（`Tabs` / `TabList` / `Tab` / `TabPanel`）の2箇所に限定する。

### 境界バリデーション: Valibot

- **選定理由**: TypeScript の型アサーション（`as`）や非nullアサーション（`!`）による実行時の型安全の抜け穴を排除し、スキーマから型（`v.InferOutput`）を単一導出するため。関数ベースで Tree-shaking が効きバンドルサイズが極小（約1〜2KB）であるため、クライアント側の URL クエリ検証にスキーマを共有しても初期表示性能を損なわない。
- **適用境界の限定（過剰適用の防止）**: コンポーネント内部のローカル状態では使わず、外部入力・HTTP通信・URLパラメータの信頼境界（Trust Boundary）のみに限定する。
  1. サーバー環境変数（`POPULATION_API_BASE_URL`, `POPULATION_API_KEY`）の検証
  2. Route Handler（`/api/population`）の入力クエリ（`prefCode` が 1〜47 の整数であること）およびクライアント取得時のプロキシ応答の検証
  3. 上流APIレスポンスの構造検証
  4. クライアント起動時・ブラウザ履歴移動時の URL クエリパラメータ（`?prefs=1,13&category=...`）の復元・フォールバック検証

### サーバー状態管理・グラフ描画: TanStack Query + Recharts

- **TanStack Query**: 人口構成APIは1回のリクエストで4区分（総人口・年少・生産年齢・老年）の1960〜2045年データを一括返却する。都道府県コード単位で `staleTime: Infinity` でキャッシュすることで、**区分タブ切替時の再通信ゼロ**と、一度チェックを外して再選択した際の即時描画を実現する。
- **Recharts**: MITライセンスで商用実務想定でもライセンス懸念がなく、React の宣言的モデルと整合する。レスポンスに含まれる `boundaryYear`（実績値と推計値の境界年）を `ReferenceLine` として可視化し、年齢区分選択時の構成比（`%`）併記や多数選択時の2カラム降順ツールチップに対応する。

### 品質管理・テスト: Biome + Vitest / Testing Library / MSW

- **Biome**: リンターとフォーマッターを単一ツール・単一設定ファイル（`biome.json`）に統合し、CIおよびローカル検証を高速化する。
- **テストの役割分担**:
  1. **単体テスト（Vitest）**: Valibot 境界スキーマ、Route Handler（`/api/population`）のHTTP契約（`400` / `200` + `Cache-Control` / 上流エラー変換 / `500` 内部情報秘匿）、上流APIエラー正規化（JSON と `text/plain` 混在への対応）、API応答からRecharts用横持ち配列への純粋変換関数、URLクエリ双方向同期フック（`popstate` 履歴移動含む）
  2. **結合テスト（Vitest + React Testing Library + MSW）**: 都道府県チェック選択 → `/api/population` 取得 → 区分タブ切替（追加通信が発生しないこと）→ モバイル開閉・地方フィルタ → エラー時の表示と再試行

---

## 3. ディレクトリ構成と責務境界

```text
.github/
├── ISSUE_TEMPLATE/                # 不具合報告・改善提案の起票テンプレート
├── pull_request_template.md       # 背景・非スコープ・検証項目を揃える PR テンプレート
└── workflows/ci.yml               # Lint / Typecheck / Test / Build の自動検証ワークフロー
next.config.ts                     # HTTP セキュリティヘッダー設定・X-Powered-By 無効化
src/
├── app/
│   ├── api/population/
│   │   ├── route.ts               # クライアント向けプロキシ（prefCode検証 + 上流取得）
│   │   └── route.test.ts          # Route Handler の HTTP 境界・エラー変換単体テスト
│   ├── globals.css                # Tailwind v4 読み込み + @theme セマンティックトークン定義
│   ├── layout.tsx                 # ルートレイアウト・メタデータ・Safe Area viewport 設定
│   ├── page.tsx                   # Server Component（都道府県一覧の初期取得とエラーフォールバック）
│   └── providers.tsx              # QueryClientProvider とキャッシュ既定値の設定
├── domain/
│   ├── population.ts              # グラフ用データ変換・構成比整形・地方区分・系列カラー（純粋関数）
│   ├── population.test.ts         # データ変換・整形ロジックの単体テスト
│   ├── schemas.ts                 # 都道府県・人口構成・クエリの Valibot スキーマと導出型
│   ├── schemas.test.ts            # 境界スキーマの単体テスト
│   ├── urlState.ts                # URLクエリ（?prefs=...&category=...）のパース・シリアライズ
│   └── urlState.test.ts           # URLクエリ復元・フォールバックの単体テスト
├── server/
│   ├── env.ts                     # server-only 環境変数バリデーション
│   ├── populationApi.ts           # server-only 上流APIクライアント + HTTPエラー正規化
│   └── populationApi.test.ts      # 400(JSON)/403・404(text/plain)等の異常系を含む単体テスト
├── features/population/
│   ├── components/
│   │   ├── PopulationChart.tsx    # Recharts 折れ線グラフ + boundaryYear 参照線 + 空/読込状態
│   │   ├── PopulationExplorer.tsx # 画面全体のインタラクション統合（React Aria Tabs 含む）
│   │   └── PrefectureSelector.tsx # React Aria CheckboxGroup + 地方フィルタ・選択中チップ・開閉アコーディオン
│   ├── hooks/
│   │   ├── usePopulationQueries.ts       # 選択中都道府県の並列取得・キャッシュ束ねフック
│   │   ├── usePopulationUrlState.ts      # URLクエリ初期復元・popstate・replaceState 双方向同期フック
│   │   └── usePopulationUrlState.test.ts # URL同期フックの単体テスト
│   └── PopulationExplorer.test.tsx # MSW を用いたユーザー操作結合テスト
└── test/
    ├── emptyModule.ts             # Vitest 実行時の server-only モック差し替え用モジュール
    └── setup.ts                   # jest-dom 等のテスト共通初期化
```

---

## 4. API仕様に基づく設計上の急所

1. **エラーレスポンスの `Content-Type` 不統一への防御**
   上流APIは `400 Bad Request` では `application/json` を返すが、`403 Forbidden` や `404 Not Found` では `text/plain`（`"Forbidden"`, `"Not Found"`）を返す。無条件の `res.json()` はパース例外を引き起こすため、`res.ok` とステータスコードを先に判定して型安全な `PopulationApiError` に正規化する。
2. **区分切替時のゼロ通信設計**
   上流レスポンス1件に全4区分が含まれるため、データ取得（`usePopulationQueries`）と表示区分の抽出（`buildPopulationChartModel`）を完全に分離する。

---

## 5. 今後の拡張余地

現状のスコープでは1画面アプリとしての見通しと保守性を優先し、地方区分フィルタ・モバイル開閉・選択中チップ・URLクエリ同期・構成比ツールチップまでを実装している。さらに実運用での利用頻度が高まった場合は以下の拡張が考えられる。

- **Playwright による E2E テスト**: デスクトップ / モバイル双方のビューポートに対する実ブラウザ描画・キーボード操作の自動リグレッション検証を追加する。
- **比較データの CSV エクスポート**: 現在選択中の都道府県・区分の時系列データをレポート用途でダウンロードできる機能を追加する。
