"use client";

export function EnhancedMetricCard({ 
  title, 
  value, 
  icon: Icon, 
  color, 
  bgColor, 
  change, 
  subtitle,
  alert = false 
}: {
  title: string;
  value: string | number;
  icon: React.ComponentType<any>;
  color: string;
  bgColor: string;
  change?: string;
  subtitle?: string;
  alert?: boolean;
}) {
  return (
    <div className={`bg-white rounded-2xl border-2 p-6 transition-all duration-300 hover:shadow-lg hover:scale-105 ${
      alert ? 'border-red-200 bg-red-50' : 'border-slate-200 hover:border-primary'
    }`}>
      <div className="flex items-start justify-between mb-4">
        <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${bgColor}`}>
          <Icon className={`h-6 w-6 ${color}`} />
        </div>
        {change && (
          <span className={`text-xs px-2 py-1 rounded-lg ${
            change.startsWith('+') ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
          }`} style={{ fontWeight: 600 }}>
            {change}
          </span>
        )}
      </div>
      <div>
        <p className="text-2xl text-slate-900 mb-1" style={{ fontWeight: 900 }}>
          {typeof value === 'number' ? value.toLocaleString() : value}
        </p>
        <p className="text-sm text-slate-600 mb-1" style={{ fontWeight: 600 }}>
          {title}
        </p>
        {subtitle && (
          <p className="text-xs text-slate-500">{subtitle}</p>
        )}
      </div>
    </div>
  );
}
