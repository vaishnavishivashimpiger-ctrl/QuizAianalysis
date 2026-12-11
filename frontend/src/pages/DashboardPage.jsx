import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  BookOpenCheck,
  CheckCircle2,
  Award,
  Target,
  Upload,
  Sparkles,
  TrendingUp,
  AlertTriangle,
  Flame,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { analyticsService } from '../services/analyticsService';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import StatCard from '../components/StatCard';
import { PageSkeleton } from '../components/Skeleton';
import EmptyState from '../components/EmptyState';
import { formatDateTime } from '../utils/formatters';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    analyticsService
      .getDashboard()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => toast.error(err.message))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [toast]);

  if (loading) return <PageSkeleton />;

  const stats = data?.stats || {
    totalPdfs: 0,
    totalQuizzes: 0,
    totalCompleted: 0,
    averageScore: 0,
    overallAccuracy: 0,
  };

  return (
    <div className="stack-lg">
      <div className="flex-between">
        <div>
          <h1 style={{ fontSize: '1.65rem' }}>Welcome back, {user?.name}</h1>
          <p className="text-muted text-sm">
            Here is an overview of your uploaded PDFs, quiz performance, and revision focus.
          </p>
        </div>
        <div className="flex-row">
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/pdfs')}>
            <Upload size={16} />
            Upload PDF
          </button>
          <button type="button" className="btn btn-primary" onClick={() => navigate('/generate-quiz')}>
            <Sparkles size={16} />
            Generate Quiz
          </button>
        </div>
      </div>

      <div className="grid-5">
        <StatCard icon={FileText} label="Total PDFs Uploaded" value={stats.totalPdfs} />
        <StatCard icon={BookOpenCheck} label="Quizzes Generated" value={stats.totalQuizzes} />
        <StatCard
          icon={CheckCircle2}
          label="Quizzes Completed"
          value={stats.totalCompleted}
          accentColor="#10b981"
        />
        <StatCard
          icon={Award}
          label="Average Score"
          value={`${stats.averageScore}%`}
          accentColor="#22d3ee"
        />
        <StatCard
          icon={Target}
          label="Overall Accuracy"
          value={`${stats.overallAccuracy}%`}
          accentColor="#f59e0b"
        />
      </div>

      <div className="grid-2">
        <div className="card stack-md">
          <div className="card-header" style={{ marginBottom: 0 }}>
            <div className="flex-row">
              <TrendingUp size={18} color="#8b5cf6" />
              <h3 className="card-title">Performance Graph</h3>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => navigate('/performance')}
            >
              Full Analytics
            </button>
          </div>

          {data?.performanceGraph?.length > 0 ? (
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <AreaChart data={data.performanceGraph}>
                  <defs>
                    <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="label" stroke="#94a3b8" fontSize={12} />
                  <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      background: '#111833',
                      border: '1px solid rgba(139,92,246,0.4)',
                      borderRadius: 10,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="score"
                    name="Score %"
                    stroke="#8b5cf6"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#scoreGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              icon={TrendingUp}
              title="No quiz attempts yet"
              description="Complete your first quiz to see your score progression graph here."
              action={
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => navigate('/generate-quiz')}
                >
                  Create First Quiz
                </button>
              }
            />
          )}
        </div>

        <div className="card stack-md">
          <div className="card-header" style={{ marginBottom: 0 }}>
            <h3 className="card-title">Recent Activity</h3>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => navigate('/history')}
            >
              View History
            </button>
          </div>

          {data?.recentActivity?.length > 0 ? (
            <div className="stack-sm">
              {data.recentActivity.map((item) => (
                <div
                  key={`${item.type}-${item.id}`}
                  className="flex-between"
                  style={{
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: 'var(--bg-sidebar)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div>
                    <div className="text-sm" style={{ fontWeight: 600 }}>
                      {item.title}
                    </div>
                    <div className="text-xs text-muted">{item.meta}</div>
                  </div>
                  <span className="text-xs text-dim">{formatDateTime(item.date)}</span>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={FileText}
              title="No activity yet"
              description="Upload a PDF document to get started with AI analysis and quizzes."
              action={
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => navigate('/pdfs')}
                >
                  Go to My PDFs
                </button>
              }
            />
          )}
        </div>
      </div>

      <div className="grid-3">
        <div className="card stack-sm">
          <div className="flex-row">
            <Flame size={18} color="#10b981" />
            <h3 className="card-title">Strong Topics</h3>
          </div>
          {data?.strongTopics?.length > 0 ? (
            data.strongTopics.map((t) => (
              <div key={t.topic} className="flex-between text-sm">
                <span>{t.topic}</span>
                <span className="badge badge-success">{t.accuracy}%</span>
              </div>
            ))
          ) : (
            <p className="text-xs text-muted">Complete quizzes to unlock topic mastery badges.</p>
          )}
        </div>

        <div className="card stack-sm">
          <div className="flex-row">
            <AlertTriangle size={18} color="#f59e0b" />
            <h3 className="card-title">Weak Topics</h3>
          </div>
          {data?.weakTopics?.length > 0 ? (
            data.weakTopics.map((t) => (
              <div key={t.topic} className="flex-between text-sm">
                <span>{t.topic}</span>
                <span className="badge badge-warning">{t.accuracy}%</span>
              </div>
            ))
          ) : (
            <p className="text-xs text-muted">No weak topics detected yet.</p>
          )}
        </div>

        <div className="card stack-sm">
          <div className="flex-row">
            <Sparkles size={18} color="#8b5cf6" />
            <h3 className="card-title">Recommended Revision</h3>
          </div>
          {data?.recommendedRevisionTopics?.length > 0 ? (
            <>
              <div className="flex-row" style={{ flexWrap: 'wrap', gap: 8 }}>
                {data.recommendedRevisionTopics.map((topic) => (
                  <span key={topic} className="badge badge-purple">
                    {topic}
                  </span>
                ))}
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ marginTop: 8, alignSelf: 'flex-start' }}
                onClick={() =>
                  navigate(
                    `/generate-quiz?topics=${encodeURIComponent(
                      data.recommendedRevisionTopics.join(',')
                    )}`
                  )
                }
              >
                Practice Weak Topics
              </button>
            </>
          ) : (
            <p className="text-xs text-muted">
              AI revision recommendations appear automatically after your quiz attempts.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
