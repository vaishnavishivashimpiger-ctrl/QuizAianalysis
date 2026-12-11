import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  MinusCircle,
  Download,
  RotateCcw,
  Clock,
  Award,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { quizService } from '../services/quizService';
import { useToast } from '../hooks/useToast';
import { PageSkeleton } from '../components/Skeleton';
import EmptyState from '../components/EmptyState';
import StatCard from '../components/StatCard';
import { formatDateTime, formatDuration } from '../utils/formatters';
import { exportAttemptToPdf } from '../utils/exportResultPdf';

export default function QuizResultsPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const attemptIdParam = searchParams.get('attemptId');

  const [resultsData, setResultsData] = useState(null);
  const [selectedAttempt, setSelectedAttempt] = useState(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    quizService
      .getQuizResults(id)
      .then((res) => {
        if (!active) return;
        setResultsData(res);
        const attempts = res.attempts || [];
        const match = attemptIdParam
          ? attempts.find((a) => a._id === attemptIdParam)
          : attempts[0];
        setSelectedAttempt(match || attempts[0] || null);
      })
      .catch((err) => toast.error(err.message))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, attemptIdParam, toast]);

  if (loading) return <PageSkeleton />;

  if (!selectedAttempt) {
    return (
      <EmptyState
        icon={Award}
        title="No attempts found for this quiz"
        description="Complete an attempt first to review your answers and performance metrics."
        action={
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => navigate(`/quizzes/${id}/attempt`)}
          >
            Start Quiz Now
          </button>
        }
      />
    );
  }

  const attempts = resultsData?.attempts || [];

  return (
    <div className="stack-lg">
      <div className="flex-between">
        <div>
          <div className="flex-row" style={{ marginBottom: 4 }}>
            <h1 style={{ fontSize: '1.55rem' }}>{selectedAttempt.quizTitle}</h1>
            <span className={`badge ${selectedAttempt.passed ? 'badge-success' : 'badge-danger'}`}>
              {selectedAttempt.passed ? 'PASSED' : 'NEEDS REVISION'}
            </span>
          </div>
          <p className="text-xs text-muted">
            Completed on {formatDateTime(selectedAttempt.completedAt)}
            {selectedAttempt.autoSubmitted ? ' • Auto-submitted on timer expiry' : ''}
          </p>
        </div>

        <div className="flex-row" style={{ flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => exportAttemptToPdf(selectedAttempt)}
          >
            <Download size={16} /> Download PDF Report
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => navigate(`/quizzes/${id}/attempt`)}
          >
            <RotateCcw size={16} /> Retake Quiz
          </button>
        </div>
      </div>

      {attempts.length > 1 && (
        <div className="card flex-between">
          <span className="text-sm text-secondary">
            Compare Previous Attempts ({attempts.length} total):
          </span>
          <select
            className="form-select"
            style={{ maxWidth: 320 }}
            value={selectedAttempt._id}
            onChange={(e) => {
              const found = attempts.find((a) => a._id === e.target.value);
              if (found) setSelectedAttempt(found);
            }}
          >
            {attempts.map((a, idx) => (
              <option key={a._id} value={a._id}>
                Attempt #{attempts.length - idx} — {a.percentage}% ({formatDateTime(a.completedAt)})
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="grid-5">
        <StatCard
          icon={Award}
          label="Score"
          value={`${selectedAttempt.score}/${selectedAttempt.totalMarks}`}
          subtext={`${selectedAttempt.percentage}%`}
        />
        <StatCard
          icon={CheckCircle2}
          label="Correct"
          value={selectedAttempt.correctCount}
          accentColor="#10b981"
        />
        <StatCard
          icon={XCircle}
          label="Incorrect"
          value={selectedAttempt.incorrectCount}
          accentColor="#ef4444"
        />
        <StatCard
          icon={MinusCircle}
          label="Unanswered"
          value={selectedAttempt.unansweredCount}
          accentColor="#f59e0b"
        />
        <StatCard
          icon={Clock}
          label="Accuracy & Time"
          value={`${selectedAttempt.accuracy}%`}
          subtext={`Time: ${formatDuration(selectedAttempt.timeTaken)}`}
          accentColor="#22d3ee"
        />
      </div>

      {selectedAttempt.topicAnalysis?.length > 0 && (
        <div className="card stack-md">
          <h3 className="card-title">Topic-Wise Accuracy Breakdown</h3>
          <div style={{ width: '100%', height: 250 }}>
            <ResponsiveContainer>
              <BarChart data={selectedAttempt.topicAnalysis}>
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
                <Bar dataKey="accuracy" name="Accuracy %" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="stack-md">
        <h3>Detailed Answer Review ({selectedAttempt.totalQuestions} Questions)</h3>
        {(selectedAttempt.answers || []).map((item, idx) => (
          <div key={item.questionId || idx} className="card stack-sm">
            <div className="flex-between">
              <div className="flex-row">
                <span className="badge badge-purple">Q{idx + 1}</span>
                <span className="badge badge-info">{item.topic}</span>
              </div>
              <span
                className={`badge ${
                  item.isCorrect
                    ? 'badge-success'
                    : item.isUnanswered
                    ? 'badge-warning'
                    : 'badge-danger'
                }`}
              >
                {item.isCorrect ? 'Correct' : item.isUnanswered ? 'Unanswered' : 'Incorrect'}
              </span>
            </div>

            <p style={{ fontWeight: 600 }}>{item.question}</p>

            <div className="grid-2 text-sm">
              <div
                style={{
                  padding: 12,
                  borderRadius: 10,
                  background: 'var(--bg-sidebar)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div className="text-xs text-muted">Your Answer</div>
                <div style={{ color: item.isCorrect ? '#6ee7b7' : '#fca5a5', marginTop: 4 }}>
                  {item.isUnanswered ? 'No answer provided' : item.userAnswer}
                </div>
              </div>

              <div
                style={{
                  padding: 12,
                  borderRadius: 10,
                  background: 'var(--bg-sidebar)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div className="text-xs text-muted">Correct Answer</div>
                <div style={{ color: '#6ee7b7', marginTop: 4 }}>{item.correctAnswer}</div>
              </div>
            </div>

            {item.explanation && (
              <p className="text-xs text-secondary" style={{ marginTop: 4 }}>
                <strong>Explanation:</strong> {item.explanation}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
