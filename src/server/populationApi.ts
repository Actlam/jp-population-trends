import "server-only";
import * as v from "valibot";
import {
  type PopulationComposition,
  PopulationCompositionResponseSchema,
  type Prefecture,
  PrefecturesResponseSchema,
} from "@/domain/schemas";
import { getServerEnv } from "@/server/env";

export type PopulationApiErrorCode =
  | "CONFIG_ERROR"
  | "BAD_REQUEST"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "UPSTREAM_ERROR"
  | "INVALID_RESPONSE";

export class PopulationApiError extends Error {
  readonly status: number;
  readonly code: PopulationApiErrorCode;

  constructor(status: number, code: PopulationApiErrorCode, message: string) {
    super(message);
    this.name = "PopulationApiError";
    this.status = status;
    this.code = code;
  }
}

function resolveEnvOrThrow() {
  try {
    return getServerEnv();
  } catch (error) {
    const message = error instanceof Error ? error.message : "サーバー環境変数の設定が不正です";
    throw new PopulationApiError(500, "CONFIG_ERROR", message);
  }
}

function mapHttpStatusToError(status: number): PopulationApiError {
  switch (status) {
    case 400:
      return new PopulationApiError(400, "BAD_REQUEST", "リクエストパラメータが不正です");
    case 403:
      return new PopulationApiError(502, "FORBIDDEN", "上流APIの認証に失敗しました");
    case 404:
      return new PopulationApiError(404, "NOT_FOUND", "指定されたデータが見つかりません");
    default:
      return new PopulationApiError(
        502,
        "UPSTREAM_ERROR",
        `上流APIでエラーが発生しました (HTTP ${status})`,
      );
  }
}

async function requestUpstream<TSchema extends v.GenericSchema>(
  path: string,
  schema: TSchema,
  revalidateSeconds: number,
): Promise<v.InferOutput<TSchema>> {
  const env = resolveEnvOrThrow();
  const url = new URL(path, env.POPULATION_API_BASE_URL);

  let response: Response;
  try {
    response = await fetch(url, {
      method: "GET",
      headers: {
        "X-API-KEY": env.POPULATION_API_KEY,
        Accept: "application/json",
      },
      next: { revalidate: revalidateSeconds },
    });
  } catch {
    throw new PopulationApiError(502, "UPSTREAM_ERROR", "上流APIへの通信に失敗しました");
  }

  // 上流APIは 403 / 404 で text/plain を返すため、json() の前にステータスを判定する
  if (!response.ok) {
    throw mapHttpStatusToError(response.status);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new PopulationApiError(502, "INVALID_RESPONSE", "上流APIから不正なJSONが返却されました");
  }

  const parsed = v.safeParse(schema, payload);
  if (!parsed.success) {
    throw new PopulationApiError(
      502,
      "INVALID_RESPONSE",
      "上流APIのレスポンス形式が想定と異なります",
    );
  }

  return parsed.output;
}

export async function fetchPrefectures(): Promise<Prefecture[]> {
  const data = await requestUpstream("/api/v1/prefectures", PrefecturesResponseSchema, 86400);
  return data.result;
}

export async function fetchPopulationComposition(prefCode: number): Promise<PopulationComposition> {
  const search = new URLSearchParams({ prefCode: String(prefCode) });
  const data = await requestUpstream(
    `/api/v1/population/composition/perYear?${search.toString()}`,
    PopulationCompositionResponseSchema,
    3600,
  );
  return data.result;
}
