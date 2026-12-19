import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import type { ReactNode } from "react";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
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

    // 区分タブを「老年人口」へ切り替えても追加のAPIリクエストが発生しないことを確認
    await user.click(screen.getByRole("tab", { name: "老年人口" }));
    expect(screen.getByRole("tab", { name: "老年人口" })).toHaveAttribute("aria-selected", "true");
    expect(requestedPrefCodes).toEqual(["1"]);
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
});
