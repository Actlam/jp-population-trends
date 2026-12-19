import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  fetchPopulationComposition,
  fetchPrefectures,
  type PopulationApiError,
} from "@/server/populationApi";

const TEST_BASE_URL = "https://api.example.test";
const TEST_API_KEY = "test-secret-api-key";

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

beforeEach(() => {
  process.env.POPULATION_API_BASE_URL = TEST_BASE_URL;
  process.env.POPULATION_API_KEY = TEST_API_KEY;
});

describe("populationApi server client", () => {
  it("X-API-KEY ヘッダーを付与して都道府県一覧を取得する", async () => {
    let receivedApiKey: string | null = null;

    server.use(
      http.get(`${TEST_BASE_URL}/api/v1/prefectures`, ({ request }) => {
        receivedApiKey = request.headers.get("X-API-KEY");
        return HttpResponse.json({
          message: null,
          result: [{ prefCode: 1, prefName: "北海道" }],
        });
      }),
    );

    const prefectures = await fetchPrefectures();
    expect(receivedApiKey).toBe(TEST_API_KEY);
    expect(prefectures).toEqual([{ prefCode: 1, prefName: "北海道" }]);
  });

  it("403 text/plain 応答でもJSONパース例外を起こさず PopulationApiError(FORBIDDEN) に正規化する", async () => {
    server.use(
      http.get(`${TEST_BASE_URL}/api/v1/prefectures`, () =>
        HttpResponse.text("Forbidden", { status: 403 }),
      ),
    );

    await expect(fetchPrefectures()).rejects.toMatchObject({
      name: "PopulationApiError",
      code: "FORBIDDEN",
      status: 502,
    } satisfies Partial<PopulationApiError>);
  });

  it("404 text/plain 応答を PopulationApiError(NOT_FOUND) に正規化する", async () => {
    server.use(
      http.get(`${TEST_BASE_URL}/api/v1/population/composition/perYear`, () =>
        HttpResponse.text("Not Found", { status: 404 }),
      ),
    );

    await expect(fetchPopulationComposition(47)).rejects.toMatchObject({
      code: "NOT_FOUND",
      status: 404,
    } satisfies Partial<PopulationApiError>);
  });

  it("スキーマに合致しないレスポンスを INVALID_RESPONSE として検知する", async () => {
    server.use(
      http.get(`${TEST_BASE_URL}/api/v1/prefectures`, () =>
        HttpResponse.json({ unexpected: true }),
      ),
    );

    await expect(fetchPrefectures()).rejects.toMatchObject({
      code: "INVALID_RESPONSE",
      status: 502,
    } satisfies Partial<PopulationApiError>);
  });
});
