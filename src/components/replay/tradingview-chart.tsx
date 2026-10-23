"use client";

import React, { useEffect, useRef } from "react";
import {
  createChart,
  IChartApi,
  ISeriesApi,
  ColorType,
  LineStyle,
  CandlestickSeries,
  createSeriesMarkers,
  ISeriesMarkersPluginApi,
} from "lightweight-charts";
import { useTheme } from "next-themes";
import { ReplayCandle, ReplayMarker } from "@/lib/replay/candle-provider";

interface TradingViewChartProps {
  candles: ReplayCandle[];
  visibleCount: number;
  markers?: ReplayMarker[];
  levels?: {
    entryPrice: number;
    exitPrice: number;
    stopLoss?: number | null;
    target?: number | null;
  };
  symbol: string;
  timeframe: string;
}

export function TradingViewChart({
  candles,
  visibleCount,
  markers = [],
  levels,
  symbol,
  timeframe,
}: TradingViewChartProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const markersPluginRef = useRef<ISeriesMarkersPluginApi<any> | null>(null);
  const { resolvedTheme } = useTheme();

  const isDark = resolvedTheme === "dark";

  // Initialize or Re-theme Chart
  useEffect(() => {
    if (!chartContainerRef.current) return;

    // Clean up existing instance
    if (chartRef.current) {
      chartRef.current.remove();
      chartRef.current = null;
      seriesRef.current = null;
      markersPluginRef.current = null;
    }

    const bgColor = isDark ? "#0A0A0A" : "#FFFFFF";
    const textColor = isDark ? "#888888" : "#666666";
    const gridColor = isDark ? "rgba(255, 255, 255, 0.04)" : "rgba(0, 0, 0, 0.04)";
    const borderColor = isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.08)";

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: bgColor },
        textColor,
        fontSize: 12,
        fontFamily: "Inter, -apple-system, BlinkMacSystemFont, sans-serif",
      },
      grid: {
        vertLines: { color: gridColor },
        horzLines: { color: gridColor },
      },
      crosshair: {
        mode: 0,
        vertLine: {
          color: isDark ? "rgba(255, 255, 255, 0.2)" : "rgba(0, 0, 0, 0.2)",
          width: 1,
          style: LineStyle.Dashed,
        },
        horzLine: {
          color: isDark ? "rgba(255, 255, 255, 0.2)" : "rgba(0, 0, 0, 0.2)",
          width: 1,
          style: LineStyle.Dashed,
        },
      },
      rightPriceScale: {
        borderColor,
        scaleMargins: {
          top: 0.15,
          bottom: 0.15,
        },
      },
      timeScale: {
        borderColor,
        timeVisible: true,
        secondsVisible: false,
      },
      handleScroll: true,
      handleScale: true,
    });

    const candlestickSeries = chart.addSeries(CandlestickSeries, {
      upColor: "#10b981",
      downColor: "#ef4444",
      borderVisible: false,
      wickUpColor: "#10b981",
      wickDownColor: "#ef4444",
    });

    // Add Stop Loss & Target Price Lines if defined
    if (levels?.entryPrice) {
      candlestickSeries.createPriceLine({
        price: levels.entryPrice,
        color: isDark ? "#60a5fa" : "#3b82f6",
        lineWidth: 1,
        lineStyle: LineStyle.Dotted,
        axisLabelVisible: true,
        title: "ENTRY",
      });
    }

    if (levels?.stopLoss) {
      candlestickSeries.createPriceLine({
        price: levels.stopLoss,
        color: "#ef4444",
        lineWidth: 1,
        lineStyle: LineStyle.Dashed,
        axisLabelVisible: true,
        title: "SL",
      });
    }

    if (levels?.target) {
      candlestickSeries.createPriceLine({
        price: levels.target,
        color: "#10b981",
        lineWidth: 1,
        lineStyle: LineStyle.Dashed,
        axisLabelVisible: true,
        title: "TARGET",
      });
    }

    const markersPlugin = createSeriesMarkers(candlestickSeries, []);

    chartRef.current = chart;
    seriesRef.current = candlestickSeries;
    markersPluginRef.current = markersPlugin;

    // Responsive resize handler
    const resizeObserver = new ResizeObserver((entries) => {
      if (!entries || entries.length === 0 || !entries[0].contentRect) return;
      const { width, height } = entries[0].contentRect;
      chart.applyOptions({ width, height });
    });

    resizeObserver.observe(chartContainerRef.current);

    return () => {
      resizeObserver.disconnect();
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
      markersPluginRef.current = null;
    };
  }, [isDark, levels?.entryPrice, levels?.stopLoss, levels?.target]);

  // Update candle data whenever visibleCount or candles change
  useEffect(() => {
    if (!seriesRef.current || !candles || candles.length === 0) return;

    const currentVisibleBars = candles.slice(0, Math.max(1, visibleCount));
    seriesRef.current.setData(currentVisibleBars as any);

    // Filter markers to only show those that have appeared in the current visible range
    if (markersPluginRef.current) {
      if (markers && markers.length > 0) {
        const lastVisibleTime = currentVisibleBars[currentVisibleBars.length - 1]?.time;
        const activeMarkers = markers.filter((m) => m.time <= lastVisibleTime);
        markersPluginRef.current.setMarkers(activeMarkers as any);
      } else {
        markersPluginRef.current.setMarkers([]);
      }
    }

    // Scroll to the latest bar smoothly
    if (chartRef.current) {
      chartRef.current.timeScale().scrollToPosition(2, false);
    }
  }, [candles, visibleCount, markers]);

  return (
    <div className="relative w-full h-full flex flex-col">
      {/* Watermark Symbol / Timeframe overlay badge */}
      <div className="absolute top-4 left-4 z-10 pointer-events-none flex items-center gap-2 bg-background/80 backdrop-blur-md px-3 py-1.5 rounded-lg border border-border shadow-xs">
        <span className="font-semibold text-sm tracking-wide text-foreground">
          {symbol}
        </span>
        <span className="text-xs px-1.5 py-0.5 rounded bg-secondary text-muted-foreground font-mono">
          {timeframe.toUpperCase()}
        </span>
        <span className="text-[11px] text-muted-foreground flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          TradingView Engine
        </span>
      </div>

      {/* Main Canvas Container */}
      <div ref={chartContainerRef} className="w-full h-full flex-1" />
    </div>
  );
}
