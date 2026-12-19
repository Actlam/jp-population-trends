import { describe, expect, it } from "vitest";
import { buildSelectionSearchString, parseSelectionSearchParams } from "@/domain/urlState";

describe("parseSelectionSearchParams", () => {
  it("有効な prefs と category を昇順ソート・重複排除して復元する", () => {
    expect(parseSelectionSearchParams("?prefs=13,1,13&category=老年人口")).toEqual({
      prefCodes: [1, 13],
      category: "老年人口",
    });
  });

  it("不正なコードや未知の区分を除外・フォールバックする", () => {
    const validSet = new Set([1, 13]);
    expect(
      parseSelectionSearchParams("?prefs=0,1,abc,27,48,-3,13&category=不正な区分", validSet),
    ).toEqual({
      prefCodes: [1, 13],
      category: "総人口",
    });
  });

  it("クエリが空のときは初期状態を返す", () => {
    expect(parseSelectionSearchParams("")).toEqual({
      prefCodes: [],
      category: "総人口",
    });
  });
});

describe("buildSelectionSearchString", () => {
  it("選択状態から読みやすいカンマ区切りのクエリ文字列を生成する", () => {
    expect(
      buildSelectionSearchString("", {
        prefCodes: [13, 1],
        category: "年少人口",
      }),
    ).toBe(`?prefs=1,13&category=${encodeURIComponent("年少人口")}`);
  });

  it("デフォルト値（未選択・総人口）は省略し、無関係な既存クエリは保持する", () => {
    expect(
      buildSelectionSearchString("?prefs=1&category=老年人口", {
        prefCodes: [],
        category: "総人口",
      }),
    ).toBe("");

    expect(
      buildSelectionSearchString("?ref=bookmark&prefs=1", {
        prefCodes: [],
        category: "総人口",
      }),
    ).toBe("?ref=bookmark");
  });
});
