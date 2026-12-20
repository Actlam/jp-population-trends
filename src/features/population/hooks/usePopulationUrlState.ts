"use client";

import { type Dispatch, type SetStateAction, useEffect, useState } from "react";
import type { PopulationCategory } from "@/domain/schemas";
import {
  buildSelectionSearchString,
  DEFAULT_POPULATION_CATEGORY,
  parseSelectionSearchParams,
} from "@/domain/urlState";

export interface UsePopulationUrlStateResult {
  selectedPrefCodes: number[];
  setSelectedPrefCodes: Dispatch<SetStateAction<number[]>>;
  selectedCategory: PopulationCategory;
  setSelectedCategory: Dispatch<SetStateAction<PopulationCategory>>;
}

/**
 * 選択中の都道府県コード・人口区分をブラウザの URL クエリ (?prefs=1,13&category=老年人口) と双方向同期する。
 * 静的プリレンダリングを阻害しないようクライアントマウント後に復元し、履歴スタックを汚さない replaceState で反映する。
 */
export function usePopulationUrlState(
  validPrefCodes: ReadonlySet<number>,
): UsePopulationUrlStateResult {
  const [selectedPrefCodes, setSelectedPrefCodes] = useState<number[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<PopulationCategory>(
    DEFAULT_POPULATION_CATEGORY,
  );
  const [isUrlHydrated, setIsUrlHydrated] = useState(false);

  useEffect(() => {
    const syncFromUrl = () => {
      const parsed = parseSelectionSearchParams(window.location.search, validPrefCodes);
      setSelectedPrefCodes(parsed.prefCodes);
      setSelectedCategory(parsed.category);
    };

    syncFromUrl();
    setIsUrlHydrated(true);

    window.addEventListener("popstate", syncFromUrl);
    return () => {
      window.removeEventListener("popstate", syncFromUrl);
    };
  }, [validPrefCodes]);

  useEffect(() => {
    if (!isUrlHydrated) {
      return;
    }
    const nextSearch = buildSelectionSearchString(window.location.search, {
      prefCodes: selectedPrefCodes,
      category: selectedCategory,
    });
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    const nextUrl = `${window.location.pathname}${nextSearch}${window.location.hash}`;
    if (nextUrl !== currentUrl) {
      window.history.replaceState(null, "", nextUrl);
    }
  }, [isUrlHydrated, selectedPrefCodes, selectedCategory]);

  return {
    selectedPrefCodes,
    setSelectedPrefCodes,
    selectedCategory,
    setSelectedCategory,
  };
}
