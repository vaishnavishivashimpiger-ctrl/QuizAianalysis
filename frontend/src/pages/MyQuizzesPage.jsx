import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpenCheck, Play, BarChart2, Search, Sparkles } from 'lucide-react';
import { quizService } from '../services/quizService';
import { useToast } from '../hooks/useToast';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import { Skeleton } from '../components/Skeleton';
import { formatDate, questionTypeLabel } from '../utils/formatters';

export default function MyQuizzesPage() {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState('all');

  const toast = useToast();
  const navigate = useNavigate();

  const loadQuizzes = useCallback(async () => {
    try {
      const data = await quizService.listQuizzes({ search, difficulty });
      setQuizzes(data.quizzes || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, difficulty, toast]);

  useEffect(() => {
    const t = setTimeout(loadQuizzes, 220);
    return () => clearTimeout(t);
  }, [loadQuizzes]);

  return (
    <div className="stack-lg">
      <div className="flex-between">
        <div>
          <h1 style={{ fontSize: '1.6rem' }}>My Quizzes</h1>
          <p className="text-muted text-sm">
            Launch any generated quiz, retake past assessments, or review your scorecards.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => navigate('/generate-quiz')}>
          <Sparkles size={16} /> Generate Quiz
        </button>
      </div>

      <div className="flex-between">
        <div style={{ position: 'relative', flex: 1, maxWidth: 400 }}>
          <Search
            size={16}
            style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
          />
          <input
            type="text"
            className="form-input"
            style={{ paddingLeft: 36 }}
            placeholder="Search quizzes by title, PDF, or topic..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          className="form-select"
          style={{ width: 170 }}
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
        >
          <option value="all">All Difficulties</option>
          <option value="Easy">Easy</option>
          <option value="Medium">Medium</option>
          <option value="Hard">Hard</option>
        </select>
      </div>

      {loading ? (
        <div className="grid-2">
          <Skeleton height={160} />
          <Skeleton height={160} />
        </div>
      ) : quizzes.length === 0 ? (
        <EmptyState
          icon={BookOpenCheck}
          title="No quizzes found"
          description="Generate an AI quiz from one of your uploaded PDFs to start practicing."
          action={
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => navigate('/generate-quiz')}
            >
              Generate First Quiz
            </button>
          }
        />
      ) : (
        <div className="grid-2">
          {quizzes.map((quiz) => (
            <div key={quiz._id} className="card card-hover stack-md">
              <div className="flex-between">
                <strong style={{ fontSize: '1.05rem' }}>{quiz.title}</strong>
                <StatusBadge status={quiz.difficulty} />
              </div>

              <div className="text-xs text-muted stack-sm">
                <div>Source PDF: {quiz.pdfName}</div>
                <div>
                  {quiz.questionCount} Questions • {questionTypeLabel(quiz.questionType)} • Created{' '}
                  {formatDate(quiz.createdAt)}
                </div>
                {quiz.attemptCount > 0 && (
                  <div style={{ color: '#6ee7b7' }}>
                    Attempts: {quiz.attemptCount} • Best Score: {quiz.bestScore}%
                  </div>
                )}
              </div>

              <div className="flex-row" style={{ marginTop: 'auto' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => navigate(`/quizzes/${quiz._id}/attempt`)}
                >
                  <Play size={14} />
                  {quiz.attemptCount > 0 ? 'Retake Quiz' : 'Start Quiz'}
                </button>
                {quiz.attemptCount > 0 && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => navigate(`/quizzes/${quiz._id}/results`)}
                  >
                    <BarChart2 size={14} />
                    View Results
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
