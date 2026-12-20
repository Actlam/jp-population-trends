"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  formatPopulationAxisTick,
  formatPopulationTooltipValue,
  isPrefSeriesKey,
  type PopulationChartModel,
} from "@/domain/population";
import type { PopulationCategory } from "@/domain/schemas";

export interface PopulationChartProps {
  category: PopulationCategory;
  chartModel: PopulationChartModel;
  hasSelection: boolean;
  isFetchingAny: boolean;
}

export function PopulationChart({
  category,
  chartModel,
  hasSelection,
  isFetchingAny,
}: PopulationChartProps) {
  if (!hasSelection) {
    return (
      <div
        role="status"
        className="flex h-88 flex-col items-center justify-center rounded-lg border border-dashed border-border-strong bg-surface-subtle/50 px-4 text-center sm:h-104"
      >
        <p className="text-sm font-medium text-ink sm:text-base">
          都道府県を選択すると、{category}の推移グラフが表示されます
        </p>
        <p className="mt-1 text-xs text-ink-muted">複数の都道府県にチェックを入れて比較できます</p>
      </div>
    );
  }

  if (chartModel.series.length === 0 && isFetchingAny) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex h-88 items-center justify-center rounded-lg border border-border bg-surface-subtle/30 px-4 sm:h-104"
      >
        <p className="text-sm font-medium text-ink-muted">人口構成データを読み込み中です…</p>
      </div>
    );
  }

  if (chartModel.series.length === 0) {
    return (
      <div
        role="status"
        className="flex h-88 items-center justify-center rounded-lg border border-border bg-surface-subtle/30 px-4 sm:h-104"
      >
        <p className="text-sm text-ink-muted">表示可能なデータがありません</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 tabular-nums">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
        <span>
          人口数（単位: 人）
          {chartModel.boundaryYear !== null &&
            `・${chartModel.boundaryYear}年まで実績値 / 以降は推計値`}
        </span>
        {isFetchingAny && (
          <span aria-live="polite" className="font-medium text-accent">
            追加データを読み込み中…
          </span>
        )}
      </div>

      <div className="h-88 w-full sm:h-104" data-testid="population-chart-container">
        <ResponsiveContainer
          width="100%"
          height="100%"
          initialDimension={{ width: 800, height: 360 }}
        >
          <LineChart data={chartModel.points} margin={{ top: 24, right: 20, left: 8, bottom: 16 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
            <XAxis
              dataKey="year"
              tick={{ fontSize: 12, fill: "var(--color-ink-muted)" }}
              tickFormatter={(year: number) => `${year}`}
              label={{
                value: "年",
                position: "insideBottomRight",
                offset: -8,
                fill: "var(--color-ink-muted)",
                fontSize: 12,
              }}
            />
            <YAxis
              width={56}
              tick={{ fontSize: 12, fill: "var(--color-ink-muted)" }}
              tickFormatter={(val: number) => formatPopulationAxisTick(val)}
            />
            <Tooltip
              formatter={(value, _name, item) => {
                const numeric = typeof value === "number" ? value : Number(value);
                if (!Number.isFinite(numeric)) {
                  return "-";
                }
                const payloadRecord: unknown = item.payload;
                const year =
                  typeof payloadRecord === "object" &&
                  payloadRecord !== null &&
                  "year" in payloadRecord &&
                  typeof payloadRecord.year === "number"
                    ? payloadRecord.year
                    : undefined;
                const rate =
                  year !== undefined && isPrefSeriesKey(item.dataKey)
                    ? chartModel.ratesByYear[year]?.[item.dataKey]
                    : undefined;
                return formatPopulationTooltipValue(numeric, rate);
              }}
              labelFormatter={(label) => `${String(label)}年（${category}）`}
              contentStyle={{
                backgroundColor: "var(--color-surface)",
                borderRadius: "0.5rem",
                borderColor: "var(--color-border-strong)",
                fontSize: "0.8125rem",
                fontVariantNumeric: "tabular-nums",
              }}
            />
            <Legend wrapperStyle={{ fontSize: "0.8125rem", paddingTop: "0.75rem" }} />
            {chartModel.boundaryYear !== null && (
              <ReferenceLine
                x={chartModel.boundaryYear}
                stroke="var(--color-border-strong)"
                strokeDasharray="4 4"
                label={{
                  value: `実績 / 推計 (${chartModel.boundaryYear})`,
                  position: "top",
                  fill: "var(--color-ink-muted)",
                  fontSize: 11,
                }}
              />
            )}
            {chartModel.series.map((item) => (
              <Line
                key={item.dataKey}
                type="monotone"
                dataKey={item.dataKey}
                name={item.prefName}
                stroke={item.color}
                strokeWidth={2}
                dot={{ r: 2.5 }}
                activeDot={{ r: 6 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
