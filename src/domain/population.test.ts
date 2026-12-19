import { describe, expect, it } from "vitest";
import {
  buildPopulationChartModel,
  filterPrefecturesByRegion,
  formatPopulationAxisTick,
  formatPopulationTooltipValue,
  getPrefectureColor,
  type PrefecturePopulationDataset,
} from "@/domain/population";

const sampleDatasets: PrefecturePopulationDataset[] = [
  {
    prefCode: 1,
    prefName: "北海道",
    composition: {
      boundaryYear: 2020,
      data: [
        {
          label: "総人口",
          data: [
            { year: 2020, value: 5224614 },
            { year: 1980, value: 5575989 },
          ],
        },
        {
          label: "老年人口",
          data: [
            { year: 1980, value: 450000, rate: 8.1 },
            { year: 2020, value: 1680000, rate: 32.1 },
          ],
        },
      ],
    },
  },
  {
    prefCode: 13,
    prefName: "東京都",
    composition: {
      boundaryYear: 2020,
      data: [
        {
          label: "総人口",
          data: [
            { year: 1980, value: 11618281 },
            { year: 2020, value: 14047594 },
          ],
        },
        {
          label: "老年人口",
          data: [
            { year: 1980, value: 890000, rate: 7.7 },
            { year: 2020, value: 3110000, rate: 22.7 },
          ],
        },
      ],
    },
  },
];

describe("buildPopulationChartModel", () => {
  it("空配列のときは空モデルを返す", () => {
    expect(buildPopulationChartModel([], "総人口")).toEqual({
      points: [],
      series: [],
      ratesByYear: {},
      boundaryYear: null,
    });
  });

  it("指定区分のデータを年昇順の横持ち配列へ統合する", () => {
    const model = buildPopulationChartModel(sampleDatasets, "総人口");

    expect(model.boundaryYear).toBe(2020);
    expect(model.series).toHaveLength(2);
    expect(model.series[0]?.dataKey).toBe("pref_1");
    expect(model.series[1]?.dataKey).toBe("pref_13");
    expect(model.ratesByYear).toEqual({});
    expect(model.points).toEqual([
      { year: 1980, pref_1: 5575989, pref_13: 11618281 },
      { year: 2020, pref_1: 5224614, pref_13: 14047594 },
    ]);
  });

  it("区分を切り替えると同一データセットから該当区分のみと構成比(rate)を抽出する", () => {
    const model = buildPopulationChartModel(sampleDatasets, "老年人口");

    expect(model.points).toEqual([
      { year: 1980, pref_1: 450000, pref_13: 890000 },
      { year: 2020, pref_1: 1680000, pref_13: 3110000 },
    ]);
    expect(model.ratesByYear).toEqual({
      1980: { pref_1: 8.1, pref_13: 7.7 },
      2020: { pref_1: 32.1, pref_13: 22.7 },
    });
  });
});

describe("getPrefectureColor", () => {
  it("都道府県コードごとに決定的で異なるHSLカラーを返す", () => {
    expect(getPrefectureColor(1)).toBe(getPrefectureColor(1));
    expect(getPrefectureColor(1)).not.toBe(getPrefectureColor(2));
  });
});

describe("formatPopulationAxisTick", () => {
  it("1万以上を万人単位に整形する", () => {
    expect(formatPopulationAxisTick(0)).toBe("0");
    expect(formatPopulationAxisTick(9500)).toBe("9,500");
    expect(formatPopulationAxisTick(500_000)).toBe("50万");
    expect(formatPopulationAxisTick(5_250_000)).toBe("525万");
    expect(formatPopulationAxisTick(125_000)).toBe("12.5万");
  });
});

describe("formatPopulationTooltipValue", () => {
  it("構成比がない場合は人数のみ、構成比がある場合はパーセンテージを併記する", () => {
    expect(formatPopulationTooltipValue(5_224_614)).toBe("5,224,614人");
    expect(formatPopulationTooltipValue(1_681_479, 33.37)).toBe("1,681,479人（33.37%）");
    expect(formatPopulationTooltipValue(1_680_000, 32.1)).toBe("1,680,000人（32.1%）");
  });
});

describe("filterPrefecturesByRegion", () => {
  const prefs = [
    { prefCode: 1, prefName: "北海道" },
    { prefCode: 13, prefName: "東京都" },
    { prefCode: 27, prefName: "大阪府" },
    { prefCode: 47, prefName: "沖縄県" },
  ];

  it("all 指定時は全件を返し、地方指定時は該当コード範囲のみを返す", () => {
    expect(filterPrefecturesByRegion(prefs, "all")).toHaveLength(4);
    expect(filterPrefecturesByRegion(prefs, "kanto")).toEqual([
      { prefCode: 13, prefName: "東京都" },
    ]);
    expect(filterPrefecturesByRegion(prefs, "kyushu_okinawa")).toEqual([
      { prefCode: 47, prefName: "沖縄県" },
    ]);
  });
});
