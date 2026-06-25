import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { complaintService } from '../services';

const COLORS = {
  resolved: '#22c55e',
  pending: '#f59e0b',
  in_progress: '#ef4444',
  withdrawn: '#94a3b8',
  deleted: '#cbd5e1'
};

const TIMEFRAMES = [
  { value: 'all', label: 'All Time' },
  { value: 'today', label: 'Today' },
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'This Month' }
];

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-white p-3 rounded-xl shadow-lg border border-slate-100 flex items-center gap-2">
        <span className="w-3 h-3 rounded-full" style={{ backgroundColor: data.fill }} />
        <div>
          <p className="text-sm font-bold text-slate-800 capitalize">{data.name.replace('_', ' ')}</p>
          <p className="text-xs font-semibold text-slate-500">
            {data.value} complaints ({data.pct}%)
          </p>
        </div>
      </div>
    );
  }
  return null;
};

export default function ComplaintAnalyticsWidget({ onFilterClick }) {
  const [timeframe, setTimeframe] = useState('all');

  const { data, isLoading } = useQuery({
    queryKey: ['complaintAnalytics', timeframe],
    queryFn: () => complaintService.getAll({ timeframe })
  });

  const complaints = data?.data || [];

  const stats = useMemo(() => {
    const total = complaints.length;
    let resolved = 0, pending = 0, in_progress = 0;
    
    complaints.forEach(c => {
      if (c.status === 'resolved') resolved++;
      if (c.status === 'pending') pending++;
      if (c.status === 'in_progress') in_progress++;
    });

    const active = pending + in_progress;

    return {
      total,
      resolved,
      pending,
      in_progress,
      active,
      activePct: total > 0 ? Math.round((active / total) * 100) : 0,
    };
  }, [complaints]);

  const chartData = useMemo(() => {
    if (stats.total === 0) return [];
    
    const calculatePct = (val) => Math.round((val / stats.total) * 100);
    
    let data = [
      { name: 'resolved', value: stats.resolved, pct: calculatePct(stats.resolved), fill: COLORS.resolved },
      { name: 'pending', value: stats.pending, pct: calculatePct(stats.pending), fill: COLORS.pending },
      { name: 'in_progress', value: stats.in_progress, pct: calculatePct(stats.in_progress), fill: COLORS.in_progress }
    ].filter(d => d.value > 0);

    // Adjust for rounding errors to exactly 100%
    const totalPct = data.reduce((sum, item) => sum + item.pct, 0);
    if (totalPct !== 100 && data.length > 0) {
      // Find the item with the largest value to adjust to avoid noticeable skewed percentages
      const maxItem = data.reduce((prev, current) => (prev.value > current.value) ? prev : current);
      maxItem.pct += (100 - totalPct);
    }
    return data;
  }, [stats]);

  if (isLoading) {
    return <div className="h-80 bg-white rounded-3xl animate-pulse shadow-sm p-8" />;
  }

  return (
    <div className="bg-white rounded-3xl shadow-sm flex flex-col h-full overflow-hidden">
      <div className="p-6 pb-2 flex items-center justify-between gap-4">
        <h4 className="text-lg font-bold text-slate-900 tracking-tight">
          Complaint Distribution
        </h4>
        <select 
          value={timeframe} 
          onChange={e => setTimeframe(e.target.value)}
          className="text-xs font-bold text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 focus:outline-none cursor-pointer hover:bg-slate-100 transition-colors"
        >
          {TIMEFRAMES.map(tf => (
            <option key={tf.value} value={tf.value}>{tf.label}</option>
          ))}
        </select>
      </div>

      <div className="p-6 flex-1 flex flex-col">
        {stats.total === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-6">
            <span className="material-symbols-outlined text-6xl text-slate-200 mb-4">analytics</span>
            <p className="text-sm font-semibold text-slate-400">No complaints found for this period.</p>
          </div>
        ) : (
          <>
            {/* Chart Area */}
            <div className="relative w-full h-48 mx-auto mb-6 flex-shrink-0">
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-3xl font-black text-slate-900">{stats.total}</span>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Total</span>
              </div>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius="65%"
                    outerRadius="90%"
                    paddingAngle={2}
                    dataKey="value"
                    stroke="none"
                    isAnimationActive={true}
                    cursor="pointer"
                    onClick={(entry) => onFilterClick && onFilterClick(entry.name)}
                  >
                    {chartData.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={entry.fill} 
                        className="hover:opacity-80 transition-opacity"
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} wrapperStyle={{ zIndex: 100 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Legend */}
            <div className="space-y-2.5 mb-6">
              {[
                { key: 'resolved', label: 'Resolved', count: stats.resolved, color: COLORS.resolved },
                { key: 'pending', label: 'Pending', count: stats.pending, color: COLORS.pending },
                { key: 'in_progress', label: 'In Progress', count: stats.in_progress, color: COLORS.in_progress },
              ].map(item => {
                const itemData = chartData.find(d => d.name === item.key);
                const pct = itemData ? itemData.pct : 0;
                
                return (
                  <button 
                    key={item.key}
                    onClick={() => onFilterClick && onFilterClick(item.key)}
                    className="w-full flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors group"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="text-sm font-semibold text-slate-700 group-hover:text-slate-900">{item.label}</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <span className="font-extrabold text-slate-900">{item.count}</span>
                      <span className="text-slate-400 font-medium w-9 text-right">({pct}%)</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Actionable Insight */}
            {stats.activePct > 20 && (
              <div className="mt-auto p-4 rounded-xl bg-red-50 border border-red-100 flex items-start gap-3">
                <span className="material-symbols-outlined text-red-500 text-[20px]">warning</span>
                <p className="text-xs font-semibold text-red-800 leading-relaxed">
                  <span className="font-extrabold">{stats.activePct}%</span> complaints are still active. Needs attention to maintain student satisfaction.
                </p>
              </div>
            )}
            {stats.activePct <= 20 && stats.total > 0 && (
              <div className="mt-auto p-4 rounded-xl bg-emerald-50 border border-emerald-100 flex items-start gap-3">
                <span className="material-symbols-outlined text-emerald-500 text-[20px]">check_circle</span>
                <p className="text-xs font-semibold text-emerald-800 leading-relaxed">
                  Excellent! Only <span className="font-extrabold">{stats.activePct}%</span> of complaints are unresolved.
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
