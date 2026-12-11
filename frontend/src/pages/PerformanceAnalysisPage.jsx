import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3,
  RefreshCw,
  Sparkles,
  Flame,
  AlertTriangle,
  BookMarked,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { analyticsService } from '../services/analyticsService';
import { useToast } from '../hooks/useToast';
import { PageSkeleton } from '../components/Skeleton';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';

export default function PerformanceAnalysisPage() {
  const [perf, setPerf] = useState(null);
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    Promise.all([analyticsService.getPerformance(), analyticsService.getWeakTopics()])
      .then(([perfRes, weakRes]) => {
        if (!active) return;
        setPerf(perfRes);
        setPlan(weakRes);
      })
      .catch((err) => toast.error(err.message))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [toast]);

  const handleRefreshPlan = async () => {
    setRefreshing(true);
    try {
      const updated = await analyticsService.regenerateRevisionPlan();
      setPlan(updated);
      toast.success('AI revision plan updated.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRefreshing(false);
    }
  };

  if (loading) return <PageSkeleton />;

  const hasAttempts = (perf?.performanceOverTime?.length || 0) > 0;

  return (
    <div className="stack-lg">
      <div className="flex-between">
        <div>
          <h1 style={{ fontSize: '1.6rem' }}>Performance Analysis & Smart Revision</h1>
          <p className="text-muted text-sm">
            Analyze score progression, topic accuracy, and AI-recommended chapters for revision.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={handleRefreshPlan}
          disabled={refreshing}
        >
          <RefreshCw size={16} />
          {refreshing ? 'Refreshing Plan...' : 'Refresh AI Revision Plan'}
        </button>
      </div>

      {!hasAttempts ? (
        <EmptyState
          icon={BarChart3}
          title="No performance data yet"
          description="Complete at least one quiz to generate performance graphs, weak topic diagnostics, and your personalized AI revision plan."
          action={
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => navigate('/generate-quiz')}
            >
              Take Your First Quiz
            </button>
          }
        />
      ) : (
        <>
          <div className="grid-2">
            <div className="card stack-md">
              <h3 className="card-title">Quiz Performance Over Time</h3>
              <div style={{ width: '100%', height: 270 }}>
                <ResponsiveContainer>
                  <LineChart data={perf.performanceOverTime}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="attemptNumber" stroke="#94a3b8" fontSize={12} />
                    <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        background: '#111833',
                        border: '1px solid rgba(139,92,246,0.4)',
                        borderRadius: 10,
                      }}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="percentage"
                      name="Score %"
                      stroke="#8b5cf6"
                      strokeWidth={2.5}
                    />
                    <Line
                      type="monotone"
                      dataKey="accuracy"
                      name="Accuracy %"
                      stroke="#22d3ee"
                      strokeWidth={2}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card stack-md">
              <h3 className="card-title">Topic-Wise Accuracy</h3>
              <div style={{ width: '100%', height: 270 }}>
                <ResponsiveContainer>
                  <BarChart data={perf.topicWiseAccuracy}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="topic" stroke="#94a3b8" fontSize={12} />
                    <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        background: '#111833',
                        border: '1px solid rgba(139,92,246,0.4)',
                        borderRadius: 10,
                      }}
                    />
                    <Bar dataKey="accuracy" name="Accuracy %" fill="#10b981" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="grid-2">
            <div className="card stack-md">
              <div className="flex-row">
                <Flame size={18} color="#10b981" />
                <h3 className="card-title">Strong Topics</h3>
              </div>
              {(perf.strongTopics || []).length === 0 ? (
                <p className="text-sm text-muted">Keep practicing to build strong topics (≥ 65%).</p>
              ) : (
                perf.strongTopics.map((t) => (
                  <div key={t.topic} className="flex-between text-sm">
                    <span>{t.topic}</span>
                    <span className="badge badge-success">
                      {t.accuracy}% ({t.correct}/{t.total})
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="card stack-md">
              <div className="flex-between">
                <div className="flex-row">
                  <AlertTriangle size={18} color="#f59e0b" />
                  <h3 className="card-title">Weak Topics</h3>
                </div>
                {perf.weakTopics?.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() =>
                      navigate(
                        `/generate-quiz?topics=${encodeURIComponent(
                          perf.weakTopics.map((w) => w.topic).join(',')
                        )}`
                      )
                    }
                  >
                    <Sparkles size={14} /> Quiz Weak Topics
                  </button>
                )}
              </div>

              {(perf.weakTopics || []).length === 0 ? (
                <p className="text-sm text-muted">No weak topics currently flagged!</p>
              ) : (
                perf.weakTopics.map((t) => (
                  <div key={t.topic} className="flex-between text-sm">
                    <span>{t.topic}</span>
                    <span className="badge badge-warning">
                      {t.accuracy}% ({t.correct}/{t.total})
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          {perf.scoreComparison?.length > 0 && (
            <div className="card stack-md">
              <h3 className="card-title">Score Comparison Across Retakes</h3>
              <div style={{ width: '100%', height: 240 }}>
                <ResponsiveContainer>
                  <BarChart data={perf.scoreComparison}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="quizTitle" stroke="#94a3b8" fontSize={12} />
                    <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        background: '#111833',
                        border: '1px solid rgba(139,92,246,0.4)',
                        borderRadius: 10,
                      }}
                    />
                    <Legend />
                    <Bar dataKey="firstScore" name="First Score %" fill="#64748b" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="latestScore" name="Latest Score %" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="bestScore" name="Best Score %" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </>
      )}

      <div className="card stack-md">
        <div className="flex-row">
          <BookMarked size={18} color="#a78bfa" />
          <h3 className="card-title">AI Revision Plan</h3>
        </div>
        {plan?.aiSummary && <p className="text-sm text-secondary">{plan.aiSummary}</p>}

        {(plan?.recommendations || []).length === 0 ? (
          <p className="text-sm text-muted">
            No revision recommendations needed yet. Complete quizzes to get targeted chapter steps.
          </p>
        ) : (
          <div className="grid-2">
            {plan.recommendations.map((rec, idx) => (
              <div
                key={idx}
                style={{
                  padding: 16,
                  borderRadius: 12,
                  background: 'var(--bg-sidebar)',
                  border: '1px solid var(--border-subtle)',
                }}
                className="stack-sm"
              >
                <div className="flex-between">
                  <strong>{rec.title}</strong>
                  <StatusBadge status={rec.priority} />
                </div>
                <p className="text-xs text-muted">{rec.reason}</p>
                {rec.studySteps?.length > 0 && (
                  <ul style={{ paddingLeft: 18 }} className="text-xs text-secondary stack-sm">
                    {rec.studySteps.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
