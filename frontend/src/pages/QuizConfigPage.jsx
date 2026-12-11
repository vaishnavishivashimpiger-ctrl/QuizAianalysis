import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Sparkles, FileText, Play } from 'lucide-react';
import { pdfService } from '../services/pdfService';
import { quizService } from '../services/quizService';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { PageSkeleton } from '../components/Skeleton';
import EmptyState from '../components/EmptyState';

const QUESTION_COUNTS = [5, 10, 20, 30, 50];
const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];
const QUESTION_TYPES = [
  { value: 'mcq', label: 'Multiple Choice Questions (4 options)' },
  { value: 'true_false', label: 'True or False' },
  { value: 'fill_blank', label: 'Fill in the Blanks' },
  { value: 'short_answer', label: 'Short Answer' },
];

export default function QuizConfigPage() {
  const [searchParams] = useSearchParams();
  const initialPdfId = searchParams.get('pdfId') || '';
  const initialTopicsParam = searchParams.get('topics') || '';

  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [pdfs, setPdfs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPdfId, setSelectedPdfId] = useState(initialPdfId);
  const [availableTopics, setAvailableTopics] = useState([]);
  const [selectedTopics, setSelectedTopics] = useState(
    initialTopicsParam ? initialTopicsParam.split(',').map((t) => t.trim()).filter(Boolean) : []
  );
  const [title, setTitle] = useState('');
  const [questionCount, setQuestionCount] = useState(10);
  const [difficulty, setDifficulty] = useState(user?.preferences?.defaultDifficulty || 'Medium');
  const [questionType, setQuestionType] = useState('mcq');
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    let active = true;
    pdfService
      .listPdfs({ status: 'completed' })
      .then((res) => {
        if (!active) return;
        const docs = res.documents || [];
        setPdfs(docs);
        if (!initialPdfId && docs.length > 0) {
          setSelectedPdfId(docs[0]._id);
        }
      })
      .catch((err) => toast.error(err.message))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialPdfId, toast]);

  useEffect(() => {
    const selected = pdfs.find((p) => p._id === selectedPdfId);
    const topics = selected?.analysis?.topics || [];
    setAvailableTopics(topics);
  }, [pdfs, selectedPdfId]);

  const toggleTopic = (topic) => {
    setSelectedTopics((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]
    );
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!selectedPdfId) {
      return toast.error('Please select a processed PDF document.');
    }

    setGenerating(true);
    try {
      const res = await quizService.generateQuiz({
        pdfId: selectedPdfId,
        title: title.trim() || undefined,
        topics: selectedTopics,
        questionCount,
        difficulty,
        questionType,
      });
      toast.success(res.message || 'Quiz generated!');
      navigate(`/quizzes/${res.quiz._id}/attempt`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setGenerating(false);
    }
  };

  if (loading) return <PageSkeleton />;

  if (pdfs.length === 0) {
    return (
      <EmptyState
        icon={FileText}
        title="No ready PDFs available"
        description="Upload and process at least one readable PDF document before generating a quiz."
        action={
          <button type="button" className="btn btn-primary" onClick={() => navigate('/pdfs')}>
            Upload a PDF
          </button>
        }
      />
    );
  }

  return (
    <div className="stack-lg" style={{ maxWidth: 820 }}>
      <div>
        <h1 style={{ fontSize: '1.6rem' }}>Generate AI Quiz</h1>
        <p className="text-muted text-sm">
          Configure your quiz from your uploaded PDF material. Questions are validated and answers
          stay hidden until you submit.
        </p>
      </div>

      <form className="card stack-md" onSubmit={handleGenerate}>
        <div className="form-group">
          <label className="form-label" htmlFor="qc-pdf">Select PDF Document</label>
          <select
            id="qc-pdf"
            className="form-select"
            value={selectedPdfId}
            onChange={(e) => {
              setSelectedPdfId(e.target.value);
              setSelectedTopics([]);
            }}
          >
            {pdfs.map((doc) => (
              <option key={doc._id} value={doc._id}>
                {doc.originalName} ({doc.pageCount} pages)
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="qc-title">Quiz Title (Optional)</label>
          <input
            id="qc-title"
            className="form-input"
            type="text"
            placeholder="e.g., Chapter 3 Practice Assessment"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        {availableTopics.length > 0 && (
          <div className="form-group">
            <label className="form-label">
              Select Chapters or Topics (Leave unselected to cover entire PDF)
            </label>
            <div className="flex-row" style={{ flexWrap: 'wrap', gap: 8 }}>
              {availableTopics.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  className={`topic-chip ${selectedTopics.includes(topic) ? 'selected' : ''}`}
                  onClick={() => toggleTopic(topic)}
                >
                  {topic}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label" htmlFor="qc-count">Number of Questions</label>
            <select
              id="qc-count"
              className="form-select"
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
            >
              {QUESTION_COUNTS.map((count) => (
                <option key={count} value={count}>
                  {count} Questions ({count} min timer)
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="qc-diff">Difficulty Level</label>
            <select
              id="qc-diff"
              className="form-select"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
            >
              {DIFFICULTIES.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="qc-type">Question Format</label>
          <select
            id="qc-type"
            className="form-select"
            value={questionType}
            onChange={(e) => setQuestionType(e.target.value)}
          >
            {QUESTION_TYPES.map((qt) => (
              <option key={qt.value} value={qt.value}>
                {qt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex-row" style={{ justifyContent: 'flex-end', marginTop: 8 }}>
          <button type="submit" className="btn btn-primary btn-lg" disabled={generating}>
            {generating ? (
              <>
                <Sparkles size={18} />
                Generating Quiz Questions...
              </>
            ) : (
              <>
                <Play size={18} />
                Generate & Start Exam
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
