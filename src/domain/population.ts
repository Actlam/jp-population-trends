import type { PopulationCategory, PopulationComposition } from "@/domain/schemas";

export type PrefSeriesKey = `pref_${number}`;

export interface PrefecturePopulationDataset {
  prefCode: number;
  prefName: string;
  composition: PopulationComposition;
}

export type PopulationChartPoint = {
  year: number;
} & Partial<Record<PrefSeriesKey, number>>;

export interface PopulationChartSeriesMeta {
  prefCode: number;
  prefName: string;
  dataKey: PrefSeriesKey;
  color: string;
}

export type PopulationChartRatesByYear = Record<number, Partial<Record<PrefSeriesKey, number>>>;

export interface PopulationChartModel {
  points: PopulationChartPoint[];
  series: PopulationChartSeriesMeta[];
  ratesByYear: PopulationChartRatesByYear;
  boundaryYear: number | null;
}

export type RegionId =
  "all" | "hokkaido_tohoku" | "kanto" | "chubu" | "kinki" | "chugoku_shikoku" | "kyushu_okinawa";

export interface RegionGroup {
  id: RegionId;
  label: string;
  minPrefCode: number;
  maxPrefCode: number;
}

/**
 * JIS X 0401 都道府県コード順に基づく地方区分定義
 */
export const REGION_GROUPS: ReadonlyArray<RegionGroup> = [
  { id: "all", label: "すべて", minPrefCode: 1, maxPrefCode: 47 },
  { id: "hokkaido_tohoku", label: "北海道・東北", minPrefCode: 1, maxPrefCode: 7 },
  { id: "kanto", label: "関東", minPrefCode: 8, maxPrefCode: 14 },
  { id: "chubu", label: "中部", minPrefCode: 15, maxPrefCode: 23 },
  { id: "kinki", label: "近畿", minPrefCode: 24, maxPrefCode: 30 },
  { id: "chugoku_shikoku", label: "中国・四国", minPrefCode: 31, maxPrefCode: 39 },
  { id: "kyushu_okinawa", label: "九州・沖縄", minPrefCode: 40, maxPrefCode: 47 },
];

export function filterPrefecturesByRegion<T extends { prefCode: number }>(
  prefectures: ReadonlyArray<T>,
  regionId: RegionId,
): T[] {
  if (regionId === "all") {
    return [...prefectures];
  }
  const group = REGION_GROUPS.find((item) => item.id === regionId);
  if (!group) {
    return [...prefectures];
  }
  return prefectures.filter(
    (pref) => pref.prefCode >= group.minPrefCode && pref.prefCode <= group.maxPrefCode,
  );
}

export function toPrefSeriesKey(prefCode: number): PrefSeriesKey {
  return `pref_${prefCode}`;
}

export function isPrefSeriesKey(value: unknown): value is PrefSeriesKey {
  return typeof value === "string" && /^pref_[1-9]\d*$/.test(value);
}

/**
 * 都道府県コードから決定論的に視認性の高いHSLカラーを生成する。
 * 黄金角（約137.5度）で色相を分散させることで隣接コード間の色被りを防ぎ、
 * 他の都道府県のチェックを外しても選択中の線色が変わらないようにする。
 */
export function getPrefectureColor(prefCode: number): string {
  const hue = (210 + (prefCode - 1) * 137.508) % 360;
  const lightness = prefCode % 2 === 0 ? 40 : 48;
  return `hsl(${hue.toFixed(1)} 72% ${lightness}%)`;
}

/**
 * 複数都道府県の人口構成レスポンスから、指定した区分のRecharts向け横持ちデータを生成する純粋関数。
 */
export function buildPopulationChartModel(
  datasets: ReadonlyArray<PrefecturePopulationDataset>,
  category: PopulationCategory,
): PopulationChartModel {
  if (datasets.length === 0) {
    return {
      points: [],
      series: [],
      ratesByYear: {},
      boundaryYear: null,
    };
  }

  const pointsByYear = new Map<number, PopulationChartPoint>();
  const ratesByYear: PopulationChartRatesByYear = {};
  const series: PopulationChartSeriesMeta[] = [];
  let boundaryYear: number | null = null;

  for (const dataset of datasets) {
    const dataKey = toPrefSeriesKey(dataset.prefCode);
    series.push({
      prefCode: dataset.prefCode,
      prefName: dataset.prefName,
      dataKey,
      color: getPrefectureColor(dataset.prefCode),
    });

    if (boundaryYear === null) {
      boundaryYear = dataset.composition.boundaryYear;
    }

    const matchedCategory = dataset.composition.data.find((item) => item.label === category);
    if (!matchedCategory) {
      continue;
    }

    for (const entry of matchedCategory.data) {
      const existing: PopulationChartPoint = pointsByYear.get(entry.year) ?? {
        year: entry.year,
      };
      existing[dataKey] = entry.value;
      pointsByYear.set(entry.year, existing);

      if (typeof entry.rate === "number" && Number.isFinite(entry.rate)) {
        const yearRates = ratesByYear[entry.year] ?? {};
        yearRates[dataKey] = entry.rate;
        ratesByYear[entry.year] = yearRates;
      }
    }
  }

  const points = Array.from(pointsByYear.values()).sort((a, b) => a.year - b.year);

  return {
    points,
    series,
    ratesByYear,
    boundaryYear,
  };
}

/**
 * ツールチップ表示用に人口数と構成比（rate が存在する場合のみ）を整形する。
 */
export function formatPopulationTooltipValue(value: number, rate?: number): string {
  const formattedCount = `${value.toLocaleString("ja-JP")}人`;
  if (typeof rate === "number" && Number.isFinite(rate)) {
    const formattedRate = rate.toLocaleString("ja-JP", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });
    return `${formattedCount}（${formattedRate}%）`;
  }
  return formattedCount;
}

/**
 * Y軸ラベル向けに人口数をコンパクトな日本語単位（万人）に整形する。
 */
export function formatPopulationAxisTick(value: number): string {
  if (value === 0) {
    return "0";
  }
  if (Math.abs(value) >= 10_000) {
    const man = value / 10_000;
    return `${Number.isInteger(man) ? man.toLocaleString("ja-JP") : man.toFixed(1)}万`;
  }
  return value.toLocaleString("ja-JP");
}
