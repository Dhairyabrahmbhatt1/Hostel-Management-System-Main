import React, { useState, useEffect, useMemo } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, 
  ResponsiveContainer 
} from 'recharts';

// --- Utility: Generate Mock Data ---
const generateData = (timeframe) => {
  const data = [];
  const now = new Date();
  
  if (timeframe === '6M') {
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      data.push({
        name: d.toLocaleString('default', { month: 'short' }).toUpperCase(),
        blockA: Math.floor(Math.random() * 30) + 65, // 65-95%
        blockB: Math.floor(Math.random() * 30) + 55, // 55-85%
      });
    }
  } else if (timeframe === '1M') {
    for (let i = 29; i >= 0; i-=3) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      data.push({
        name: `${d.getDate()} ${d.toLocaleString('default', { month: 'short' })}`,
        blockA: Math.floor(Math.random() * 25) + 70,
        blockB: Math.floor(Math.random() * 25) + 60,
      });
    }
  } else if (timeframe === '1W') {
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      data.push({
        name: d.toLocaleString('default', { weekday: 'short' }),
        blockA: Math.floor(Math.random() * 20) + 75,
        blockB: Math.floor(Math.random() * 20) + 65,
      });
    }
  }
  return data;
};

// --- Custom Tooltip ---
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-900/95 backdrop-blur border border-slate-700 p-4 rounded-xl shadow-2xl text-white">
        <p className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3 pb-2 border-b border-slate-700">
          {label}
        </p>
        <div className="space-y-2">
          {payload.map((entry, index) => (
            <div key={index} className="flex items-center justify-between gap-6">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
                <span className="text-sm font-semibold">{entry.name}</span>
              </div>
              <span className="text-sm font-black">{entry.value}%</span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
};

export default function RoomOccupancyWidget() {
  const [timeframe, setTimeframe] = useState('6M');
  const [data, setData] = useState([]);

  // Load initial data
  useEffect(() => {
    setData(generateData(timeframe));
  }, [timeframe]);

  // Calculate statistics
  const stats = useMemo(() => {
    if (!data.length) return { avg: 0, max: 0, min: 0 };
    let total = 0, max = 0, min = 100;
    data.forEach(d => {
      const avgPoint = (d.blockA + d.blockB) / 2;
      total += avgPoint;
      if (avgPoint > max) max = avgPoint;
      if (avgPoint < min) min = avgPoint;
    });
    return {
      avg: Math.round(total / data.length),
      max: Math.round(max),
      min: Math.round(min)
    };
  }, [data]);

  return (
    <div className="bg-white rounded-3xl p-8 shadow-sm flex flex-col h-full border border-slate-100">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-6">
        <div>
          <div className="flex items-center gap-3">
            <h4 className="text-xl font-extrabold text-slate-900 tracking-tight">Room Occupancy</h4>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-1">Capacity utilization across all blocks</p>
        </div>

        {/* Filters */}
        <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-200/60">
          {['1W', '1M', '6M'].map(tf => (
            <button
              key={tf}
              onClick={() => setTimeframe(tf)}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                timeframe === tf 
                  ? 'bg-white text-indigo-600 shadow-sm border border-slate-200/50' 
                  : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100/50'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100/50">
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">Average</p>
          <p className="text-2xl font-black text-slate-800">{stats.avg}%</p>
        </div>
        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100/50">
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">Peak</p>
          <p className="text-2xl font-black text-emerald-600">{stats.max}%</p>
        </div>
        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100/50">
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">Lowest</p>
          <p className="text-2xl font-black text-blue-600">{stats.min}%</p>
        </div>
      </div>

      {/* Chart */}
      <div className="flex-1 min-h-0 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }} barGap={6}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
            <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 600 }} tickLine={false} axisLine={false} dy={10} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 600 }} tickLine={false} axisLine={false} dx={-10} tickFormatter={(v) => `${v}%`} />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f8fafc' }} />
            <Legend 
              verticalAlign="top" 
              height={36} 
              iconType="circle"
              wrapperStyle={{ fontSize: '12px', fontWeight: 700, color: '#64748b' }}
            />
            <Bar dataKey="blockA" name="Block A" fill="#1e30b2" radius={[6, 6, 0, 0]} maxBarSize={40} animationDuration={1000} />
            <Bar dataKey="blockB" name="Block B" fill="#bdc3fa" radius={[6, 6, 0, 0]} maxBarSize={40} animationDuration={1000} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
