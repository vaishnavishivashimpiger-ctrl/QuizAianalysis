import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { History, Search, Eye, RotateCcw } from 'lucide-react';
import { quizService } from '../services/quizService';
import { useToast } from '../hooks/useToast';
import { Skeleton } from '../components/Skeleton';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import { formatDateTime, formatDuration } from '../utils/formatters';

export default function StudyHistoryPage() {
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const toast = useToast();
  const navigate = useNavigate();

  const fetchHistory = useCallback(async () => {
    try {
      const res = await quizService.getHistory({ search });
      setAttempts(res.attempts || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, toast]);

  useEffect(() => {
    const t = setTimeout(fetchHistory, 220);
    return () => clearTimeout(t);
  }, [fetchHistory]);

  return (
    <div className="stack-lg">
      <div>
        <h1 style={{ fontSize: '1.6rem' }}>Study History</h1>
        <p className="text-muted text-sm">
          Review every completed quiz attempt, inspect past scores, and retake assessments.
        </p>
      </div>

      <div style={{ position: 'relative', maxWidth: 420 }}>
        <Search
          size={16}
          style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
        />
        <input
          type="text"
          className="form-input"
          style={{ paddingLeft: 36 }}
          placeholder="Filter history by quiz title..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <Skeleton height={260} />
      ) : attempts.length === 0 ? (
        <EmptyState
          icon={History}
          title="No study history yet"
          description="Once you submit quizzes, your complete attempt log will appear here."
          action={
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => navigate('/generate-quiz')}
            >
              Generate a Quiz
            </button>
          }
        />
      ) : (
        <div className="card table-wrap" style={{ padding: 0 }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Quiz Title</th>
                <th>Difficulty</th>
                <th>Score</th>
                <th>Accuracy</th>
                <th>Time Taken</th>
                <th>Status</th>
                <th>Completed</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {attempts.map((a) => (
                <tr key={a._id}>
                  <td style={{ fontWeight: 600 }}>{a.quizTitle}</td>
                  <td>
                    <StatusBadge status={a.difficulty} />
                  </td>
                  <td>
                    {a.score}/{a.totalMarks} ({a.percentage}%)
                  </td>
                  <td>{a.accuracy}%</td>
                  <td>{formatDuration(a.timeTaken)}</td>
                  <td>
                    <span className={`badge ${a.passed ? 'badge-success' : 'badge-danger'}`}>
                      {a.passed ? 'Passed' : 'Revise'}
                    </span>
                  </td>
                  <td className="text-xs text-muted">{formatDateTime(a.completedAt)}</td>
                  <td>
                    <div className="flex-row">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => navigate(`/quizzes/${a.quizId}/results?attemptId=${a._id}`)}
                      >
                        <Eye size={14} /> Review
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => navigate(`/quizzes/${a.quizId}/attempt`)}
                      >
                        <RotateCcw size={14} /> Retake
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
