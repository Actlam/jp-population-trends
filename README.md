# jp-population-trends

都道府県別の「総人口」「年少人口」「生産年齢人口」「老年人口」の推移を動的に比較表示する Web アプリケーションです。

- **デモ URL**: https://jp-population-trends-steel.vercel.app
- **設計・技術選定ドキュメント**: [`docs/DESIGN.md`](./docs/DESIGN.md)

| デスクトップ（2カラム比較表示）                                                                                                                                      | モバイル（44ptタッチ操作・開閉アニメーション）                                                                                                                |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| <img src="https://raw.githubusercontent.com/Actlam/jp-population-trends/pr-assets/readme/desktop-preview.png" alt="デスクトップ2カラム比較プレビュー" width="640" /> | <img src="https://raw.githubusercontent.com/Actlam/jp-population-trends/pr-assets/readme/mobile-demo.gif" alt="モバイル操作アニメーションデモ" width="240" /> |

## 主な機能

- **都道府県別の人口構成比較**: 複数都道府県の推移グラフ重ね合わせ表示、`boundaryYear`（実績値と推計値の境界年）の参照線表示、年齢区分選択時のツールチップ構成比（`%`）併記
- **高速な区分切替とキャッシュ**: 1回のAPI取得に含まれる4区分データを都道府県単位でキャッシュし、区分タブ切替時の再通信をゼロ化
- **一覧性と操作性**: デスクトップ2カラム配置、地方区分クイックフィルタ、選択中チップ（個別解除対応）、モバイル折りたたみ対応
- **URL クエリ同期**: 選択中の都道府県と人口区分を `?prefs=1,13&category=老年人口` の形式で URL と双方向同期（リロード・ブックマーク・URL共有に対応）

## セットアップと起動

前提: Node.js 22.22+（推奨: Node.js 24 LTS） / pnpm 10+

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
| 境界検証       | Valibot                                | 環境変数・APIクエリ・外部API応答・URLクエリ復元の信頼境界で `as` / `!` を排除し、軽量（Tree-shakable）なランタイム検証から型を単一導出するため                             |
| データ取得     | TanStack Query                         | 1回のAPI応答に含まれる全4区分データを都道府県単位でキャッシュし、区分タブ切替時の再通信をゼロにするため                                                                    |
| グラフ描画     | Recharts                               | MITライセンスで実務利用の懸念がなく、宣言的コンポーネントと `boundaryYear`（実績/推計境界）の参照線・構成比ツールチップ描画が容易なため                                    |
| 品質・テスト   | Biome / Vitest / Testing Library / MSW | 単一設定で高速に静的解析し、データ変換・URL復元の単体テストとMSWによるユーザー操作結合テストを分離して担保するため                                                         |
