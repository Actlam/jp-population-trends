"use client";

import { useQueries } from "@tanstack/react-query";
import * as v from "valibot";
import type { PrefecturePopulationDataset } from "@/domain/population";
import {
  ApiErrorPayloadSchema,
  type PopulationComposition,
  PopulationProxyResponseSchema,
  type Prefecture,
} from "@/domain/schemas";

async function fetchPopulationByPrefCode(
  prefCode: number,
  signal: AbortSignal,
): Promise<PopulationComposition> {
  const response = await fetch(`/api/population?prefCode=${prefCode}`, {
    method: "GET",
    signal,
  });

  if (!response.ok) {
    let message = `人口データの取得に失敗しました (HTTP ${response.status})`;
    try {
      const parsedError = v.safeParse(ApiErrorPayloadSchema, await response.json());
      if (parsedError.success && parsedError.output.error?.message) {
        message = parsedError.output.error.message;
      }
    } catch {
      // JSON以外のエラー応答時はフォールバック文言を維持
    }
    throw new Error(message);
  }

  const parsedBody = v.safeParse(PopulationProxyResponseSchema, await response.json());
  if (!parsedBody.success) {
    throw new Error("人口データのレスポンス形式が不正です");
  }

  return parsedBody.output.result;
}

export interface FailedPrefectureQuery {
  prefCode: number;
  prefName: string;
  message: string;
  retry: () => void;
}

export interface UsePopulationQueriesResult {
  datasets: PrefecturePopulationDataset[];
  isFetchingAny: boolean;
  failedQueries: FailedPrefectureQuery[];
}

export function usePopulationQueries(
  selectedPrefCodes: ReadonlyArray<number>,
  prefectureMap: ReadonlyMap<number, Prefecture>,
): UsePopulationQueriesResult {
  const queries = useQueries({
    queries: selectedPrefCodes.map((prefCode) => ({
      queryKey: ["population", prefCode] as const,
      queryFn: ({ signal }: { signal: AbortSignal }) => fetchPopulationByPrefCode(prefCode, signal),
    })),
  });

  const datasets: PrefecturePopulationDataset[] = [];
  const failedQueries: FailedPrefectureQuery[] = [];
  let isFetchingAny = false;

  selectedPrefCodes.forEach((prefCode, index) => {
    const query = queries[index];
    if (!query) {
      return;
    }

    const prefName = prefectureMap.get(prefCode)?.prefName ?? `都道府県(${prefCode})`;

    if (query.isFetching) {
      isFetchingAny = true;
    }

    if (query.data) {
      datasets.push({
        prefCode,
        prefName,
        composition: query.data,
      });
    } else if (query.isError) {
      failedQueries.push({
        prefCode,
        prefName,
        message: query.error instanceof Error ? query.error.message : "データの取得に失敗しました",
        retry: () => {
          void query.refetch();
        },
      });
    }
  });

  return {
    datasets,
    isFetchingAny,
    failedQueries,
  };
}
