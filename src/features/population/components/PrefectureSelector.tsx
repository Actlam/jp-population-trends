"use client";

import { Button, Checkbox, CheckboxGroup, Label } from "react-aria-components";
import { getPrefectureColor } from "@/domain/population";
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
  const selectedValues = selectedPrefCodes.map(String);

  const handleChange = (values: string[]) => {
    const nextCodes = values
      .map((val) => Number(val))
      .filter((num) => Number.isInteger(num))
      .sort((a, b) => a - b);
    onChangeSelected(nextCodes);
  };

  return (
    <section className="rounded-xl border border-border bg-surface p-4 shadow-xs sm:p-6">
      <CheckboxGroup value={selectedValues} onChange={handleChange} className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Label className="text-base font-bold text-ink sm:text-lg">都道府県</Label>
            <span
              aria-live="polite"
              className="rounded-full bg-surface-subtle px-2.5 py-0.5 text-xs font-medium text-ink-muted"
            >
              {selectedPrefCodes.length}件選択中
            </span>
          </div>

          {selectedPrefCodes.length > 0 && (
            <Button
              onPress={() => onChangeSelected([])}
              className="cursor-pointer rounded-md border border-border px-3 py-1 text-xs font-medium text-ink-muted transition-colors data-hovered:border-border-strong data-hovered:bg-surface-subtle data-hovered:text-ink data-focus-visible:outline-2 data-focus-visible:outline-offset-2 data-focus-visible:outline-accent"
            >
              選択をすべて解除
            </Button>
          )}
        </div>

        {/* コンテナ幅に応じて自動で列数が折り返す Intrinsic Grid */}
        <div className="grid grid-cols-[repeat(auto-fill,minmax(6.75rem,1fr))] gap-2">
          {prefectures.map((pref) => {
            const seriesColor = getPrefectureColor(pref.prefCode);
            return (
              <Checkbox
                key={pref.prefCode}
                value={String(pref.prefCode)}
                className="group flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-2.5 py-2 text-sm text-ink transition-colors select-none data-hovered:border-border-strong data-hovered:bg-surface-subtle data-selected:border-accent data-selected:bg-accent-subtle data-selected:font-medium data-focus-visible:outline-2 data-focus-visible:outline-offset-2 data-focus-visible:outline-accent"
              >
                <span
                  aria-hidden="true"
                  className="flex size-4 shrink-0 items-center justify-center rounded-sm border border-border-strong bg-surface transition-colors group-data-selected:border-accent group-data-selected:bg-accent"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 12 12"
                    fill="none"
                    className="size-3 stroke-white stroke-2 opacity-0 transition-opacity group-data-selected:opacity-100"
                  >
                    <path d="M2.5 6.2L5 8.7L9.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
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
      </CheckboxGroup>
    </section>
  );
}
