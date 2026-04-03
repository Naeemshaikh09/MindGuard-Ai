"use client";

import { useEffect, useRef, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

type MoodTrendChartProps = {
  data: { day: string; score: number }[];
};

export default function MoodTrendChart({ data }: MoodTrendChartProps) {
  const [mounted, setMounted] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerWidth(entry.contentRect.width);
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [mounted]);

  if (!mounted) {
    return (
      <div className="flex h-[320px] w-full items-center justify-center rounded-3xl bg-slate-50/50 text-base font-medium text-slate-400">
        Loading mood chart...
      </div>
    );
  }

  return (
    <div ref={containerRef} className="h-[320px] w-full">
      {containerWidth > 0 && (
        <ResponsiveContainer width="100%" height={320}>
          <LineChart data={data} margin={{ top: 20, right: 20, left: -20, bottom: 0 }}>
            <CartesianGrid
              strokeDasharray="8 8"
              vertical={false}
              stroke="rgba(148,163,184,0.1)"
            />
            <XAxis
              dataKey="day"
              tickLine={false}
              axisLine={false}
              tick={{ fill: "#94A3B8", fontSize: 13, fontWeight: 600 }}
              dy={15}
            />
            <YAxis
              domain={[0, 10]}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "#94A3B8", fontSize: 13, fontWeight: 600 }}
            />
            <Tooltip
              contentStyle={{
                borderRadius: "20px",
                border: "none",
                background: "#1E293B",
                color: "#F8FAFC",
                boxShadow: "0 20px 40px rgba(15,23,42,0.15)",
                padding: "12px 16px",
              }}
              itemStyle={{ color: "#F8FAFC", fontWeight: 700, fontSize: "14px" }}
              labelStyle={{
                color: "#94A3B8",
                marginBottom: "4px",
                fontSize: "12px",
                fontWeight: 600,
                textTransform: "uppercase",
              }}
              cursor={{ stroke: "#6366F1", strokeWidth: 2, strokeDasharray: "4 4" }}
            />
            <Line
              type="monotone"
              dataKey="score"
              stroke="#6366F1"
              strokeWidth={5}
              dot={{ r: 6, fill: "#6366F1", strokeWidth: 3, stroke: "#FFFFFF" }}
              activeDot={{ r: 9, strokeWidth: 4, stroke: "#FFFFFF", fill: "#6366F1" }}
              animationDuration={1500}
              animationEasing="ease-in-out"
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
