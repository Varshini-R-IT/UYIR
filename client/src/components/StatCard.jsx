import React from "react";

export default function StatCard({ title, value, icon: Icon, description, trend, color = "default" }) {
  const colorSchemes = {
    default: {
      border: "border-slate-800/80 hover:border-slate-700/85",
      bg: "bg-slate-900/40",
      text: "text-slate-100",
      iconBg: "bg-slate-800/80 text-slate-400",
      glow: "group-hover:shadow-slate-500/5",
    },
    emerald: {
      border: "border-emerald-900/50 hover:border-emerald-800/50",
      bg: "bg-emerald-950/20",
      text: "text-emerald-400",
      iconBg: "bg-emerald-500/10 text-emerald-400",
      glow: "hover:shadow-emerald-500/5 hover:border-emerald-700/50",
    },
    amber: {
      border: "border-amber-900/50 hover:border-amber-800/50",
      bg: "bg-amber-950/20",
      text: "text-amber-400",
      iconBg: "bg-amber-500/10 text-amber-400",
      glow: "hover:shadow-amber-500/5 hover:border-amber-700/50",
    },
    rose: {
      border: "border-rose-900/50 hover:border-rose-800/50",
      bg: "bg-rose-950/20",
      text: "text-rose-400",
      iconBg: "bg-rose-500/10 text-rose-400",
      glow: "hover:shadow-rose-500/5 hover:border-rose-700/50",
    },
  };

  const scheme = colorSchemes[color] || colorSchemes.default;

  return (
    <div className={`group glass-panel ${scheme.bg} ${scheme.border} ${scheme.glow} p-6 rounded-2xl transition-all duration-300 hover:-translate-y-1`}>
      <div className="flex items-center justify-between mb-4">
        <span className="text-sm font-semibold text-slate-400 tracking-wide uppercase">
          {title}
        </span>
        <div className={`p-2.5 rounded-xl border border-white/5 ${scheme.iconBg}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>

      <div className="flex items-baseline gap-2">
        <span className="text-3xl font-extrabold tracking-tight text-white">
          {value}
        </span>
        {trend && (
          <span className={`text-xs font-semibold ${trend.startsWith("-") || trend.includes("critical") ? "text-rose-400" : "text-emerald-400"}`}>
            {trend}
          </span>
        )}
      </div>

      {description && (
        <p className="text-xs text-slate-400 mt-2 font-medium">
          {description}
        </p>
      )}
    </div>
  );
}
