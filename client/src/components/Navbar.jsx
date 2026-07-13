import React from "react";
import { Activity, LayoutDashboard, UserPlus, Users, Heart } from "lucide-react";

export default function Navbar({ currentPage, setCurrentPage, user }) {
  if (currentPage === "home") return null;

  return (
    <nav className="sticky top-0 z-50 w-full px-6 py-4 glass-panel border-x-0 border-t-0 backdrop-blur-md">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* Brand Logo */}
        <div 
          onClick={() => setCurrentPage("dashboard")} 
          className="flex items-center gap-2.5 cursor-pointer group"
        >
          <div className="p-2 bg-emerald-500/10 rounded-xl border border-emerald-500/20 group-hover:bg-emerald-500/20 transition-all duration-300">
            <Heart className="h-6 w-6 text-emerald-400 animate-pulse" />
          </div>
          <div>
            <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-500 bg-clip-text text-transparent">
              UYIR
            </span>
            <span className="text-[10px] block font-medium text-slate-400 tracking-widest uppercase -mt-1">
              Risk AI Portal
            </span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 md:gap-4">
          <button
            onClick={() => setCurrentPage("dashboard")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
              currentPage === "dashboard"
                ? "bg-slate-800 text-emerald-400 border border-slate-700/50 shadow-inner"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/40"
            }`}
          >
            <LayoutDashboard className="h-4 w-4" />
            <span className="hidden sm:inline">Dashboard</span>
          </button>

          <button
            onClick={() => setCurrentPage("register")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
              currentPage === "register" || currentPage === "result"
                ? "bg-slate-800 text-emerald-400 border border-slate-700/50 shadow-inner"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/40"
            }`}
          >
            <UserPlus className="h-4 w-4" />
            <span className="hidden sm:inline">Register Patient</span>
          </button>

          <button
            onClick={() => setCurrentPage("list")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
              currentPage === "list"
                ? "bg-slate-800 text-emerald-400 border border-slate-700/50 shadow-inner"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/40"
            }`}
          >
            <Users className="h-4 w-4" />
            <span className="hidden sm:inline">Patient List</span>
          </button>
        </div>

        {/* User Profile Info */}
        <div className="flex items-center gap-3">
          <div className="hidden md:flex flex-col text-right">
            <span className="text-xs font-semibold text-slate-300">{user?.name || "Dr. Varsha"}</span>
            <span className="text-[10px] text-emerald-400/80">Primary Care Officer</span>
          </div>
          <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 p-0.5 flex items-center justify-center font-bold text-slate-950 text-sm shadow-md shadow-emerald-500/10">
            {user?.name ? user.name.substring(0, 2).toUpperCase() : "DV"}
          </div>
        </div>
      </div>
    </nav>
  );
}
