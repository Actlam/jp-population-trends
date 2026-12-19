import * as v from "valibot";

export const POPULATION_CATEGORIES = ["総人口", "年少人口", "生産年齢人口", "老年人口"] as const;

export const PopulationCategorySchema = v.picklist(POPULATION_CATEGORIES);

export const PrefectureSchema = v.object({
  prefCode: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(47)),
  prefName: v.pipe(v.string(), v.nonEmpty()),
});

export const PrefecturesResponseSchema = v.object({
  message: v.nullable(v.string()),
  result: v.array(PrefectureSchema),
});

export const PopulationYearPointSchema = v.object({
  year: v.pipe(v.number(), v.integer()),
  value: v.pipe(v.number(), v.minValue(0)),
  rate: v.optional(v.number()),
});

export const PopulationCategorySeriesSchema = v.object({
  label: PopulationCategorySchema,
  data: v.array(PopulationYearPointSchema),
});

export const PopulationCompositionSchema = v.object({
  boundaryYear: v.pipe(v.number(), v.integer()),
  data: v.array(PopulationCategorySeriesSchema),
});

export const PopulationCompositionResponseSchema = v.object({
  message: v.nullable(v.string()),
  result: PopulationCompositionSchema,
});

export const PopulationProxyResponseSchema = v.object({
  result: PopulationCompositionSchema,
});

export const ApiErrorPayloadSchema = v.object({
  error: v.optional(
    v.object({
      code: v.optional(v.string()),
      message: v.optional(v.string()),
    }),
  ),
});

/**
 * Route Handler (?prefCode=...) のクエリ文字列を 1〜47 の都道府県コードへ検証・変換するスキーマ
 */
export const PrefCodeQuerySchema = v.pipe(
  v.string("prefCode クエリパラメータが必要です"),
  v.regex(/^[1-9]\d*$/, "prefCode は正の整数で指定してください"),
  v.transform(Number),
  v.integer(),
  v.minValue(1, "prefCode は 1〜47 の範囲で指定してください"),
  v.maxValue(47, "prefCode は 1〜47 の範囲で指定してください"),
);

export type PopulationCategory = v.InferOutput<typeof PopulationCategorySchema>;
export type Prefecture = v.InferOutput<typeof PrefectureSchema>;
export type PopulationYearPoint = v.InferOutput<typeof PopulationYearPointSchema>;
export type PopulationCategorySeries = v.InferOutput<typeof PopulationCategorySeriesSchema>;
export type PopulationComposition = v.InferOutput<typeof PopulationCompositionSchema>;
