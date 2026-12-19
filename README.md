# jp-population-trends

都道府県別の「総人口」「年少人口」「生産年齢人口」「老年人口」の推移を動的に比較表示する Web アプリケーションです。

詳細な設計判断・ディレクトリ責務・コミット計画は [`docs/DESIGN.md`](./docs/DESIGN.md) にまとめています。

## セットアップと起動

前提: Node.js 22+ / pnpm

```bash
# 1. 依存パッケージのインストール
pnpm install

# 2. 環境変数の設定（.env.local を作成し POPULATION_API_BASE_URL / POPULATION_API_KEY を設定）
cp .env.example .env.local

# 3. 開発サーバーの起動
pnpm dev
```

デプロイ先（Vercel 等）の環境変数にも `POPULATION_API_BASE_URL` と `POPULATION_API_KEY` を設定してください。

## 検証コマンド

```bash
pnpm check        # Biome による Lint / Format / Import 整理チェック
pnpm typecheck    # TypeScript 型チェック
pnpm test         # Vitest + Testing Library + MSW による単体・結合テスト
pnpm build        # 本番ビルド検証
```

## 技術選定の要点

| 領域           | 採用技術                               | 選定理由                                                                                                                                                                   |
| -------------- | -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| フレームワーク | Next.js (App Router) + TypeScript      | Route Handler と `server-only` により、実運用を想定して `X-API-KEY` や接続先設定をブラウザへ露出させないため                                                               |
| ヘッドレスUI   | React Aria (`react-aria-components`)   | `CheckboxGroup` と `Tabs` のキーボード操作・WAI-ARIA属性を標準準拠で担保するため                                                                                           |
| スタイリング   | Tailwind CSS v4                        | マークアップ単位のコロケーションで未使用CSSや詳細度競合を防ぎ、`@theme` のCSS変数トークン制約で一貫性を保つため（React Aria の `data-*` 状態属性とも標準バリアントで直結） |
| 境界検証       | Valibot                                | 環境変数・クエリ・外部API応答の信頼境界で `as` / `!` を排除し、軽量（Tree-shakable）なランタイム検証から型を単一導出するため                                               |
| データ取得     | TanStack Query                         | 1回のAPI応答に含まれる全4区分データを都道府県単位でキャッシュし、区分タブ切替時の再通信をゼロにするため                                                                    |
| グラフ描画     | Recharts                               | MITライセンスで実務利用の懸念がなく、宣言的コンポーネントと `boundaryYear`（実績/推計境界）の参照線描画が容易なため                                                        |
| 品質・テスト   | Biome / Vitest / Testing Library / MSW | 単一設定で高速に静的解析し、データ変換の単体テストとMSWによるユーザー操作結合テストを分離して担保するため                                                                  |
