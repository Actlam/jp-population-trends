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

export interface PopulationChartModel {
  points: PopulationChartPoint[];
  series: PopulationChartSeriesMeta[];
  boundaryYear: number | null;
}

export function toPrefSeriesKey(prefCode: number): PrefSeriesKey {
  return `pref_${prefCode}`;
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
      boundaryYear: null,
    };
  }

  const pointsByYear = new Map<number, PopulationChartPoint>();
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
    }
  }

  const points = Array.from(pointsByYear.values()).sort((a, b) => a.year - b.year);

  return {
    points,
    series,
    boundaryYear,
  };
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
