"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface GpaTrendPoint {
  semester: string;
  gpa: number | null;
  cumulative: number | null;
}

// Palette: series 1 blue and series 2 orange; chrome stays in ink tokens.
const SERIES = { semester: "#257de0", cumulative: "#f47230" };
const INK_SOFT = "#666666";
const GRID = "#e7e7e7";

export function GpaTrendChart({ data }: { data: GpaTrendPoint[] }) {
  return (
    <figure aria-label="GPA by semester" className="m-0">
      <div className="h-56 w-full">
        <ResponsiveContainer>
          <LineChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: -20 }}>
            <CartesianGrid stroke={GRID} vertical={false} />
            <XAxis
              dataKey="semester"
              tick={{ fill: INK_SOFT, fontSize: 12 }}
              tickLine={false}
              axisLine={{ stroke: "#c2c2c2" }}
            />
            <YAxis
              domain={[0, 4]}
              ticks={[0, 1, 2, 3, 4]}
              tick={{ fill: INK_SOFT, fontSize: 12 }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              formatter={(value) => (typeof value === "number" ? value.toFixed(2) : "")}
              contentStyle={{
                borderRadius: 8,
                border: "1px solid #e7e7e7",
                fontSize: 12,
              }}
            />
            <Legend
              wrapperStyle={{ fontSize: 12, color: INK_SOFT }}
              iconType="plainline"
            />
            <Line
              type="monotone"
              dataKey="gpa"
              name="Semester GPA"
              stroke={SERIES.semester}
              strokeWidth={2}
              dot={{ r: 4, fill: SERIES.semester, strokeWidth: 0 }}
              connectNulls
            />
            <Line
              type="monotone"
              dataKey="cumulative"
              name="Cumulative GPA"
              stroke={SERIES.cumulative}
              strokeWidth={2}
              dot={{ r: 4, fill: SERIES.cumulative, strokeWidth: 0 }}
              connectNulls
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="sr-only">
        Line chart of semester GPA and cumulative GPA for each semester. The
        same values appear in the table on this page.
      </figcaption>
    </figure>
  );
}
