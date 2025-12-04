import React from "react";
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend
} from "recharts";

export type ProgressPoint = {
  label: string;   
  percent: number; 
};

export default function ProgressChart({
  data, title = "Progress"
}: { data: ProgressPoint[]; title?: string; }) {
  if (!data || data.length < 2) {
    return null;
  }

  return (
    <div className="card mt-4">
      <div className="card-body">
        <h5 className="card-title mb-3">{title}</h5>
        <div style={{ width: "100%", height: 300 }}>
          <ResponsiveContainer>
            <LineChart data={data} margin={{ top: 10, right: 15, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" />
              <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
              <Tooltip formatter={(v: any) => `${v}%`} />
              <Legend />
              <Line type="monotone" dataKey="percent" stroke="#8884d8" name="Percent" dot />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
