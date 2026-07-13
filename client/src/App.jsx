import React, { useState, useEffect } from "react";
import Navbar from "./components/Navbar";
import StatCard from "./components/StatCard";
import { 
  Heart, Users, AlertTriangle, Clock, RefreshCw, 
  ArrowRight, Search, PlusCircle, CheckCircle, 
  ChevronRight, Sparkles, User, MapPin, Activity, 
  Trash2, ShieldAlert
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export default function App() {
  const [currentPage, setCurrentPage] = useState("home");
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("uyir_user");
    return saved ? JSON.parse(saved) : null;
  });
  
  // Navigation helper that sets page
  const handleSetPage = (page) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Patients State
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    name: "",
    age: "",
    gender: "Male",
    village: "",
    bp: "",
    sugar: "",
    symptoms: ""
  });

  // Current Assessment State
  const [assessment, setAssessment] = useState(null);

  // Search and Filter State
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRisk, setFilterRisk] = useState("All");

  // Fetch Patients on Load and on User login
  useEffect(() => {
    if (user) {
      fetchPatients();
    }
  }, [user]);

  // Load user default if saved
  useEffect(() => {
    if (user && currentPage === "home") {
      setCurrentPage("dashboard");
    }
  }, []);

  const fetchPatients = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/patients`);
      if (!res.ok) throw new Error("Failed to fetch patient directory");
      const data = await res.json();
      setPatients(data);
    } catch (err) {
      console.error(err);
      setError("Unable to connect to Server. Make sure backend is running.");
    } finally {
      setLoading(false);
    }
  };

  // User Login (Mock authentication)
  const handleLogin = (e, name) => {
    e.preventDefault();
    if (!name.trim()) return;
    const userData = { name: name.trim() };
    setUser(userData);
    localStorage.setItem("uyir_user", JSON.stringify(userData));
    handleSetPage("dashboard");
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem("uyir_user");
    handleSetPage("home");
  };

  // Form inputs change handler
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Analyze Risk using Gemini API
  const handleAnalyzeRisk = async (e) => {
    e.preventDefault();
    setAnalyzing(true);
    setError(null);
    
    // Validation
    const { name, age, gender, village, bp, sugar } = formData;
    if (!name || !age || !gender || !village || !bp || !sugar) {
      setError("Please fill out all required clinical parameters");
      setAnalyzing(false);
      return;
    }

    try {
      const res = await fetch(`${API_URL}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      });
      
      if (!res.ok) throw new Error("Gemini AI failed to respond. Please verify your clinical parameters.");
      const analysis = await res.json();
      
      setAssessment({
        ...formData,
        ...analysis
      });
      handleSetPage("result");
    } catch (err) {
      console.error(err);
      setError(err.message || "Failed to analyze risk");
    } finally {
      setAnalyzing(false);
    }
  };

  // Save Analyzed Patient to DB
  const handleSavePatient = async () => {
    if (!assessment) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`${API_URL}/patients`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(assessment)
      });

      if (!res.ok) throw new Error("Failed to write patient file to database");
      
      setSuccessMsg("Patient record saved successfully.");
      setFormData({
        name: "",
        age: "",
        gender: "Male",
        village: "",
        bp: "",
        sugar: "",
        symptoms: ""
      });
      setAssessment(null);
      await fetchPatients();
      
      setTimeout(() => {
        setSuccessMsg(null);
        handleSetPage("list");
      }, 1500);

    } catch (err) {
      console.error(err);
      setError(err.message || "Failed to save patient record");
    } finally {
      setLoading(false);
    }
  };

  // Update Patient Status (Pending -> Follow-up -> Healthy)
  const handleUpdateStatus = async (id, newStatus) => {
    try {
      const res = await fetch(`${API_URL}/patients/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus })
      });
      if (!res.ok) throw new Error("Failed to update status");
      
      // Update local state
      setPatients(prev => prev.map(p => p._id === id ? { ...p, status: newStatus } : p));
    } catch (err) {
      console.error(err);
      setError("Could not update patient status.");
    }
  };

  // Stat Calculations for Dashboard
  const totalPatients = patients.length;
  const highRiskPatients = patients.filter(p => p.riskLevel === "High").length;
  const pendingFollowups = patients.filter(p => p.status === "Follow-up").length;
  const averageRisk = totalPatients > 0 
    ? Math.round(patients.reduce((acc, p) => acc + p.riskScore, 0) / totalPatients)
    : 0;

  // Filtered Patients List
  const filteredPatients = patients.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          p.village.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRisk = filterRisk === "All" || p.riskLevel === filterRisk;
    return matchesSearch && matchesRisk;
  });

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col bg-grid-pattern relative">
      {/* Background radial highlights */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-emerald-500/10 blur-[120px] pointer-events-none -z-10"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-teal-500/10 blur-[120px] pointer-events-none -z-10"></div>

      {/* Navigation */}
      <Navbar currentPage={currentPage} setCurrentPage={handleSetPage} user={user} />

      {/* Alert Notifications */}
      {error && (
        <div className="max-w-4xl mx-auto mt-4 px-4 w-full">
          <div className="bg-rose-950/40 border border-rose-800/80 rounded-xl p-4 flex items-center gap-3 text-rose-200 shadow-xl">
            <ShieldAlert className="h-5 w-5 text-rose-400 flex-shrink-0" />
            <div className="text-sm font-medium flex-1">{error}</div>
            <button onClick={() => setError(null)} className="text-rose-400 hover:text-rose-200 text-xs font-bold px-2 py-1">Dismiss</button>
          </div>
        </div>
      )}
      {successMsg && (
        <div className="max-w-4xl mx-auto mt-4 px-4 w-full">
          <div className="bg-emerald-950/40 border border-emerald-800/80 rounded-xl p-4 flex items-center gap-3 text-emerald-200 shadow-xl">
            <CheckCircle className="h-5 w-5 text-emerald-400 flex-shrink-0 animate-bounce" />
            <div className="text-sm font-medium flex-1">{successMsg}</div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-7xl mx-auto p-4 md:p-8">
        
        {/* PAGE 1: HOME PAGE */}
        {currentPage === "home" && (
          <div className="min-h-[80svh] flex flex-col justify-center items-center py-12 px-4">
            <div className="text-center max-w-3xl space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold uppercase tracking-wider pulse-glow">
                <Sparkles className="h-3 w-3" />
                Next Gen Clinical Decision Support
              </div>
              
              <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-white leading-none">
                Project <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-500 bg-clip-text text-transparent">UYIR</span>
              </h1>
              
              <p className="text-lg md:text-xl text-slate-400 max-w-2xl mx-auto font-medium leading-relaxed">
                Empowering rural health centers with instant cardiovascular and diabetic risk stratification using Gemini AI. Prevent clinical delays with immediate referability advice.
              </p>
              
              <div className="pt-8 max-w-md mx-auto">
                <form 
                  onSubmit={(e) => {
                    const officerName = e.target.officerName.value;
                    handleLogin(e, officerName);
                  }}
                  className="glass-panel p-6 md:p-8 rounded-3xl border-slate-800 shadow-emerald-500/5 space-y-4"
                >
                  <h2 className="text-lg font-bold text-white text-left flex items-center gap-2 mb-2">
                    <Heart className="h-5 w-5 text-emerald-400" />
                    Clinical Access Portal
                  </h2>
                  <div className="text-left">
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                      Medical Officer Name
                    </label>
                    <input
                      name="officerName"
                      type="text"
                      required
                      placeholder="e.g. Dr. Varsha"
                      defaultValue="Dr. Varsha"
                      className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors font-medium"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-3.5 px-6 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold tracking-wide transition-all duration-300 flex items-center justify-center gap-2 glow-btn"
                  >
                    Enter Portal
                    <ArrowRight className="h-4 w-4 text-slate-950" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* PAGE 2: DASHBOARD PAGE */}
        {currentPage === "dashboard" && (
          <div className="space-y-8 animate-fade-in">
            {/* Header info */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl font-extrabold text-white tracking-tight">Clinical Dashboard</h1>
                <p className="text-slate-400 text-sm font-medium mt-1">
                  Overview of patient health risks at your clinic
                </p>
              </div>
              <button
                onClick={() => handleSetPage("register")}
                className="flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-sm tracking-wide transition-all shadow-lg shadow-emerald-500/10 hover:shadow-emerald-500/20 active:scale-95"
              >
                <PlusCircle className="h-4 w-4" />
                Register New Patient
              </button>
            </div>

            {/* Stat Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard
                title="Total Patients"
                value={loading ? "..." : totalPatients}
                icon={Users}
                description="Successfully assessed & saved"
                color="default"
              />
              <StatCard
                title="High Risk Cases"
                value={loading ? "..." : highRiskPatients}
                icon={AlertTriangle}
                description="Immediate attention required"
                trend={highRiskPatients > 0 ? `${highRiskPatients} critical` : "0 critical"}
                color="rose"
              />
              <StatCard
                title="Pending Follow-ups"
                value={loading ? "..." : pendingFollowups}
                icon={Clock}
                description="Requires active follow-up"
                color="amber"
              />
              <StatCard
                title="Average Clinic Risk"
                value={loading ? "..." : `${averageRisk}%`}
                icon={Activity}
                description="Aggregate risk index"
                color="emerald"
              />
            </div>

            {/* Bottom Row - Quick List */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Recent Patients Panel */}
              <div className="lg:col-span-2 glass-panel p-6 rounded-3xl flex flex-col">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="font-extrabold text-lg text-white">Recent Clinical Assessments</h3>
                  <button 
                    onClick={() => handleSetPage("list")}
                    className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                  >
                    View All Directory
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                {loading ? (
                  <div className="flex-1 flex flex-col justify-center items-center py-12 text-slate-500">
                    <RefreshCw className="h-8 w-8 animate-spin text-emerald-400 mb-2" />
                    <span>Syncing patient index...</span>
                  </div>
                ) : patients.length === 0 ? (
                  <div className="flex-1 flex flex-col justify-center items-center py-12 text-slate-500 border border-dashed border-slate-800 rounded-2xl">
                    <Heart className="h-10 w-10 text-slate-700 mb-2" />
                    <span className="font-semibold text-sm">No registered patients yet</span>
                    <button 
                      onClick={() => handleSetPage("register")}
                      className="text-xs font-semibold text-emerald-400 hover:underline mt-2"
                    >
                      Assess first patient now
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {patients.slice(0, 4).map((patient) => (
                      <div 
                        key={patient._id} 
                        className="flex items-center justify-between p-4 bg-slate-900/40 border border-slate-800/80 rounded-2xl hover:border-slate-800 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div className={`h-10 w-10 rounded-xl flex items-center justify-center font-bold text-sm ${
                            patient.riskLevel === "High" 
                              ? "bg-rose-500/10 text-rose-400 border border-rose-500/20" 
                              : patient.riskLevel === "Medium"
                              ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                              : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                          }`}>
                            {patient.name.substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <span className="font-bold text-white block">{patient.name}</span>
                            <span className="text-xs text-slate-400 font-medium">
                              Age: {patient.age} • {patient.gender} • {patient.village}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider ${
                              patient.riskLevel === "High" 
                                ? "bg-rose-500/10 text-rose-400 border border-rose-500/20" 
                                : patient.riskLevel === "Medium"
                                ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                                : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                            }`}>
                              {patient.riskLevel} ({patient.riskScore}%)
                            </span>
                            <span className="text-[10px] block text-slate-500 mt-0.5 font-semibold uppercase">
                              {patient.status}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Quick Actions Panel */}
              <div className="glass-panel p-6 rounded-3xl flex flex-col justify-between">
                <div>
                  <h3 className="font-extrabold text-lg text-white mb-4">Quick Health Checklist</h3>
                  <div className="space-y-3.5">
                    <div className="flex gap-3 text-sm font-medium text-slate-300">
                      <CheckCircle className="h-5 w-5 text-emerald-400 flex-shrink-0" />
                      <span>Regular random sugar screening for patients over 50.</span>
                    </div>
                    <div className="flex gap-3 text-sm font-medium text-slate-300">
                      <CheckCircle className="h-5 w-5 text-emerald-400 flex-shrink-0" />
                      <span>BP tracking protocol: Refer immediately if BP &gt; 180/110.</span>
                    </div>
                    <div className="flex gap-3 text-sm font-medium text-slate-300">
                      <CheckCircle className="h-5 w-5 text-emerald-400 flex-shrink-0" />
                      <span>Ensure High Risk referrals have a signed discharge tag.</span>
                    </div>
                  </div>
                </div>

                <div className="pt-6 border-t border-slate-800/80 mt-6 text-center">
                  <div className="text-xs text-slate-500 font-semibold mb-3 uppercase tracking-wider">Signed in as:</div>
                  <div className="font-bold text-slate-200">{user?.name}</div>
                  <button 
                    onClick={handleLogout}
                    className="text-xs text-rose-400 hover:text-rose-300 hover:underline mt-2 font-bold uppercase tracking-wider"
                  >
                    Logout Clinic Account
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* PAGE 3: REGISTER PATIENT PAGE */}
        {currentPage === "register" && (
          <div className="max-w-2xl mx-auto animate-fade-in space-y-6">
            <div>
              <h1 className="text-3xl font-extrabold text-white tracking-tight">Register Patient</h1>
              <p className="text-slate-400 text-sm font-medium mt-1">
                Enter clinical measurements for instant AI risk assessment
              </p>
            </div>

            <form onSubmit={handleAnalyzeRisk} className="glass-panel p-6 md:p-8 rounded-3xl border-slate-800 shadow-emerald-500/5 space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Name */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-3.5 h-5 w-5 text-slate-500" />
                    <input
                      name="name"
                      type="text"
                      required
                      value={formData.name}
                      onChange={handleInputChange}
                      placeholder="e.g. Lakshmi"
                      className="w-full pl-11 pr-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors font-medium text-sm"
                    />
                  </div>
                </div>

                {/* Age */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Age <span className="text-rose-500">*</span>
                  </label>
                  <input
                    name="age"
                    type="number"
                    required
                    min="1"
                    max="120"
                    value={formData.age}
                    onChange={handleInputChange}
                    placeholder="e.g. 65"
                    className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors font-medium text-sm"
                  />
                </div>

                {/* Gender */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Gender <span className="text-rose-500">*</span>
                  </label>
                  <select
                    name="gender"
                    required
                    value={formData.gender}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors font-medium text-sm"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                {/* Village */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Village / Town <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <MapPin className="absolute left-3.5 top-3.5 h-5 w-5 text-slate-500" />
                    <input
                      name="village"
                      type="text"
                      required
                      value={formData.village}
                      onChange={handleInputChange}
                      placeholder="e.g. Melur"
                      className="w-full pl-11 pr-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors font-medium text-sm"
                    />
                  </div>
                </div>

                {/* BP */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">
                      Blood Pressure (BP) <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[10px] text-slate-500 font-semibold">Systolic/Diastolic</span>
                  </div>
                  <div className="relative">
                    <Activity className="absolute left-3.5 top-3.5 h-5 w-5 text-slate-500" />
                    <input
                      name="bp"
                      type="text"
                      required
                      value={formData.bp}
                      onChange={handleInputChange}
                      placeholder="e.g. 180/110"
                      className="w-full pl-11 pr-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors font-medium text-sm"
                    />
                  </div>
                </div>

                {/* Sugar */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">
                      Sugar Level <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[10px] text-slate-500 font-semibold">mg/dL</span>
                  </div>
                  <input
                    name="sugar"
                    type="number"
                    required
                    min="20"
                    max="600"
                    value={formData.sugar}
                    onChange={handleInputChange}
                    placeholder="e.g. 280"
                    className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors font-medium text-sm"
                  />
                </div>
              </div>

              {/* Symptoms */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Symptoms
                </label>
                <textarea
                  name="symptoms"
                  rows="3"
                  value={formData.symptoms}
                  onChange={handleInputChange}
                  placeholder="e.g. Chest Pain, Shortness of breath, fatigue..."
                  className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors font-medium text-sm resize-none"
                ></textarea>
              </div>

              <div className="pt-4 flex gap-4">
                <button
                  type="button"
                  onClick={() => handleSetPage("dashboard")}
                  className="flex-1 py-3 px-6 rounded-xl border border-slate-800 hover:bg-slate-900/60 text-slate-300 font-bold text-sm tracking-wide transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={analyzing}
                  className="flex-1 py-3 px-6 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-sm tracking-wide transition-all flex items-center justify-center gap-2 glow-btn disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {analyzing ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin text-slate-950" />
                      Analyzing Risk...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 text-slate-950" />
                      Analyze Risk
                    </>
                  )}
                </button>
              </div>

            </form>
          </div>
        )}

        {/* PAGE 4: AI RISK RESULT PAGE */}
        {currentPage === "result" && assessment && (
          <div className="max-w-2xl mx-auto animate-fade-in space-y-6">
            <div>
              <h1 className="text-3xl font-extrabold text-white tracking-tight">AI Risk Assessment</h1>
              <p className="text-slate-400 text-sm font-medium mt-1">
                Diagnostic summary created by Gemini AI
              </p>
            </div>

            <div className="glass-panel p-6 md:p-8 rounded-3xl border-slate-800/80 shadow-emerald-500/5 space-y-6">
              
              {/* Patient Basic Header Info */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-slate-800/80 gap-4">
                <div>
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-widest block">Patient File</span>
                  <h2 className="text-2xl font-extrabold text-white mt-1">{assessment.name}</h2>
                  <p className="text-sm font-semibold text-slate-400 mt-0.5">
                    Age: {assessment.age} • {assessment.gender} • Village: {assessment.village}
                  </p>
                </div>
                <div className="flex gap-4 text-xs font-semibold bg-slate-950 px-4 py-2.5 rounded-xl border border-slate-900">
                  <div>
                    <span className="text-slate-500 block uppercase">BP</span>
                    <span className="text-slate-300 font-bold">{assessment.bp}</span>
                  </div>
                  <div className="border-l border-slate-800"></div>
                  <div>
                    <span className="text-slate-500 block uppercase">Sugar</span>
                    <span className="text-slate-300 font-bold">{assessment.sugar} mg/dL</span>
                  </div>
                </div>
              </div>

              {/* Assessment Panel Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
                
                {/* Risk Level Badge */}
                <div className="flex flex-col items-center justify-center p-6 bg-slate-950 rounded-2xl border border-slate-900 text-center space-y-3">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Patient Risk</span>
                  <div className={`flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-extrabold tracking-wider border uppercase ${
                    assessment.riskLevel === "High" 
                      ? "bg-rose-500/10 text-rose-400 border-rose-500/30" 
                      : assessment.riskLevel === "Medium"
                      ? "bg-amber-500/10 text-amber-400 border-amber-500/30"
                      : "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                  }`}>
                    <span className="h-2 w-2 rounded-full bg-current animate-ping"></span>
                    {assessment.riskLevel} RISK
                  </div>
                </div>

                {/* Score Indicator */}
                <div className="flex flex-col items-center justify-center p-6 bg-slate-950 rounded-2xl border border-slate-900 text-center space-y-1">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Risk Score</span>
                  <span className={`text-4xl font-extrabold tracking-tighter ${
                    assessment.riskLevel === "High" 
                      ? "text-rose-400" 
                      : assessment.riskLevel === "Medium"
                      ? "text-amber-400"
                      : "text-emerald-400"
                  }`}>
                    {assessment.riskScore}%
                  </span>
                  
                  {/* Custom progress slider */}
                  <div className="w-full bg-slate-900 rounded-full h-1.5 mt-2">
                    <div 
                      className={`h-1.5 rounded-full ${
                        assessment.riskLevel === "High" 
                          ? "bg-rose-500" 
                          : assessment.riskLevel === "Medium"
                          ? "bg-amber-500"
                          : "bg-emerald-500"
                      }`} 
                      style={{ width: `${assessment.riskScore}%` }}
                    ></div>
                  </div>
                </div>

              </div>

              {/* Reasons list */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Clinical Reasons:</h4>
                <div className="p-4 bg-slate-950 rounded-2xl border border-slate-900/60 space-y-2">
                  {assessment.reasons && assessment.reasons.length > 0 ? (
                    <ul className="space-y-2.5">
                      {assessment.reasons.map((reason, idx) => (
                        <li key={idx} className="text-sm font-semibold text-slate-300 flex items-start gap-2">
                          <span className="text-emerald-400 mt-1">•</span>
                          <span>{reason}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm font-semibold text-slate-500 italic">No specific risk triggers found.</p>
                  )}
                </div>
              </div>

              {/* Recommendation Panel */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Referral & Action Plan:</h4>
                <div className="p-5 bg-emerald-500/5 rounded-2xl border border-emerald-500/20">
                  <p className="text-sm font-bold text-emerald-300 leading-relaxed">
                    {assessment.recommendation}
                  </p>
                </div>
              </div>

              {/* Call to Actions */}
              <div className="pt-4 flex flex-col sm:flex-row gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setAssessment(null);
                    handleSetPage("register");
                  }}
                  className="flex-1 py-3.5 px-6 rounded-xl border border-slate-800 hover:bg-slate-900/60 text-slate-300 font-bold text-sm tracking-wide transition-colors"
                >
                  Discard & Re-enter
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleSavePatient}
                  className="flex-1 py-3.5 px-6 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-sm tracking-wide transition-all flex items-center justify-center gap-2 glow-btn disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin text-slate-950" />
                      Saving to Database...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="h-4 w-4 text-slate-950" />
                      Save to Database
                    </>
                  )}
                </button>
              </div>

            </div>
          </div>
        )}

        {/* PAGE 5: PATIENT LIST PAGE */}
        {currentPage === "list" && (
          <div className="space-y-8 animate-fade-in">
            
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl font-extrabold text-white tracking-tight">Patient Directory</h1>
                <p className="text-slate-400 text-sm font-medium mt-1">
                  Directory database of all assessed patient records
                </p>
              </div>
              <button
                onClick={() => handleSetPage("register")}
                className="flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-sm tracking-wide transition-all"
              >
                <PlusCircle className="h-4 w-4" />
                Register New Patient
              </button>
            </div>

            {/* Filter controls */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Search input */}
              <div className="sm:col-span-2 relative">
                <Search className="absolute left-3.5 top-3.5 h-5 w-5 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search by patient name or village..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 rounded-xl bg-slate-900/50 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 transition-colors font-medium text-sm"
                />
              </div>

              {/* Select filter */}
              <select
                value={filterRisk}
                onChange={(e) => setFilterRisk(e.target.value)}
                className="px-4 py-3 rounded-xl bg-slate-900/50 border border-slate-800 text-white focus:outline-none focus:border-emerald-500 transition-colors font-medium text-sm"
              >
                <option value="All">All Risks</option>
                <option value="High">High Risk</option>
                <option value="Medium">Medium Risk</option>
                <option value="Low">Low Risk</option>
              </select>
            </div>

            {/* Patients Table Panel */}
            <div className="glass-panel rounded-3xl overflow-hidden">
              {loading ? (
                <div className="flex flex-col justify-center items-center py-20 text-slate-500">
                  <RefreshCw className="h-10 w-10 animate-spin text-emerald-400 mb-2" />
                  <span className="font-semibold text-sm">Syncing record directory...</span>
                </div>
              ) : filteredPatients.length === 0 ? (
                <div className="flex flex-col justify-center items-center py-20 text-slate-500 text-center px-4">
                  <Heart className="h-12 w-12 text-slate-800 mb-3" />
                  <span className="font-bold text-base text-slate-300">No records found</span>
                  <p className="text-xs text-slate-500 max-w-xs mt-1">
                    Try adjusting your search terms or register a patient if directory is empty.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 bg-slate-900/30">
                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider">Patient Info</th>
                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider">Clinical Vitals</th>
                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider">Village</th>
                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider">Risk Level</th>
                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider">Follow-up Status</th>
                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider">Assessment Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {filteredPatients.map((patient) => (
                        <tr key={patient._id} className="hover:bg-slate-900/20 transition-colors">
                          {/* Info */}
                          <td className="py-4 px-6">
                            <div className="font-bold text-slate-200">{patient.name}</div>
                            <div className="text-xs text-slate-400">
                              Age: {patient.age} • {patient.gender}
                            </div>
                          </td>
                          
                          {/* Vitals */}
                          <td className="py-4 px-6">
                            <div className="text-xs font-semibold text-slate-300">BP: <span className="font-bold text-slate-100">{patient.bp}</span></div>
                            <div className="text-xs font-semibold text-slate-300">Sugar: <span className="font-bold text-slate-100">{patient.sugar} mg/dL</span></div>
                          </td>

                          {/* Village */}
                          <td className="py-4 px-6 text-sm font-semibold text-slate-300">
                            {patient.village}
                          </td>

                          {/* Risk */}
                          <td className="py-4 px-6">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              patient.riskLevel === "High" 
                                ? "bg-rose-500/10 text-rose-400 border border-rose-500/20" 
                                : patient.riskLevel === "Medium"
                                ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                                : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                            }`}>
                              <span className="h-1.5 w-1.5 rounded-full bg-current"></span>
                              {patient.riskLevel} ({patient.riskScore}%)
                            </span>
                          </td>

                          {/* Interactive Status dropdown */}
                          <td className="py-4 px-6">
                            <select
                              value={patient.status}
                              onChange={(e) => handleUpdateStatus(patient._id, e.target.value)}
                              className={`text-[11px] font-bold uppercase tracking-wider rounded-lg px-2.5 py-1 border bg-slate-950 focus:outline-none focus:ring-1 focus:ring-emerald-500 ${
                                patient.status === "Pending"
                                  ? "text-rose-400 border-rose-900/50"
                                  : patient.status === "Follow-up"
                                  ? "text-amber-400 border-amber-900/50"
                                  : "text-emerald-400 border-emerald-900/50"
                              }`}
                            >
                              <option value="Pending">Pending</option>
                              <option value="Follow-up">Follow-up</option>
                              <option value="Healthy">Healthy</option>
                            </select>
                          </td>

                          {/* Date */}
                          <td className="py-4 px-6 text-xs text-slate-500 font-semibold uppercase">
                            {new Date(patient.createdAt).toLocaleDateString(undefined, {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit"
                            })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="py-6 border-t border-slate-900 text-center text-xs font-semibold text-slate-600 uppercase tracking-widest bg-slate-950/80">
        UYIR Risk Assessment System • AI Powered by Gemini
      </footer>
    </div>
  );
}
