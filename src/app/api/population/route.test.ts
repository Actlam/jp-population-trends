import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/population/route";
import type { PopulationComposition } from "@/domain/schemas";
import { fetchPopulationComposition, PopulationApiError } from "@/server/populationApi";

vi.mock("@/server/populationApi", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/server/populationApi")>();
  return {
    ...actual,
    fetchPopulationComposition: vi.fn(),
  };
});

const mockedFetchPopulationComposition = vi.mocked(fetchPopulationComposition);

const sampleComposition: PopulationComposition = {
  boundaryYear: 2020,
  data: [
    {
      label: "総人口",
      data: [{ year: 2020, value: 14_047_594 }],
    },
  ],
};

describe("GET /api/population", () => {
  it("正常な prefCode 指定時は 200 と Cache-Control ヘッダー付きで人口構成データを返す", async () => {
    mockedFetchPopulationComposition.mockResolvedValueOnce(sampleComposition);

    const request = new NextRequest("http://localhost/api/population?prefCode=13");
    const response = await GET(request);

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe(
      "public, s-maxage=3600, stale-while-revalidate=86400",
    );
    await expect(response.json()).resolves.toEqual({ result: sampleComposition });
    expect(mockedFetchPopulationComposition).toHaveBeenCalledWith(13);
  });

  it("prefCode が未指定の場合は上流APIを呼ばず 400 BAD_REQUEST を返す", async () => {
    const request = new NextRequest("http://localhost/api/population");
    const response = await GET(request);

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: {
        code: "BAD_REQUEST",
      },
    });
    expect(mockedFetchPopulationComposition).not.toHaveBeenCalled();
  });

  it.each(["0", "48", "abc", "13.5"])(
    "不正な prefCode (%s) の場合は上流APIを呼ばず 400 BAD_REQUEST を返す",
    async (invalidCode) => {
      const request = new NextRequest(`http://localhost/api/population?prefCode=${invalidCode}`);
      const response = await GET(request);

      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toMatchObject({
        error: {
          code: "BAD_REQUEST",
        },
      });
      expect(mockedFetchPopulationComposition).not.toHaveBeenCalled();
    },
  );

  it("PopulationApiError が送出された場合は正規化されたステータスとエラーコードを返しキャッシュしない", async () => {
    mockedFetchPopulationComposition.mockRejectedValueOnce(
      new PopulationApiError(502, "FORBIDDEN", "上流APIへの認証に失敗しました"),
    );

    const request = new NextRequest("http://localhost/api/population?prefCode=1");
    const response = await GET(request);

    expect(response.status).toBe(502);
    expect(response.headers.get("Cache-Control")).toBeNull();
    await expect(response.json()).resolves.toEqual({
      error: {
        code: "FORBIDDEN",
        message: "上流APIへの認証に失敗しました",
      },
    });
  });

  it("想定外の例外時は内部エラー詳細を露出せず 500 INTERNAL_ERROR を返す", async () => {
    mockedFetchPopulationComposition.mockRejectedValueOnce(
      new Error("internal secret connection string"),
    );

    const request = new NextRequest("http://localhost/api/population?prefCode=1");
    const response = await GET(request);

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({
      error: {
        code: "INTERNAL_ERROR",
        message: "予期しないエラーが発生しました",
      },
    });
  });
});
