"use client";

import { useState, useEffect } from "react";
import { Search, Users, Filter } from "lucide-react";
import api from "@/lib/api";
import PatientCard from "./PatientCard";

interface Patient {
  _id: string;
  user: {
    _id: string;
    displayName: string;
    avatar?: string;
    currentRiskLevel?: string;
    wellnessScore?: number;
  };
  sessionCount: number;
  totalSpent: number;
  lastSession: string;
  lastBookingId?: string;
}

export default function PatientList() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [total, setTotal] = useState(0);

  useEffect(() => {
    loadPatients();
  }, [search, statusFilter]);

  const loadPatients = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.append("search", search);
      if (statusFilter !== "all") params.append("status", statusFilter);

      const res = await api.get(`/doctor/patients?${params.toString()}`);
      setPatients(res.data.data?.patients || []);
      setTotal(res.data.data?.total || 0);
    } catch (error) {
      console.error("Failed to load patients:", error);
    } finally {
      setLoading(false);
    }
  };

  // Calculate stats
  const activePatients = patients.filter((p) => {
    const daysSince = Math.floor(
      (Date.now() - new Date(p.lastSession).getTime()) / (1000 * 60 * 60 * 24)
    );
    return daysSince <= 30;
  }).length;

  const highRiskPatients = patients.filter(
    (p) => p.user?.currentRiskLevel === "high" || p.user?.currentRiskLevel === "critical"
  ).length;

  return (
    <div className="space-y-4">
      {/* Header Stats */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="card p-4">
          <div className="flex items-center gap-2 mb-1">
            <Users className="h-4 w-4 text-teal-600" />
            <p className="text-xs text-slate-500" style={{ fontWeight: 500 }}>
              Total Patients
            </p>
          </div>
          <p className="text-2xl text-slate-900" style={{ fontWeight: 900 }}>
            {total}
          </p>
        </div>

        <div className="card p-4">
          <div className="flex items-center gap-2 mb-1">
            <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <p className="text-xs text-slate-500" style={{ fontWeight: 500 }}>
              Active (30d)
            </p>
          </div>
          <p className="text-2xl text-emerald-600" style={{ fontWeight: 900 }}>
            {activePatients}
          </p>
        </div>

        <div className="card p-4">
          <div className="flex items-center gap-2 mb-1">
            <div className="h-2 w-2 rounded-full bg-red-500" />
            <p className="text-xs text-slate-500" style={{ fontWeight: 500 }}>
              High Risk
            </p>
          </div>
          <p className="text-2xl text-red-600" style={{ fontWeight: 900 }}>
            {highRiskPatients}
          </p>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="card p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name..."
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm outline-none focus:border-teal-500 focus:bg-white transition-colors"
            />
          </div>

          {/* Status Filter */}
          <div className="flex gap-2">
            {(["all", "active", "inactive"] as const).map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`rounded-lg px-4 py-2 text-xs capitalize transition-all ${
                  statusFilter === status
                    ? "bg-teal-600 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                }`}
                style={{ fontWeight: statusFilter === status ? 700 : 500 }}
              >
                {status}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Patient Grid */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="card h-64 animate-pulse bg-slate-100" />
          ))}
        </div>
      ) : patients.length === 0 ? (
        <div className="card p-12 text-center">
          <Users className="h-12 w-12 text-slate-200 mx-auto mb-3" />
          <p className="text-sm text-slate-400">
            {search || statusFilter !== "all"
              ? "No patients found matching your filters"
              : "No patients yet"}
          </p>
          {(search || statusFilter !== "all") && (
            <button
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
              }}
              className="mt-3 text-xs text-teal-600 hover:text-teal-700"
              style={{ fontWeight: 600 }}
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {patients.map((patient) => (
              <PatientCard key={patient._id} patient={patient} />
            ))}
          </div>

          {/* Results Count */}
          <div className="text-center">
            <p className="text-xs text-slate-400">
              Showing {patients.length} of {total} patient{total !== 1 ? "s" : ""}
            </p>
          </div>
        </>
      )}
    </div>
  );
}
