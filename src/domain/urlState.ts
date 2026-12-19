import * as v from "valibot";
import {
  type PopulationCategory,
  PopulationCategorySchema,
  PrefCodeQuerySchema,
} from "@/domain/schemas";

export const DEFAULT_POPULATION_CATEGORY: PopulationCategory = "総人口";

export interface SelectionUrlState {
  prefCodes: number[];
  category: PopulationCategory;
}

/**
 * URL クエリ文字列 (?prefs=1,13&category=老年人口) を Valibot で安全にパースする。
 * 不正な都道府県コードは除外し、不正・未指定の区分は「総人口」へフォールバックする。
 */
export function parseSelectionSearchParams(
  search: string | URLSearchParams,
  validPrefCodes?: ReadonlySet<number>,
): SelectionUrlState {
  const params = typeof search === "string" ? new URLSearchParams(search) : search;

  const codeSet = new Set<number>();
  const rawPrefs = params.get("prefs");
  if (rawPrefs) {
    for (const token of rawPrefs.split(",")) {
      const trimmed = token.trim();
      if (!trimmed) {
        continue;
      }
      const parsedCode = v.safeParse(PrefCodeQuerySchema, trimmed);
      if (!parsedCode.success) {
        continue;
      }
      if (validPrefCodes && !validPrefCodes.has(parsedCode.output)) {
        continue;
      }
      codeSet.add(parsedCode.output);
    }
  }

  const rawCategory = params.get("category");
  const parsedCategory = v.safeParse(PopulationCategorySchema, rawCategory);
  const category = parsedCategory.success ? parsedCategory.output : DEFAULT_POPULATION_CATEGORY;

  return {
    prefCodes: Array.from(codeSet).sort((a, b) => a - b),
    category,
  };
}

/**
 * 選択状態を現在の URL クエリ文字列へ反映した検索文字列（先頭 `?` 付き、空なら `""`）を返す。
 * デフォルト値（未選択・総人口）はクエリから省略し、無関係な既存パラメータは維持する。
 */
export function buildSelectionSearchString(
  currentSearch: string,
  state: SelectionUrlState,
): string {
  const params = new URLSearchParams(currentSearch);

  const normalizedCodes = Array.from(new Set(state.prefCodes))
    .filter((code) => Number.isInteger(code) && code >= 1 && code <= 47)
    .sort((a, b) => a - b);

  if (normalizedCodes.length > 0) {
    params.set("prefs", normalizedCodes.join(","));
  } else {
    params.delete("prefs");
  }

  if (state.category !== DEFAULT_POPULATION_CATEGORY) {
    params.set("category", state.category);
  } else {
    params.delete("category");
  }

  const serialized = params.toString().replaceAll("%2C", ",");
  return serialized.length > 0 ? `?${serialized}` : "";
}
