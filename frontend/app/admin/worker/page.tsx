'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Activity,
  AlertCircle,
  CheckCircle,
  Clock,
  RefreshCw,
  Trash2,
  XCircle,
  TrendingUp,
  Server,
  Zap,
} from 'lucide-react';

// Use the configured API URL — avoids relative-URL issues when frontend and backend
// are on different domains in production (e.g., Vercel + Railway).
const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

interface WorkerStatus {
  worker: {
    alive: boolean;
    lastHeartbeat: string | null;
    uptime: number | null;
  };
  jobs: Record<string, string | null>;
}

interface QueueStats {
  [queueName: string]: {
    waiting: number;
    active: number;
    completed: number;
    failed: number;
  };
}

interface Job {
  id: string;
  name: string;
  data: any;
  progress: number;
  attemptsMade: number;
  timestamp: number;
  processedOn?: number;
  finishedOn?: number;
  failedReason?: string;
}

export default function WorkerDashboard() {
  const router = useRouter();
  const [workerStatus, setWorkerStatus] = useState<WorkerStatus | null>(null);
  const [queueStats, setQueueStats] = useState<QueueStats | null>(null);
  const [selectedQueue, setSelectedQueue] = useState<string>('email');
  const [jobs, setJobs] = useState<Job[]>([]);
  const [jobStatus, setJobStatus] = useState<'failed' | 'completed' | 'active' | 'waiting'>('failed');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Fetch worker status
  const fetchWorkerStatus = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE}/admin/worker/status`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401 || res.status === 403) {
        router.push('/admin');
        return;
      }

      if (!res.ok) throw new Error('Failed to fetch worker status');

      const data = await res.json();
      setWorkerStatus(data.data);
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Fetch queue statistics
  const fetchQueueStats = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE}/admin/worker/queues`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) throw new Error('Failed to fetch queue stats');

      const data = await res.json();
      setQueueStats(data.data);
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Fetch jobs for selected queue
  const fetchJobs = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE}/admin/worker/jobs/${selectedQueue}?status=${jobStatus}&limit=50`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) throw new Error('Failed to fetch jobs');

      const data = await res.json();
      setJobs(data.data.jobs || []);
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Retry failed job
  const retryJob = async (jobId: string) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE}/admin/worker/jobs/${selectedQueue}/${jobId}/retry`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) throw new Error('Failed to retry job');

      alert('Job retry initiated');
      fetchJobs();
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  };

  // Remove job
  const removeJob = async (jobId: string) => {
    if (!confirm('Are you sure you want to remove this job?')) return;

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE}/admin/worker/jobs/${selectedQueue}/${jobId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) throw new Error('Failed to remove job');

      alert('Job removed');
      fetchJobs();
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  };

  // Initial load
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchWorkerStatus(), fetchQueueStats()]);
      setLoading(false);
    };
    loadData();
  }, []);

  // Load jobs when queue or status changes
  useEffect(() => {
    if (!loading) {
      fetchJobs();
    }
  }, [selectedQueue, jobStatus, loading]);

  // Auto-refresh every 30 seconds
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      fetchWorkerStatus();
      fetchQueueStats();
      fetchJobs();
    }, 30000);

    return () => clearInterval(interval);
  }, [autoRefresh, selectedQueue, jobStatus]);

  // Manual refresh
  const handleRefresh = () => {
    fetchWorkerStatus();
    fetchQueueStats();
    fetchJobs();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading worker dashboard...</p>
        </div>
      </div>
    );
  }

  const workerAlive = workerStatus?.worker.alive || false;
  const queueNames = queueStats ? Object.keys(queueStats) : [];

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Worker Dashboard</h1>
              <p className="mt-2 text-gray-600">Monitor background job processing and queue health</p>
            </div>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 text-sm text-gray-600">
                <input
                  type="checkbox"
                  checked={autoRefresh}
                  onChange={(e) => setAutoRefresh(e.target.checked)}
                  className="rounded border-gray-300"
                />
                Auto-refresh (30s)
              </label>
              <button
                onClick={handleRefresh}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition"
              >
                <RefreshCw className="w-4 h-4" />
                Refresh
              </button>
            </div>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-red-900">Error</h3>
              <p className="text-sm text-red-700">{error}</p>
            </div>
          </div>
        )}

        {/* Worker Status Card */}
        <div className="mb-8 bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
              <Server className="w-5 h-5" />
              Worker Status
            </h2>
            <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium ${
              workerAlive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
            }`}>
              {workerAlive ? (
                <>
                  <CheckCircle className="w-4 h-4" />
                  Healthy
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4" />
                  Down
                </>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <p className="text-sm text-gray-600 mb-1">Last Heartbeat</p>
              <p className="text-lg font-semibold text-gray-900">
                {workerStatus?.worker.lastHeartbeat
                  ? new Date(workerStatus.worker.lastHeartbeat).toLocaleString()
                  : 'Never'}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Uptime</p>
              <p className="text-lg font-semibold text-gray-900">
                {workerStatus?.worker.uptime
                  ? `${Math.floor(workerStatus.worker.uptime / 3600)}h ${Math.floor((workerStatus.worker.uptime % 3600) / 60)}m`
                  : 'N/A'}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Status</p>
              <p className="text-lg font-semibold text-gray-900">
                {workerAlive ? 'Processing Jobs' : 'Offline'}
              </p>
            </div>
          </div>
        </div>

        {/* Queue Statistics */}
        <div className="mb-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {queueNames.map((queueName) => {
            const stats = queueStats![queueName];
            const total = stats.waiting + stats.active + stats.completed + stats.failed;
            const failureRate = total > 0 ? (stats.failed / total) * 100 : 0;

            return (
              <div
                key={queueName}
                className={`bg-white rounded-xl shadow-sm border-2 p-6 cursor-pointer transition ${
                  selectedQueue === queueName
                    ? 'border-brand-500 shadow-md'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
                onClick={() => setSelectedQueue(queueName)}
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 capitalize">{queueName}</h3>
                  <Zap className="w-5 h-5 text-brand-600" />
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Waiting</span>
                    <span className="text-sm font-semibold text-yellow-600">{stats.waiting}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Active</span>
                    <span className="text-sm font-semibold text-blue-600">{stats.active}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Completed</span>
                    <span className="text-sm font-semibold text-green-600">{stats.completed}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Failed</span>
                    <span className="text-sm font-semibold text-red-600">{stats.failed}</span>
                  </div>
                </div>

                {failureRate > 5 && (
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <p className="text-xs text-red-600 font-medium">
                      ⚠️ High failure rate: {failureRate.toFixed(1)}%
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Jobs List */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-gray-900 capitalize">
              {selectedQueue} Queue Jobs
            </h2>
            <div className="flex items-center gap-2">
              {(['failed', 'completed', 'active', 'waiting'] as const).map((status) => (
                <button
                  key={status}
                  onClick={() => setJobStatus(status)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                    jobStatus === status
                      ? 'bg-brand-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {jobs.length === 0 ? (
            <div className="text-center py-12">
              <Activity className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No {jobStatus} jobs found</p>
            </div>
          ) : (
            <div className="space-y-4">
              {jobs.map((job) => (
                <div
                  key={job.id}
                  className="border border-gray-200 rounded-lg p-4 hover:border-gray-300 transition"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-semibold text-gray-900">{job.name}</h3>
                        <span className="text-xs text-gray-500">ID: {job.id}</span>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-gray-600">
                        <span className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          {new Date(job.timestamp).toLocaleString()}
                        </span>
                        <span>Attempts: {job.attemptsMade}</span>
                        {job.progress > 0 && <span>Progress: {job.progress}%</span>}
                      </div>
                    </div>
                    {jobStatus === 'failed' && (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => retryJob(job.id)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                          title="Retry job"
                        >
                          <RefreshCw className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => removeJob(job.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                          title="Remove job"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  {job.failedReason && (
                    <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                      <p className="text-sm text-red-800 font-medium mb-1">Error:</p>
                      <p className="text-sm text-red-700">{job.failedReason}</p>
                    </div>
                  )}

                  {job.data && (
                    <details className="mt-3">
                      <summary className="text-sm text-gray-600 cursor-pointer hover:text-gray-900">
                        View job data
                      </summary>
                      <pre className="mt-2 p-3 bg-gray-50 rounded-lg text-xs overflow-x-auto">
                        {JSON.stringify(job.data, null, 2)}
                      </pre>
                    </details>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
