import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Clock,
  Flag,
  ChevronLeft,
  ChevronRight,
  Send,
  CheckCircle,
} from 'lucide-react';
import { quizService } from '../services/quizService';
import { useToast } from '../hooks/useToast';
import { PageSkeleton } from '../components/Skeleton';
import ConfirmModal from '../components/ConfirmModal';
import { formatDuration } from '../utils/formatters';

export default function QuizExamPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [markedReview, setMarkedReview] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(600);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const submittedRef = useRef(false);
  const startTimeRef = useRef(Date.now());

  useEffect(() => {
    let active = true;
    quizService
      .getQuizForExam(id)
      .then((res) => {
        if (!active) return;
        setQuiz(res.quiz);
        setSecondsLeft(res.quiz.timeLimitSeconds || 600);
        startTimeRef.current = Date.now();
      })
      .catch((err) => {
        toast.error(err.message);
        navigate('/quizzes');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, navigate, toast]);

  const submitExam = useCallback(
    async (autoSubmitted = false) => {
      if (!quiz || submittedRef.current) return;
      submittedRef.current = true;
      setSubmitting(true);

      const elapsedSeconds = Math.round((Date.now() - startTimeRef.current) / 1000);
      const formattedAnswers = quiz.questions.map((q) => ({
        questionId: q._id,
        answer: answers[q._id] || '',
        markedForReview: Boolean(markedReview[q._id]),
      }));

      try {
        const res = await quizService.submitQuiz(quiz._id, {
          answers: formattedAnswers,
          timeTaken: elapsedSeconds,
          autoSubmitted,
        });
        toast.success(
          autoSubmitted ? 'Time expired! Quiz auto-submitted.' : 'Quiz submitted successfully!'
        );
        navigate(`/quizzes/${quiz._id}/results?attemptId=${res.attempt._id}`, { replace: true });
      } catch (err) {
        submittedRef.current = false;
        setSubmitting(false);
        toast.error(err.message);
      }
    },
    [answers, markedReview, navigate, quiz, toast]
  );

  useEffect(() => {
    if (!quiz || loading) return undefined;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          submitExam(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [quiz, loading, submitExam]);

  if (loading || !quiz) return <PageSkeleton />;

  const questions = quiz.questions || [];
  const currentQuestion = questions[currentIndex];
  const answeredCount = questions.filter((q) => Boolean(String(answers[q._id] || '').trim())).length;
  const reviewCount = questions.filter((q) => Boolean(markedReview[q._id])).length;
  const unansweredCount = questions.length - answeredCount;

  const setAnswer = (qId, value) => {
    setAnswers((prev) => ({ ...prev, [qId]: value }));
  };

  const toggleReview = (qId) => {
    setMarkedReview((prev) => ({ ...prev, [qId]: !prev[qId] }));
  };

  return (
    <div className="stack-lg">
      <div className="flex-between">
        <div>
          <h1 style={{ fontSize: '1.45rem' }}>{quiz.title}</h1>
          <p className="text-xs text-muted">
            Difficulty: {quiz.difficulty} • {questions.length} Questions
          </p>
        </div>

        <div className="flex-row">
          <div className={`timer-pill ${secondsLeft <= 60 ? 'urgent' : ''}`}>
            <Clock size={16} />
            <span>{formatDuration(secondsLeft)}</span>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setConfirmOpen(true)}
            disabled={submitting}
          >
            <Send size={15} /> Submit Quiz
          </button>
        </div>
      </div>

      <div className="exam-layout">
        <div className="card stack-lg">
          <div className="flex-between">
            <span className="badge badge-purple">
              Question {currentIndex + 1} of {questions.length}
            </span>
            <div className="flex-row">
              <span className="badge badge-info">{currentQuestion.topic}</span>
              <button
                type="button"
                className={`btn btn-sm ${
                  markedReview[currentQuestion._id] ? 'btn-primary' : 'btn-secondary'
                }`}
                onClick={() => toggleReview(currentQuestion._id)}
              >
                <Flag size={14} />
                {markedReview[currentQuestion._id] ? 'Marked for Review' : 'Mark for Review'}
              </button>
            </div>
          </div>

          <h2 style={{ fontSize: '1.18rem', lineHeight: 1.5 }}>{currentQuestion.question}</h2>

          {currentQuestion.type === 'mcq' || currentQuestion.type === 'true_false' ? (
            <div className="stack-sm">
              {currentQuestion.options.map((opt, idx) => {
                const isSelected = answers[currentQuestion._id] === opt;
                return (
                  <button
                    key={idx}
                    type="button"
                    className={`option-btn ${isSelected ? 'selected' : ''}`}
                    onClick={() => setAnswer(currentQuestion._id, opt)}
                  >
                    <span
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: '50%',
                        border: '1px solid var(--border-accent)',
                        display: 'grid',
                        placeItems: 'center',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        flexShrink: 0,
                      }}
                    >
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>
          ) : currentQuestion.type === 'fill_blank' ? (
            <div className="form-group">
              <label className="form-label" htmlFor="fill-answer">Your Answer</label>
              <input
                id="fill-answer"
                className="form-input"
                type="text"
                placeholder="Type the missing word or phrase..."
                value={answers[currentQuestion._id] || ''}
                onChange={(e) => setAnswer(currentQuestion._id, e.target.value)}
              />
            </div>
          ) : (
            <div className="form-group">
              <label className="form-label" htmlFor="short-answer">Your Short Answer</label>
              <textarea
                id="short-answer"
                className="form-textarea"
                rows={4}
                placeholder="Write a clear explanation based on your study material..."
                value={answers[currentQuestion._id] || ''}
                onChange={(e) => setAnswer(currentQuestion._id, e.target.value)}
              />
            </div>
          )}

          <div className="flex-between" style={{ paddingTop: 10, borderTop: '1px solid var(--border-subtle)' }}>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            >
              <ChevronLeft size={16} /> Previous
            </button>

            {currentIndex < questions.length - 1 ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
              >
                Next <ChevronRight size={16} />
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setConfirmOpen(true)}
              >
                <CheckCircle size={16} /> Finish & Submit
              </button>
            )}
          </div>
        </div>

        <div className="card stack-md">
          <h3 className="card-title">Question Navigator</h3>
          <div className="palette-grid">
            {questions.map((q, idx) => {
              const isAnswered = Boolean(String(answers[q._id] || '').trim());
              const isReview = Boolean(markedReview[q._id]);
              const isCurrent = idx === currentIndex;
              let cls = 'palette-btn';
              if (isReview) cls += ' review';
              else if (isAnswered) cls += ' answered';
              if (isCurrent) cls += ' current';

              return (
                <button
                  key={q._id}
                  type="button"
                  className={cls}
                  onClick={() => setCurrentIndex(idx)}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="stack-sm text-xs text-muted" style={{ paddingTop: 10, borderTop: '1px solid var(--border-subtle)' }}>
            <div className="flex-between">
              <span>Answered</span>
              <strong style={{ color: '#6ee7b7' }}>{answeredCount}</strong>
            </div>
            <div className="flex-between">
              <span>Unanswered</span>
              <strong>{unansweredCount}</strong>
            </div>
            <div className="flex-between">
              <span>Marked for Review</span>
              <strong style={{ color: '#fcd34d' }}>{reviewCount}</strong>
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Submit Quiz Attempt"
        message={`You have answered ${answeredCount} of ${questions.length} questions (${unansweredCount} unanswered). Submit now for evaluation?`}
        confirmLabel="Submit Answers"
        loading={submitting}
        onConfirm={() => submitExam(false)}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
