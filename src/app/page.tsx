import { connection } from "next/server";
import { PopulationExplorer } from "@/features/population/components/PopulationExplorer";
import { fetchPrefectures, PopulationApiError } from "@/server/populationApi";

export default async function HomePage() {
  let prefectures = null;
  let errorMessage: string | null = null;

  try {
    prefectures = await fetchPrefectures();
  } catch (error) {
    // CIビルド時（環境変数未設定）や上流の一時障害時にエラー画面が静的キャッシュへ焼き付くのを防ぐ
    await connection();
    errorMessage =
      error instanceof PopulationApiError
        ? error.message
        : "都道府県一覧の取得中に予期しないエラーが発生しました";
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl flex-col px-safe pt-5 pb-safe sm:px-6 sm:py-8">
      <header className="mb-5 border-b border-border pb-3.5 sm:mb-6">
        <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
          都道府県別の人口推移
        </h1>
        <p className="mt-1 text-xs text-ink-muted sm:text-sm">
          都道府県を選択して、総人口・年少人口・生産年齢人口・老年人口の推移を比較できます
        </p>
      </header>

      <main className="flex-1">
        {prefectures ? (
          <PopulationExplorer prefectures={prefectures} />
        ) : (
          <section
            role="alert"
            className="rounded-xl border border-danger/30 bg-danger-subtle p-6 text-sm text-danger"
          >
            <h2 className="text-base font-bold">初期データの読み込みに失敗しました</h2>
            <p className="mt-1">{errorMessage}</p>
            <p className="mt-2 text-xs text-ink-muted">
              環境変数（<code>.env.local</code> の <code>POPULATION_API_BASE_URL</code> /{" "}
              <code>POPULATION_API_KEY</code>
              ）の設定または通信状態を確認のうえ、ページを再読み込みしてください。
            </p>
          </section>
        )}
      </main>

      <footer className="mt-10 border-t border-border pt-4 text-xs text-ink-muted">
        出典：RESAS（地域経済分析システム）を加工して作成
      </footer>
    </div>
  );
}
