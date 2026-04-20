"use client";

import { useState, useEffect } from "react";
import { 
  Brain, 
  TrendingUp, 
  TrendingDown, 
  Minus,
  Lightbulb,
  Target,
  AlertTriangle,
  Shield,
  Calendar,
  BarChart3,
  Loader2
} from "lucide-react";
import api from "@/lib/api";

interface MoodInsight {
  insights: string[];
  patterns: Array<{
    type: string;
    description: string;
    severity: string;
    day?: string;
    averageScore?: number;
    correlation?: number;
    streakLength?: number;
  }>;
  recommendations: string[];
  moodTrend: 'improving' | 'declining' | 'stable' | 'insufficient_data';
  averageScore: number;
  totalEntries: number;
  weeklyComparison: {
    recent: number;
    previous: number;
  };
}

interface MoodPrediction {
  predictions: Array<{
    period: string;
    prediction: string;
    confidence: number;
    description: string;
  }>;
  confidence: number;
  riskFactors: string[];
  protectiveFactors: string[];
}

export default function MoodInsights() {
  const [insights, setInsights] = useState<MoodInsight | null>(null);
  const [predictions, setPredictions] = useState<MoodPrediction | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<'insights' | 'predictions'>('insights');

  useEffect(() => {
    loadInsights();
    loadPredictions();
  }, []);

  const loadInsights = async () => {
    try {
      const res = await api.get('/mood/insights');
      if (res.data.success) {
        setInsights(res.data.data);
      }
    } catch (err: any) {
      setError('Failed to load mood insights');
    }
  };

  const loadPredictions = async () => {
    try {
      const res = await api.get('/mood/predictions');
      if (res.data.success) {
        setPredictions(res.data.data);
      }
    } catch (err: any) {
      setError('Failed to load mood predictions');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="ml-3 text-slate-600">Loading mood insights...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
        <div className="flex items-center gap-3">
          <AlertTriangle className="h-6 w-6 text-red-500" />
          <p className="text-red-700">{error}</p>
        </div>
      </div>
    );
  }

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'improving': return <TrendingUp className="h-5 w-5 text-emerald-600" />;
      case 'declining': return <TrendingDown className="h-5 w-5 text-red-600" />;
      default: return <Minus className="h-5 w-5 text-slate-600" />;
    }
  };

  const getTrendColor = (trend: string) => {
    switch (trend) {
      case 'improving': return 'text-emerald-600 bg-emerald-50 border-emerald-200';
      case 'declining': return 'text-red-600 bg-red-50 border-red-200';
      default: return 'text-slate-600 bg-slate-50 border-slate-200';
    }
  };

  const getPatternSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high': return 'text-red-600 bg-red-50 border-red-200';
      case 'medium': return 'text-amber-600 bg-amber-50 border-amber-200';
      case 'positive': return 'text-emerald-600 bg-emerald-50 border-emerald-200';
      default: return 'text-slate-600 bg-slate-50 border-slate-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Tab Navigation */}
      <div className="flex rounded-2xl border border-slate-200 bg-slate-50 p-1">
        <button
          onClick={() => setActiveTab('insights')}
          className={`flex-1 rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
            activeTab === 'insights'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Brain className="mr-2 inline h-4 w-4" />
          Insights & Patterns
        </button>
        <button
          onClick={() => setActiveTab('predictions')}
          className={`flex-1 rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
            activeTab === 'predictions'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <BarChart3 className="mr-2 inline h-4 w-4" />
          Predictions
        </button>
      </div>

      {activeTab === 'insights' && insights && (
        <div className="space-y-6">
          {/* Overall Trend */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">Mood Overview</h3>
              <div className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-sm font-semibold ${getTrendColor(insights.moodTrend)}`}>
                {getTrendIcon(insights.moodTrend)}
                {insights.moodTrend === 'insufficient_data' ? 'Need More Data' : insights.moodTrend}
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-slate-900">{insights.averageScore}/10</div>
                <div className="text-sm text-slate-600">Average Score</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-slate-900">{insights.totalEntries}</div>
                <div className="text-sm text-slate-600">Total Entries</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-slate-900">
                  {insights.weeklyComparison.recent > 0 ? `${insights.weeklyComparison.recent}/10` : 'N/A'}
                </div>
                <div className="text-sm text-slate-600">This Week</div>
              </div>
            </div>
          </div>

          {/* Key Insights */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <Lightbulb className="h-6 w-6 text-amber-600" />
              <h3 className="text-lg font-bold text-slate-900">Key Insights</h3>
            </div>
            
            {insights.insights.length > 0 ? (
              <div className="space-y-3">
                {insights.insights.map((insight, index) => (
                  <div key={index} className="flex items-start gap-3 p-3 bg-amber-50 rounded-xl border border-amber-200">
                    <div className="h-2 w-2 rounded-full bg-amber-500 mt-2 shrink-0" />
                    <p className="text-sm text-slate-700 leading-relaxed">{insight}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-600">Keep tracking your mood to discover personalized insights!</p>
            )}
          </div>

          {/* Patterns Detected */}
          {insights.patterns.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-4">
                <Calendar className="h-6 w-6 text-blue-600" />
                <h3 className="text-lg font-bold text-slate-900">Patterns Detected</h3>
              </div>
              
              <div className="space-y-3">
                {insights.patterns.map((pattern, index) => (
                  <div key={index} className={`p-4 rounded-xl border ${getPatternSeverityColor(pattern.severity)}`}>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="font-semibold text-sm mb-1">{pattern.description}</p>
                        <div className="flex items-center gap-4 text-xs">
                          <span className="capitalize">{pattern.type.replace('_', ' ')}</span>
                          {pattern.averageScore && (
                            <span>Avg Score: {pattern.averageScore}/10</span>
                          )}
                          {pattern.correlation && (
                            <span>Correlation: {Math.abs(pattern.correlation * 100).toFixed(0)}%</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recommendations */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <Target className="h-6 w-6 text-emerald-600" />
              <h3 className="text-lg font-bold text-slate-900">Recommendations</h3>
            </div>
            
            <div className="space-y-3">
              {insights.recommendations.map((recommendation, index) => (
                <div key={index} className="flex items-start gap-3 p-3 bg-emerald-50 rounded-xl border border-emerald-200">
                  <Target className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                  <p className="text-sm text-slate-700 leading-relaxed">{recommendation}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'predictions' && predictions && (
        <div className="space-y-6">
          {/* Predictions */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <BarChart3 className="h-6 w-6 text-purple-600" />
              <h3 className="text-lg font-bold text-slate-900">Mood Predictions</h3>
            </div>
            
            {predictions.predictions.length > 0 ? (
              <div className="space-y-4">
                {predictions.predictions.map((prediction, index) => (
                  <div key={index} className="p-4 bg-purple-50 rounded-xl border border-purple-200">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-semibold text-purple-900 capitalize">
                        {prediction.period.replace('_', ' ')}
                      </span>
                      <span className="text-xs text-purple-600">
                        {Math.round(prediction.confidence * 100)}% confidence
                      </span>
                    </div>
                    <p className="text-sm text-slate-700">{prediction.description}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-600">{predictions.confidence === 0 ? 'Need more mood data for predictions' : 'No specific predictions at this time'}</p>
            )}
          </div>

          {/* Risk & Protective Factors */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Risk Factors */}
            <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
              <div className="flex items-center gap-3 mb-4">
                <AlertTriangle className="h-6 w-6 text-red-600" />
                <h3 className="text-lg font-bold text-red-900">Risk Factors</h3>
              </div>
              
              {predictions.riskFactors.length > 0 ? (
                <div className="space-y-2">
                  {predictions.riskFactors.map((factor, index) => (
                    <div key={index} className="flex items-start gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-red-500 mt-2 shrink-0" />
                      <p className="text-sm text-red-800">{factor}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-red-700">No significant risk factors identified</p>
              )}
            </div>

            {/* Protective Factors */}
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
              <div className="flex items-center gap-3 mb-4">
                <Shield className="h-6 w-6 text-emerald-600" />
                <h3 className="text-lg font-bold text-emerald-900">Protective Factors</h3>
              </div>
              
              {predictions.protectiveFactors.length > 0 ? (
                <div className="space-y-2">
                  {predictions.protectiveFactors.map((factor, index) => (
                    <div key={index} className="flex items-start gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 mt-2 shrink-0" />
                      <p className="text-sm text-emerald-800">{factor}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-emerald-700">Keep tracking to identify your protective factors</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}