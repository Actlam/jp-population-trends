"use client";

import { useEffect, useMemo, useState } from "react";
import { Button, type Key, Tab, TabList, TabPanel, Tabs } from "react-aria-components";
import * as v from "valibot";
import { buildPopulationChartModel } from "@/domain/population";
import {
  POPULATION_CATEGORIES,
  type PopulationCategory,
  PopulationCategorySchema,
  type Prefecture,
} from "@/domain/schemas";
import {
  buildSelectionSearchString,
  DEFAULT_POPULATION_CATEGORY,
  parseSelectionSearchParams,
} from "@/domain/urlState";
import { PopulationChart } from "@/features/population/components/PopulationChart";
import { PrefectureSelector } from "@/features/population/components/PrefectureSelector";
import { usePopulationQueries } from "@/features/population/hooks/usePopulationQueries";

export interface PopulationExplorerProps {
  prefectures: ReadonlyArray<Prefecture>;
}

export function PopulationExplorer({ prefectures }: PopulationExplorerProps) {
  const [selectedPrefCodes, setSelectedPrefCodes] = useState<number[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<PopulationCategory>(
    DEFAULT_POPULATION_CATEGORY,
  );
  const [isUrlHydrated, setIsUrlHydrated] = useState(false);

  const prefectureMap = useMemo(
    () => new Map(prefectures.map((pref) => [pref.prefCode, pref])),
    [prefectures],
  );

  const validPrefCodeSet = useMemo(() => new Set(prefectureMap.keys()), [prefectureMap]);

  useEffect(() => {
    const syncFromUrl = () => {
      const parsed = parseSelectionSearchParams(window.location.search, validPrefCodeSet);
      setSelectedPrefCodes(parsed.prefCodes);
      setSelectedCategory(parsed.category);
    };

    syncFromUrl();
    setIsUrlHydrated(true);

    window.addEventListener("popstate", syncFromUrl);
    return () => {
      window.removeEventListener("popstate", syncFromUrl);
    };
  }, [validPrefCodeSet]);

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

  const { datasets, isFetchingAny, failedQueries } = usePopulationQueries(
    selectedPrefCodes,
    prefectureMap,
  );

  const chartModel = useMemo(
    () => buildPopulationChartModel(datasets, selectedCategory),
    [datasets, selectedCategory],
  );

  const handleCategoryChange = (key: Key) => {
    const parsed = v.safeParse(PopulationCategorySchema, key);
    if (parsed.success) {
      setSelectedCategory(parsed.output);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start lg:gap-6">
      <PrefectureSelector
        prefectures={prefectures}
        selectedPrefCodes={selectedPrefCodes}
        onChangeSelected={setSelectedPrefCodes}
      />

      <div className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-6">
        {failedQueries.length > 0 && (
          <div
            role="alert"
            className="flex flex-col gap-2 rounded-xl border border-danger/30 bg-danger-subtle p-4 text-sm text-danger"
          >
            <p className="font-semibold">一部の都道府県データの取得に失敗しました</p>
            <ul className="flex flex-col gap-1.5">
              {failedQueries.map((item) => (
                <li
                  key={item.prefCode}
                  className="flex flex-wrap items-center justify-between gap-2"
                >
                  <span>
                    {item.prefName}: {item.message}
                  </span>
                  <Button
                    onPress={item.retry}
                    className="cursor-pointer rounded-md border border-danger/40 bg-surface px-2.5 py-1 text-xs font-medium text-danger transition-colors data-hovered:bg-danger-subtle data-focus-visible:outline-2 data-focus-visible:outline-offset-2 data-focus-visible:outline-danger"
                  >
                    再試行
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <section className="rounded-xl border border-border bg-surface p-4 shadow-xs sm:p-6">
          <Tabs
            selectedKey={selectedCategory}
            onSelectionChange={handleCategoryChange}
            className="flex flex-col gap-5"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-base font-bold text-ink sm:text-lg">人口構成推移</h2>
              <TabList
                aria-label="人口構成の区分"
                className="grid grid-cols-2 gap-1 rounded-lg bg-surface-subtle p-1 sm:inline-flex"
              >
                {POPULATION_CATEGORIES.map((category) => (
                  <Tab
                    key={category}
                    id={category}
                    className="cursor-pointer rounded-md px-3 py-1.5 text-center text-xs font-medium text-ink-muted transition-colors select-none sm:text-sm data-hovered:text-ink data-selected:bg-surface data-selected:text-accent data-selected:shadow-2xs data-focus-visible:outline-2 data-focus-visible:outline-offset-2 data-focus-visible:outline-accent"
                  >
                    {category}
                  </Tab>
                ))}
              </TabList>
            </div>

            {/* 単一の TabPanel インスタンスを維持することで、タブ切替時の exit/enter 二重マウントによるスクロールジャンプを防ぐ */}
            <TabPanel
              id={selectedCategory}
              className="data-focus-visible:outline-2 data-focus-visible:outline-offset-2 data-focus-visible:outline-accent"
            >
              <PopulationChart
                category={selectedCategory}
                chartModel={chartModel}
                hasSelection={selectedPrefCodes.length > 0}
                isFetchingAny={isFetchingAny}
              />
            </TabPanel>
          </Tabs>
        </section>
      </div>
    </div>
  );
}
