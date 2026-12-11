"use client";

import { useEffect, useRef, useState } from "react";
import { ChartLine } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import type { ServiceEarningsData } from "@/services/orders.service";

const LINE_COLORS = [
  "var(--color-primary)",
  "var(--color-accent)",
  "#4b8fc7",
  "#c9971f",
  "#9b6fd0",
  "#cf6f8a",
  "#2a9d8f",
];

const CHART_HEIGHT = 220;
const CHART_PADDING = { top: 16, right: 8, bottom: 30, left: 56 };

function compactRupiah(value: number) {
  if (value >= 1_000_000) {
    return `Rp ${(value / 1_000_000).toLocaleString("id-ID", {
      maximumFractionDigits: 1,
    })} jt`;
  }
  if (value >= 1_000) {
    return `Rp ${Math.round(value / 1_000).toLocaleString("id-ID")} rb`;
  }
  return `Rp ${Math.round(value).toLocaleString("id-ID")}`;
}

function niceStep(value: number) {
  if (value <= 0) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const normalized = value / magnitude;
  const step =
    normalized <= 1
      ? 1
      : normalized <= 2
        ? 2
        : normalized <= 2.5
          ? 2.5
          : normalized <= 3
            ? 3
            : normalized <= 5
              ? 5
              : 10;
  return step * magnitude;
}

export function ServiceEarningsChart({ data }: { data: ServiceEarningsData }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(680);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const observer = new ResizeObserver((entries) => {
      const measured = entries[0]?.contentRect.width;
      if (measured) setWidth(Math.max(280, Math.round(measured)));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const hasData = data.series.length > 0;
  const maxValue = Math.max(1, ...data.series.flatMap((item) => item.values));
  const step = niceStep(maxValue / 4);
  const axisMax = step * 4;

  const plotWidth = Math.max(
    1,
    width - CHART_PADDING.left - CHART_PADDING.right,
  );
  const plotHeight = CHART_HEIGHT - CHART_PADDING.top - CHART_PADDING.bottom;
  const dayCount = data.days.length;
  const lastIndex = Math.max(0, dayCount - 1);

  const x = (index: number) =>
    CHART_PADDING.left +
    (dayCount <= 1 ? plotWidth / 2 : (plotWidth * index) / lastIndex);
  const y = (value: number) =>
    CHART_PADDING.top + plotHeight - (value / axisMax) * plotHeight;

  const rangeLabel =
    data.days.length > 0
      ? `${data.days[0].date} – ${data.days[data.days.length - 1].date}`
      : "7 hari terakhir";
  const summary = data.series
    .map((item) => `${item.name} ${formatRupiah(item.total)}`)
    .join(", ");

  return (
    <section
      className="mb-5 rounded-2xl border bg-card p-5"
      aria-labelledby="earnings-heading"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="earnings-heading"
            className="flex items-center gap-2 text-base font-bold"
          >
            <ChartLine className="size-4 text-primary" aria-hidden="true" />
            Pendapatan per layanan
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {rangeLabel} · pembayaran lunas per tanggal bayar
          </p>
        </div>
        <div className="text-right">
          <strong className="block font-serif text-xl font-semibold">
            {formatRupiah(data.total)}
          </strong>
          <span className="text-xs text-muted-foreground">total 7 hari</span>
        </div>
      </div>

      {!hasData ? (
        <p className="mt-4 rounded-xl border border-dashed bg-background px-4 py-10 text-center text-sm text-muted-foreground">
          Belum ada pembayaran lunas dalam 7 hari terakhir. Grafik akan muncul
          otomatis setelah invoice ditandai lunas.
        </p>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-dashed pt-3">
            {data.series.map((item, index) => (
              <span
                key={item.name}
                className="inline-flex items-center gap-1.5 text-xs font-semibold"
              >
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor: LINE_COLORS[index % LINE_COLORS.length],
                  }}
                  aria-hidden="true"
                />
                {item.name}
                <span className="font-medium text-muted-foreground">
                  {formatRupiah(item.total)}
                </span>
              </span>
            ))}
          </div>

          <div ref={containerRef} className="mt-3 w-full overflow-hidden">
            <svg
              width={width}
              height={CHART_HEIGHT}
              viewBox={`0 0 ${width} ${CHART_HEIGHT}`}
              role="img"
              aria-label={`Grafik garis pendapatan per layanan ${rangeLabel}. ${summary}`}
              className="block w-full"
            >
              {[0, 1, 2, 3, 4].map((tickIndex) => {
                const value = step * (4 - tickIndex);
                const yPosition = y(value);
                return (
                  <g key={tickIndex}>
                    <line
                      x1={CHART_PADDING.left}
                      x2={width - CHART_PADDING.right}
                      y1={yPosition}
                      y2={yPosition}
                      stroke="var(--color-border)"
                      strokeDasharray={tickIndex === 4 ? undefined : "3 5"}
                    />
                    <text
                      x={CHART_PADDING.left - 8}
                      y={yPosition}
                      textAnchor="end"
                      dominantBaseline="middle"
                      fontSize={10}
                      fill="var(--color-muted)"
                    >
                      {compactRupiah(value)}
                    </text>
                  </g>
                );
              })}

              {data.days.map((day, index) => (
                <text
                  key={day.key}
                  x={x(index)}
                  y={CHART_HEIGHT - 8}
                  textAnchor="middle"
                  fontSize={10}
                  fill="var(--color-muted)"
                >
                  {day.label}
                </text>
              ))}

              {data.series.map((item, seriesIndex) => {
                const color = LINE_COLORS[seriesIndex % LINE_COLORS.length];
                const points = item.values
                  .map(
                    (value, index) =>
                      `${x(index).toFixed(1)},${y(value).toFixed(1)}`,
                  )
                  .join(" ");
                return (
                  <g key={item.name}>
                    <polyline
                      points={points}
                      fill="none"
                      stroke={color}
                      strokeWidth={2.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {item.values.map((value, index) => (
                      <circle
                        key={data.days[index]?.key ?? index}
                        cx={x(index)}
                        cy={y(value)}
                        r={index === lastIndex ? 4 : 3}
                        fill="var(--color-surface)"
                        stroke={color}
                        strokeWidth={2}
                      >
                        <title>
                          {`${item.name} · ${data.days[index]?.label ?? ""} ${data.days[index]?.date ?? ""}: ${formatRupiah(value)}`}
                        </title>
                      </circle>
                    ))}
                  </g>
                );
              })}
            </svg>
          </div>
        </>
      )}
    </section>
  );
}
