import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Lightbulb,
  Layers,
  Sparkles,
  RotateCw,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { pdfService } from '../services/pdfService';
import { useToast } from '../hooks/useToast';
import { PageSkeleton } from '../components/Skeleton';
import EmptyState from '../components/EmptyState';
import { formatDate } from '../utils/formatters';

export default function PdfAnalysisPage() {
  const { id } = useParams();
  const [doc, setDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('chapters');
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    pdfService
      .getPdfAnalysis(id)
      .then((res) => {
        if (active) setDoc(res.document);
      })
      .catch((err) => toast.error(err.message))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, toast]);

  if (loading) return <PageSkeleton />;
  if (!doc) {
    return (
      <EmptyState
        icon={BookOpen}
        title="Analysis unavailable"
        description="Could not load the selected PDF document."
        action={
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/pdfs')}>
            Back to My PDFs
          </button>
        }
      />
    );
  }

  const analysis = doc.analysis || {};
  const flashcards = analysis.flashcards || [];
  const currentCard = flashcards[cardIndex];

  return (
    <div className="stack-lg">
      <div className="flex-between">
        <div className="stack-sm">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ alignSelf: 'flex-start', paddingLeft: 0 }}
            onClick={() => navigate('/pdfs')}
          >
            <ArrowLeft size={16} /> Back to My PDFs
          </button>
          <h1 style={{ fontSize: '1.55rem' }}>{doc.originalName}</h1>
          <div className="flex-row text-xs text-muted" style={{ flexWrap: 'wrap', gap: 16 }}>
            <span>{doc.pageCount} Page(s)</span>
            <span>~{doc.wordCount || 0} Words</span>
            <span>Uploaded {formatDate(doc.uploadedAt)}</span>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => navigate(`/generate-quiz?pdfId=${doc._id}`)}
          disabled={doc.processingStatus !== 'completed'}
        >
          <Sparkles size={16} />
          Generate Quiz from PDF
        </button>
      </div>

      {analysis.summary && (
        <div className="card stack-sm">
          <h3 className="card-title">Document Overview</h3>
          <p className="text-secondary text-sm">{analysis.summary}</p>
          {analysis.topics?.length > 0 && (
            <div className="flex-row" style={{ flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
              {analysis.topics.map((topic) => (
                <span key={topic} className="badge badge-purple">
                  {topic}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="tabs-bar">
        {[
          { key: 'chapters', label: `Chapters (${analysis.chapters?.length || 0})` },
          { key: 'concepts', label: `Concepts & Definitions (${(analysis.concepts?.length || 0) + (analysis.definitions?.length || 0)})` },
          { key: 'keypoints', label: `Key Points (${analysis.keyPoints?.length || 0})` },
          { key: 'flashcards', label: `Flashcards (${flashcards.length})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={`tab-btn ${activeTab === tab.key ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'chapters' && (
        <div className="grid-2">
          {(analysis.chapters || []).map((chap, idx) => (
            <div key={`${chap.title}-${idx}`} className="card stack-sm">
              <div className="flex-between">
                <div className="flex-row">
                  <BookOpen size={17} color="#a78bfa" />
                  <h3 style={{ fontSize: '1.03rem' }}>{chap.title}</h3>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() =>
                    navigate(
                      `/generate-quiz?pdfId=${doc._id}&topics=${encodeURIComponent(chap.title)}`
                    )
                  }
                >
                  Quiz Topic
                </button>
              </div>
              <p className="text-sm text-secondary">{chap.summary}</p>
              {chap.keyPoints?.length > 0 && (
                <ul style={{ paddingLeft: 18 }} className="stack-sm text-xs text-muted">
                  {chap.keyPoints.map((pt, i) => (
                    <li key={i}>{pt}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}

      {activeTab === 'concepts' && (
        <div className="grid-2">
          <div className="card stack-md">
            <div className="flex-row">
              <Lightbulb size={18} color="#22d3ee" />
              <h3 className="card-title">Important Concepts</h3>
            </div>
            {(analysis.concepts || []).length === 0 ? (
              <p className="text-sm text-muted">No distinct concepts extracted.</p>
            ) : (
              analysis.concepts.map((c, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: 12,
                    borderRadius: 10,
                    background: 'var(--bg-sidebar)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div className="flex-between" style={{ marginBottom: 4 }}>
                    <strong>{c.name}</strong>
                    <span className="badge badge-purple">{c.chapter}</span>
                  </div>
                  <p className="text-xs text-secondary">{c.description}</p>
                </div>
              ))
            )}
          </div>

          <div className="card stack-md">
            <div className="flex-row">
              <Layers size={18} color="#10b981" />
              <h3 className="card-title">Key Definitions</h3>
            </div>
            {(analysis.definitions || []).length === 0 ? (
              <p className="text-sm text-muted">No formal definitions matched in text.</p>
            ) : (
              analysis.definitions.map((d, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: 12,
                    borderRadius: 10,
                    background: 'var(--bg-sidebar)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <strong style={{ color: '#6ee7b7' }}>{d.term}</strong>
                  <p className="text-xs text-secondary" style={{ marginTop: 4 }}>
                    {d.definition}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'keypoints' && (
        <div className="card stack-md">
          <h3 className="card-title">Extracted Key Points</h3>
          <ul style={{ paddingLeft: 20 }} className="stack-sm text-sm text-secondary">
            {(analysis.keyPoints || []).map((pt, i) => (
              <li key={i}>{pt}</li>
            ))}
          </ul>
        </div>
      )}

      {activeTab === 'flashcards' && (
        <div className="stack-md" style={{ maxWidth: 660 }}>
          {flashcards.length === 0 ? (
            <EmptyState
              icon={Layers}
              title="No flashcards available"
              description="This document did not contain enough structured text for flashcards."
            />
          ) : (
            <>
              <div
                className="flashcard"
                onClick={() => setFlipped((f) => !f)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setFlipped((f) => !f);
                }}
              >
                <div className="flex-between">
                  <span className="badge badge-purple">{currentCard.topic}</span>
                  <span className="text-xs text-muted flex-row">
                    <RotateCw size={14} /> Click to flip ({flipped ? 'Answer' : 'Prompt'})
                  </span>
                </div>

                <div style={{ fontSize: '1.15rem', fontWeight: 600, padding: '18px 0' }}>
                  {flipped ? currentCard.back : currentCard.front}
                </div>

                <div className="text-xs text-muted">
                  Card {cardIndex + 1} of {flashcards.length}
                </div>
              </div>

              <div className="flex-between">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={cardIndex === 0}
                  onClick={() => {
                    setFlipped(false);
                    setCardIndex((i) => Math.max(0, i - 1));
                  }}
                >
                  <ChevronLeft size={16} /> Previous Card
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={cardIndex >= flashcards.length - 1}
                  onClick={() => {
                    setFlipped(false);
                    setCardIndex((i) => Math.min(flashcards.length - 1, i + 1));
                  }}
                >
                  Next Card <ChevronRight size={16} />
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
