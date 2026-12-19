import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { PopulationCompositionResponseSchema, PrefCodeQuerySchema } from "@/domain/schemas";

describe("PrefCodeQuerySchema", () => {
  it("1〜47 の整数文字列を数値へ変換する", () => {
    expect(v.parse(PrefCodeQuerySchema, "1")).toBe(1);
    expect(v.parse(PrefCodeQuerySchema, "13")).toBe(13);
    expect(v.parse(PrefCodeQuerySchema, "47")).toBe(47);
  });

  it("範囲外・非数値・先頭ゼロ・未指定を拒否する", () => {
    for (const invalid of ["0", "48", "-1", "01", "1.5", "abc", "", undefined]) {
      expect(v.safeParse(PrefCodeQuerySchema, invalid).success).toBe(false);
    }
  });
});

describe("PopulationCompositionResponseSchema", () => {
  it("4区分の人口構成レスポンスを受け入れる", () => {
    const payload = {
      message: null,
      result: {
        boundaryYear: 2020,
        data: [
          { label: "総人口", data: [{ year: 2020, value: 5224614 }] },
          { label: "年少人口", data: [{ year: 2020, value: 555804, rate: 10.64 }] },
        ],
      },
    };

    const parsed = v.safeParse(PopulationCompositionResponseSchema, payload);
    expect(parsed.success).toBe(true);
  });

  it("未知の区分ラベルを含むレスポンスを拒否する", () => {
    const invalidPayload = {
      message: null,
      result: {
        boundaryYear: 2020,
        data: [{ label: "未知の区分", data: [{ year: 2020, value: 100 }] }],
      },
    };

    expect(v.safeParse(PopulationCompositionResponseSchema, invalidPayload).success).toBe(false);
  });
});
