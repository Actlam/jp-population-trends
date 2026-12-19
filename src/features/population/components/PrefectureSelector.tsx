"use client";

import { useMemo, useState } from "react";
import { Button, Checkbox, CheckboxGroup, Label } from "react-aria-components";
import {
  filterPrefecturesByRegion,
  getPrefectureColor,
  REGION_GROUPS,
  type RegionId,
} from "@/domain/population";
import type { Prefecture } from "@/domain/schemas";

export interface PrefectureSelectorProps {
  prefectures: ReadonlyArray<Prefecture>;
  selectedPrefCodes: ReadonlyArray<number>;
  onChangeSelected: (nextPrefCodes: number[]) => void;
}

export function PrefectureSelector({
  prefectures,
  selectedPrefCodes,
  onChangeSelected,
}: PrefectureSelectorProps) {
  const [activeRegion, setActiveRegion] = useState<RegionId>("all");
  const [isMobileCollapsed, setIsMobileCollapsed] = useState(false);

  const selectedValues = useMemo(() => selectedPrefCodes.map(String), [selectedPrefCodes]);

  const prefectureMap = useMemo(
    () => new Map(prefectures.map((pref) => [pref.prefCode, pref])),
    [prefectures],
  );

  const visiblePrefectures = useMemo(
    () => filterPrefecturesByRegion(prefectures, activeRegion),
    [prefectures, activeRegion],
  );

  const handleChange = (values: string[]) => {
    const nextCodes = values
      .map((val) => Number(val))
      .filter((num) => Number.isInteger(num))
      .sort((a, b) => a - b);
    onChangeSelected(nextCodes);
  };

  const handleRemovePrefecture = (prefCodeToRemove: number) => {
    onChangeSelected(selectedPrefCodes.filter((code) => code !== prefCodeToRemove));
  };

  return (
    <section className="rounded-xl border border-border bg-surface p-4 shadow-xs sm:p-5">
      <CheckboxGroup value={selectedValues} onChange={handleChange} className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Label className="text-base font-bold text-ink">都道府県</Label>
            <span
              aria-live="polite"
              className="rounded-full bg-surface-subtle px-2.5 py-0.5 text-xs font-medium text-ink-muted"
            >
              {selectedPrefCodes.length}件選択中
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {selectedPrefCodes.length > 0 && (
              <Button
                onPress={() => onChangeSelected([])}
                className="cursor-pointer rounded-md border border-border px-2.5 py-1 text-xs font-medium text-ink-muted transition-colors data-hovered:border-border-strong data-hovered:bg-surface-subtle data-hovered:text-ink data-focus-visible:outline-2 data-focus-visible:outline-offset-2 data-focus-visible:outline-accent"
              >
                選択をすべて解除
              </Button>
            )}
            <Button
              onPress={() => setIsMobileCollapsed((prev) => !prev)}
              aria-expanded={!isMobileCollapsed}
              className="cursor-pointer rounded-md border border-border bg-surface-subtle px-2.5 py-1 text-xs font-medium text-ink transition-colors lg:hidden data-hovered:border-border-strong data-focus-visible:outline-2 data-focus-visible:outline-offset-2 data-focus-visible:outline-accent"
            >
              {isMobileCollapsed ? "一覧を開く" : "一覧を閉じる"}
            </Button>
          </div>
        </div>

        {/* 選択中の都道府県チップ（地方フィルタ切替中やモバイル折りたたみ時も常時確認・個別解除可能） */}
        {selectedPrefCodes.length > 0 && (
          <div className="flex flex-wrap gap-1.5 border-b border-border pb-2.5">
            {selectedPrefCodes.map((code) => {
              const pref = prefectureMap.get(code);
              if (!pref) {
                return null;
              }
              return (
                <Button
                  key={code}
                  onPress={() => handleRemovePrefecture(code)}
                  aria-label={`${pref.prefName}の選択を解除`}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 text-xs font-medium text-ink transition-colors data-hovered:border-border-strong data-hovered:bg-danger-subtle data-hovered:text-danger data-focus-visible:outline-2 data-focus-visible:outline-offset-2 data-focus-visible:outline-accent"
                >
                  <span
                    aria-hidden="true"
                    className="size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: getPrefectureColor(code) }}
                  />
                  <span>{pref.prefName}</span>
                  <span aria-hidden="true" className="text-ink-muted">
                    ×
                  </span>
                </Button>
              );
            })}
          </div>
        )}

        <div
          className={
            isMobileCollapsed ? "hidden lg:flex lg:flex-col lg:gap-3" : "flex flex-col gap-3"
          }
        >
          {/* 地方区分クイックフィルタ */}
          <fieldset aria-label="地方区分フィルタ" className="flex flex-wrap gap-1">
            {REGION_GROUPS.map((region) => {
              const isActive = activeRegion === region.id;
              return (
                <button
                  key={region.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setActiveRegion(region.id)}
                  className={`cursor-pointer rounded-md px-2 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                    isActive
                      ? "bg-accent text-white"
                      : "bg-surface-subtle text-ink-muted hover:bg-border/60 hover:text-ink"
                  }`}
                >
                  {region.label}
                </button>
              );
            })}
          </fieldset>

          {/* スクロール可能なコンパクト Intrinsic Grid（画面全体がチェックボックスで埋まるのを防止） */}
          <div className="max-h-48 overflow-y-auto pr-1 sm:max-h-60 lg:max-h-104">
            <div className="grid grid-cols-[repeat(auto-fill,minmax(6rem,1fr))] gap-1.5">
              {visiblePrefectures.map((pref) => {
                const seriesColor = getPrefectureColor(pref.prefCode);
                return (
                  <Checkbox
                    key={pref.prefCode}
                    value={String(pref.prefCode)}
                    className="group relative flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-surface px-2 py-1.5 text-xs text-ink transition-colors select-none sm:text-sm data-hovered:border-border-strong data-hovered:bg-surface-subtle data-selected:border-accent data-selected:bg-accent-subtle data-selected:font-medium data-focus-visible:outline-2 data-focus-visible:outline-offset-2 data-focus-visible:outline-accent"
                  >
                    <span
                      aria-hidden="true"
                      className="flex size-3.5 shrink-0 items-center justify-center rounded-xs border border-border-strong bg-surface transition-colors group-data-selected:border-accent group-data-selected:bg-accent"
                    >
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 12 12"
                        fill="none"
                        className="size-2.5 stroke-white stroke-2 opacity-0 transition-opacity group-data-selected:opacity-100"
                      >
                        <path
                          d="M2.5 6.2L5 8.7L9.5 3.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                    <span className="truncate">{pref.prefName}</span>
                    <span
                      aria-hidden="true"
                      className="ml-auto size-2 shrink-0 rounded-full opacity-0 transition-opacity group-data-selected:opacity-100"
                      style={{ backgroundColor: seriesColor }}
                    />
                  </Checkbox>
                );
              })}
            </div>
          </div>
        </div>
      </CheckboxGroup>
    </section>
  );
}
