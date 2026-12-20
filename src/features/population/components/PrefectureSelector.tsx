"use client";

import { useId, useMemo, useState } from "react";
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
  const collapsiblePanelId = useId();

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
    <section className="min-w-0 rounded-xl border border-border bg-surface p-4 shadow-xs sm:p-5">
      <CheckboxGroup
        value={selectedValues}
        onChange={handleChange}
        className="flex min-w-0 flex-col"
      >
        {/* ヘッダー行：高さを固定し1行に収めることで、選択開始時の改行・縦ずれを防ぐ */}
        <div className="flex min-h-8 items-center justify-between gap-1.5">
          <div className="flex min-w-0 items-center gap-2">
            <Label className="shrink-0 text-base font-bold text-ink">都道府県</Label>
            <span
              aria-live="polite"
              className="shrink-0 rounded-full bg-surface-subtle px-2 py-0.5 text-xs font-medium text-ink-muted tabular-nums"
            >
              {selectedPrefCodes.length}件選択中
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {selectedPrefCodes.length > 0 && (
              <Button
                onPress={() => onChangeSelected([])}
                aria-label="選択をすべて解除"
                className="relative inline-flex cursor-pointer items-center justify-center rounded-md px-1.5 py-1 text-xs font-medium whitespace-nowrap text-ink-muted underline decoration-border-strong underline-offset-4 select-none after:absolute after:-inset-y-2 after:inset-x-0 after:content-[''] lg:min-h-8 lg:border lg:border-border lg:px-2.5 lg:py-1 lg:no-underline lg:after:hidden pointer-coarse:after:block motion-safe:transition-colors data-hovered:text-ink lg:data-hovered:border-border-strong lg:data-hovered:bg-surface-subtle data-pressed:text-danger lg:data-pressed:bg-border/60 lg:data-pressed:text-ink data-focus-visible:outline-2 data-focus-visible:outline-offset-2 data-focus-visible:outline-accent"
              >
                <span className="hidden sm:inline">選択を</span>すべて解除
              </Button>
            )}
            <Button
              onPress={() => setIsMobileCollapsed((prev) => !prev)}
              aria-expanded={!isMobileCollapsed}
              aria-controls={collapsiblePanelId}
              aria-label={isMobileCollapsed ? "都道府県一覧を開く" : "都道府県一覧を閉じる"}
              className={`relative inline-flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap select-none after:absolute after:-inset-y-2 after:inset-x-0 after:content-[''] lg:hidden motion-safe:transition-[background-color,border-color,color,transform,box-shadow] motion-safe:duration-150 motion-safe:data-pressed:scale-95 data-focus-visible:outline-2 data-focus-visible:outline-offset-2 data-focus-visible:outline-accent ${
                isMobileCollapsed
                  ? "border-accent/35 bg-accent-subtle text-accent shadow-2xs data-hovered:border-accent/55 data-pressed:bg-accent/15"
                  : "border-border bg-surface-subtle text-ink data-hovered:border-border-strong data-hovered:bg-border/50 data-pressed:bg-border/80"
              }`}
            >
              <span>{isMobileCollapsed ? "開く" : "閉じる"}</span>
              <svg
                aria-hidden="true"
                viewBox="0 0 12 12"
                fill="none"
                className={`size-3 stroke-current stroke-1.5 motion-safe:transition-transform motion-safe:duration-250 motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isMobileCollapsed ? "rotate-0" : "rotate-180"
                }`}
              >
                <path d="M2.5 4.5L6 8L9.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Button>
          </div>
        </div>

        {/* CSS Grid (0fr <-> 1fr) + opacity によるスムーズな開閉アコーディオン（PCでは常時展開） */}
        <div
          id={collapsiblePanelId}
          className={`grid min-w-0 lg:mt-3 lg:grid-rows-[1fr] lg:opacity-100 ${
            isMobileCollapsed
              ? "mt-0 grid-rows-[0fr] opacity-0 max-lg:pointer-events-none max-lg:invisible motion-safe:max-lg:[transition:grid-template-rows_240ms_cubic-bezier(0.22,1,0.36,1),opacity_160ms_ease-in,margin-top_240ms_cubic-bezier(0.22,1,0.36,1),visibility_0s_linear_240ms]"
              : "visible mt-3 grid-rows-[1fr] opacity-100 motion-safe:[transition:grid-template-rows_260ms_cubic-bezier(0.22,1,0.36,1),opacity_200ms_ease-out,margin-top_260ms_cubic-bezier(0.22,1,0.36,1)]"
          }`}
        >
          <div className="flex min-h-0 min-w-0 flex-col gap-3 overflow-hidden">
            {/* 地方区分クイックフィルタ（WebKit/Blink の fieldset 描画仕様を考慮し、内側 div で横スクロールを制御） */}
            <fieldset aria-label="地方区分フィルタ" className="w-full min-w-0">
              <div className="flex w-full max-w-full min-w-0 flex-nowrap gap-1.5 overflow-x-auto py-0.5 no-scrollbar lg:flex-wrap lg:gap-1 lg:overflow-visible lg:py-0">
                {REGION_GROUPS.map((region) => {
                  const isActive = activeRegion === region.id;
                  return (
                    <button
                      key={region.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setActiveRegion(region.id)}
                      className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center rounded-lg px-3.5 py-2 text-sm font-medium select-none lg:min-h-8 lg:rounded-md lg:px-2.5 lg:py-1 lg:text-xs pointer-coarse:min-h-11 motion-safe:transition-[background-color,color,transform] motion-safe:active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                        isActive
                          ? "bg-accent text-white"
                          : "bg-surface-subtle text-ink-muted hover:bg-border/60 hover:text-ink active:bg-border/80"
                      }`}
                    >
                      {region.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* スクロール可能な Intrinsic Grid（Apple HIG の最小タップ領域 44×44pt をタッチ環境で担保） */}
            <div className="max-h-56 overflow-y-auto overscroll-contain pr-1 sm:max-h-64 lg:max-h-104">
              <div className="grid grid-cols-[repeat(auto-fill,minmax(6.75rem,1fr))] gap-2 lg:grid-cols-[repeat(auto-fill,minmax(6rem,1fr))] lg:gap-1.5">
                {visiblePrefectures.map((pref) => {
                  const seriesColor = getPrefectureColor(pref.prefCode);
                  return (
                    <Checkbox
                      key={pref.prefCode}
                      value={String(pref.prefCode)}
                      className="group relative flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-2.5 py-2 text-sm text-ink select-none lg:min-h-9 lg:gap-1.5 lg:px-2 lg:py-1.5 pointer-coarse:min-h-11 motion-safe:transition-[background-color,border-color,transform] data-hovered:border-border-strong data-hovered:bg-surface-subtle data-pressed:bg-surface-subtle motion-safe:data-pressed:scale-[0.98] data-selected:border-accent data-selected:bg-accent-subtle data-selected:font-medium data-focus-visible:outline-2 data-focus-visible:outline-offset-2 data-focus-visible:outline-accent"
                    >
                      <span
                        aria-hidden="true"
                        className="flex size-4 shrink-0 items-center justify-center rounded-xs border border-border-strong bg-surface transition-colors lg:size-3.5 group-data-selected:border-accent group-data-selected:bg-accent"
                      >
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 12 12"
                          fill="none"
                          className="size-3 stroke-white stroke-2 opacity-0 transition-opacity lg:size-2.5 group-data-selected:opacity-100"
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
        </div>

        {/* 選択中チップ一覧：チェックボックス群の下部に配置することで選択時のチェックボックス位置ずれを防ぐ */}
        {selectedPrefCodes.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-2.5">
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
                  className="relative inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-surface-subtle px-3 py-1 text-xs font-medium text-ink select-none after:absolute after:-inset-y-1.5 after:inset-x-0 after:content-[''] sm:text-sm lg:min-h-7 lg:px-2.5 lg:py-0.5 lg:text-xs lg:after:hidden pointer-coarse:after:block motion-safe:transition-[background-color,border-color,color,transform] data-hovered:border-border-strong data-hovered:bg-danger-subtle data-hovered:text-danger data-pressed:bg-danger-subtle data-pressed:text-danger motion-safe:data-pressed:scale-[0.98] data-focus-visible:outline-2 data-focus-visible:outline-offset-2 data-focus-visible:outline-accent"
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
      </CheckboxGroup>
    </section>
  );
}
