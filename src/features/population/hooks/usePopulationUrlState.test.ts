import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { usePopulationUrlState } from "@/features/population/hooks/usePopulationUrlState";

const VALID_CODES = new Set([1, 13, 27]);

describe("usePopulationUrlState", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/");
  });

  it("初期URLクエリから有効な都道府県コードと区分のみを復元する", async () => {
    window.history.replaceState(null, "", "/?prefs=13,99,1&category=老年人口");

    const { result } = renderHook(() => usePopulationUrlState(VALID_CODES));

    await waitFor(() => {
      expect(result.current.selectedPrefCodes).toEqual([1, 13]);
      expect(result.current.selectedCategory).toBe("老年人口");
    });
  });

  it("状態変更時に無関係なクエリを維持しつつURLを更新し、初期値に戻すとパラメータを省略する", async () => {
    window.history.replaceState(null, "", "/?ref=share#chart");

    const { result } = renderHook(() => usePopulationUrlState(VALID_CODES));

    await waitFor(() => {
      expect(result.current.selectedPrefCodes).toEqual([]);
    });

    act(() => {
      result.current.setSelectedPrefCodes([27, 1]);
      result.current.setSelectedCategory("年少人口");
    });

    await waitFor(() => {
      const params = new URLSearchParams(window.location.search);
      expect(params.get("ref")).toBe("share");
      expect(params.get("prefs")).toBe("1,27");
      expect(params.get("category")).toBe("年少人口");
      expect(window.location.hash).toBe("#chart");
    });

    act(() => {
      result.current.setSelectedPrefCodes([]);
      result.current.setSelectedCategory("総人口");
    });

    await waitFor(() => {
      expect(window.location.search).toBe("?ref=share");
    });
  });

  it("popstate イベント発火時にブラウザ履歴のURL状態へ再同期する", async () => {
    const { result } = renderHook(() => usePopulationUrlState(VALID_CODES));

    await waitFor(() => {
      expect(result.current.selectedPrefCodes).toEqual([]);
    });

    act(() => {
      window.history.pushState(null, "", "/?prefs=27&category=生産年齢人口");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });

    await waitFor(() => {
      expect(result.current.selectedPrefCodes).toEqual([27]);
      expect(result.current.selectedCategory).toBe("生産年齢人口");
    });
  });
});
