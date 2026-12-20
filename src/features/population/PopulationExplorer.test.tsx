import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import type { ReactNode } from "react";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { PopulationComposition, Prefecture } from "@/domain/schemas";
import { PopulationExplorer } from "@/features/population/components/PopulationExplorer";

const samplePrefectures: Prefecture[] = [
  { prefCode: 1, prefName: "北海道" },
  { prefCode: 13, prefName: "東京都" },
];

function createMockComposition(baseValue: number): PopulationComposition {
  return {
    boundaryYear: 2020,
    data: [
      {
        label: "総人口",
        data: [
          { year: 2015, value: baseValue },
          { year: 2020, value: baseValue + 100_000 },
          { year: 2025, value: baseValue + 50_000 },
        ],
      },
      {
        label: "年少人口",
        data: [{ year: 2020, value: Math.round(baseValue * 0.12), rate: 12 }],
      },
      {
        label: "生産年齢人口",
        data: [{ year: 2020, value: Math.round(baseValue * 0.6), rate: 60 }],
      },
      {
        label: "老年人口",
        data: [{ year: 2020, value: Math.round(baseValue * 0.28), rate: 28 }],
      },
    ],
  };
}

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
beforeEach(() => {
  window.history.replaceState(null, "", "/");
});
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function renderWithQueryClient(ui: ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: Number.POSITIVE_INFINITY,
        retry: false,
      },
    },
  });
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
}

describe("PopulationExplorer", () => {
  it("都道府県を選択するとデータを取得してグラフを描画し、区分タブ切替では再通信しない", async () => {
    const requestedPrefCodes: string[] = [];

    server.use(
      http.get("/api/population", ({ request }) => {
        const prefCode = new URL(request.url).searchParams.get("prefCode") ?? "";
        requestedPrefCodes.push(prefCode);
        return HttpResponse.json({
          result: createMockComposition(prefCode === "13" ? 13_000_000 : 5_000_000),
        });
      }),
    );

    const user = userEvent.setup();
    renderWithQueryClient(<PopulationExplorer prefectures={samplePrefectures} />);

    expect(
      screen.getByText("都道府県を選択すると、総人口の推移グラフが表示されます"),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("checkbox", { name: "北海道" }));

    await waitFor(() => {
      expect(screen.getByTestId("population-chart-container")).toBeInTheDocument();
    });
    expect(screen.getByText("1件選択中")).toBeInTheDocument();
    expect(requestedPrefCodes).toEqual(["1"]);

    // 区分タブを「老年人口」へ切り替えても追加のAPIリクエストが発生せず、TabPanel DOM も再マウントされないことを確認
    const initialTabPanel = screen.getByRole("tabpanel");
    await user.click(screen.getByRole("tab", { name: "老年人口" }));
    expect(screen.getByRole("tab", { name: "老年人口" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toBe(initialTabPanel);
    expect(requestedPrefCodes).toEqual(["1"]);
  });

  it("地方フィルタ切替中も選択状態を維持し、選択済みチップから個別解除できる", async () => {
    server.use(
      http.get("/api/population", () =>
        HttpResponse.json({
          result: createMockComposition(5_000_000),
        }),
      ),
    );

    const user = userEvent.setup();
    renderWithQueryClient(<PopulationExplorer prefectures={samplePrefectures} />);

    await user.click(screen.getByRole("checkbox", { name: "北海道" }));
    expect(screen.getByText("1件選択中")).toBeInTheDocument();

    // 「関東」フィルタへ切り替えると北海道のチェックボックスは一覧から絞られるが選択状態は維持される
    await user.click(screen.getByRole("button", { name: "関東" }));
    expect(screen.queryByRole("checkbox", { name: "北海道" })).not.toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "東京都" })).toBeInTheDocument();

    await user.click(screen.getByRole("checkbox", { name: "東京都" }));
    expect(screen.getByText("2件選択中")).toBeInTheDocument();

    // 選択中チップから北海道を個別に解除できる
    await user.click(screen.getByRole("button", { name: "北海道の選択を解除" }));
    expect(screen.getByText("1件選択中")).toBeInTheDocument();

    // モバイル向け開閉ボタンで aria-expanded が切り替わる
    const closeButton = screen.getByRole("button", { name: "都道府県一覧を閉じる" });
    expect(closeButton).toHaveAttribute("aria-expanded", "true");
    await user.click(closeButton);

    const openButton = screen.getByRole("button", { name: "都道府県一覧を開く" });
    expect(openButton).toHaveAttribute("aria-expanded", "false");
  });

  it("APIエラー時にアラートを表示し、再試行ボタンで復帰できる", async () => {
    let shouldFail = true;

    server.use(
      http.get("/api/population", () => {
        if (shouldFail) {
          return HttpResponse.json(
            { error: { code: "UPSTREAM_ERROR", message: "上流APIエラー" } },
            { status: 502 },
          );
        }
        return HttpResponse.json({ result: createMockComposition(5_000_000) });
      }),
    );

    const user = userEvent.setup();
    renderWithQueryClient(<PopulationExplorer prefectures={samplePrefectures} />);

    await user.click(screen.getByRole("checkbox", { name: "北海道" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("北海道: 上流APIエラー");

    shouldFail = false;
    await user.click(screen.getByRole("button", { name: "再試行" }));

    await waitFor(() => {
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(screen.getByTestId("population-chart-container")).toBeInTheDocument();
    });
  });

  it("URLクエリから初期選択状態を復元し、操作に応じてURLクエリを更新する", async () => {
    const requestedPrefCodes: string[] = [];

    server.use(
      http.get("/api/population", ({ request }) => {
        const prefCode = new URL(request.url).searchParams.get("prefCode") ?? "";
        requestedPrefCodes.push(prefCode);
        return HttpResponse.json({
          result: createMockComposition(13_000_000),
        });
      }),
    );

    window.history.replaceState(null, "", "/?prefs=13&category=老年人口");

    const user = userEvent.setup();
    renderWithQueryClient(<PopulationExplorer prefectures={samplePrefectures} />);

    await waitFor(() => {
      expect(screen.getByText("1件選択中")).toBeInTheDocument();
      expect(screen.getByRole("tab", { name: "老年人口" })).toHaveAttribute(
        "aria-selected",
        "true",
      );
      expect(screen.getByTestId("population-chart-container")).toBeInTheDocument();
    });
    expect(requestedPrefCodes).toEqual(["13"]);

    // 北海道を追加選択すると URL クエリの prefs が 1,13 に更新される
    await user.click(screen.getByRole("checkbox", { name: "北海道" }));
    await waitFor(() => {
      const params = new URLSearchParams(window.location.search);
      expect(params.get("prefs")).toBe("1,13");
      expect(params.get("category")).toBe("老年人口");
    });

    // 全解除し「総人口」タブへ戻すとデフォルトURL（クエリなし）に戻る
    await user.click(screen.getByRole("button", { name: "選択をすべて解除" }));
    await user.click(screen.getByRole("tab", { name: "総人口" }));
    await waitFor(() => {
      expect(window.location.search).toBe("");
    });
  });
});
