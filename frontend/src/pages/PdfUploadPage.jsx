import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  UploadCloud,
  FileText,
  Trash2,
  Eye,
  Sparkles,
  Search,
  AlertCircle,
} from 'lucide-react';
import { pdfService } from '../services/pdfService';
import { useToast } from '../hooks/useToast';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import ConfirmModal from '../components/ConfirmModal';
import { Skeleton } from '../components/Skeleton';
import { formatDateTime, formatFileSize } from '../utils/formatters';

export default function PdfUploadPage() {
  const [pdfs, setPdfs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fileInputRef = useRef(null);
  const toast = useToast();
  const navigate = useNavigate();

  const fetchPdfs = useCallback(async () => {
    try {
      const data = await pdfService.listPdfs({ search, status: statusFilter });
      setPdfs(data.documents || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, toast]);

  useEffect(() => {
    const timer = setTimeout(fetchPdfs, 220);
    return () => clearTimeout(timer);
  }, [fetchPdfs]);

  const handleFilesSelected = async (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    const invalid = files.find((f) => !f.name.toLowerCase().endsWith('.pdf'));
    if (invalid) {
      return toast.error(`"${invalid.name}" is not a PDF file.`);
    }

    setUploading(true);
    setUploadProgress(0);
    try {
      const res = await pdfService.uploadPdfs(files, setUploadProgress);
      toast.success(res.message || 'PDF(s) uploaded and analyzed.');
      await fetchPdfs();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
      setUploadProgress(0);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await pdfService.deletePdf(deleteTarget._id);
      toast.success(`Deleted "${deleteTarget.originalName}".`);
      setPdfs((prev) => prev.filter((p) => p._id !== deleteTarget._id));
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="stack-lg">
      <div>
        <h1 style={{ fontSize: '1.6rem' }}>My PDF Library</h1>
        <p className="text-muted text-sm">
          Upload one or multiple PDFs. Text, chapters, concepts, definitions, and flashcards are
          extracted automatically.
        </p>
      </div>

      <div className="card stack-md">
        <div
          className={`dropzone ${dragging ? 'dragging' : ''}`}
          onClick={() => !uploading && fileInputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            if (!uploading) handleFilesSelected(e.dataTransfer.files);
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf"
            multiple
            hidden
            onChange={(e) => handleFilesSelected(e.target.files)}
          />
          <div className="stack-sm" style={{ alignItems: 'center' }}>
            <div className="empty-icon">
              <UploadCloud size={26} />
            </div>
            <h3>{uploading ? 'Uploading & Analyzing PDFs...' : 'Drop PDF files here or click to browse'}</h3>
            <p className="text-xs text-muted">
              Supports multiple PDF documents up to 15 MB each • Stored securely in cloud storage
            </p>
          </div>
        </div>

        {uploading && (
          <div className="stack-sm">
            <div className="flex-between text-xs">
              <span>
                {uploadProgress < 100
                  ? 'Uploading file(s)...'
                  : 'Extracting text and running AI analysis...'}
              </span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${uploadProgress}%` }} />
            </div>
          </div>
        )}
      </div>

      <div className="flex-between">
        <div className="flex-row" style={{ flex: 1, maxWidth: 420 }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search
              size={16}
              style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
            />
            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: 36 }}
              placeholder="Search uploaded PDFs..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <select
          className="form-select"
          style={{ width: 190 }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Statuses</option>
          <option value="completed">Ready</option>
          <option value="unsupported_scanned">Scanned (Unsupported)</option>
          <option value="failed">Failed</option>
        </select>
      </div>

      {loading ? (
        <div className="stack-md">
          <Skeleton height={86} />
          <Skeleton height={86} />
          <Skeleton height={86} />
        </div>
      ) : pdfs.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No PDF documents found"
          description="Upload your lecture notes, textbooks, or study guides to analyze content and generate quizzes."
        />
      ) : (
        <div className="stack-md">
          {pdfs.map((doc) => (
            <div key={doc._id} className="card flex-between">
              <div className="stack-sm" style={{ flex: 1, minWidth: 240 }}>
                <div className="flex-row" style={{ flexWrap: 'wrap' }}>
                  <FileText size={18} color="#a78bfa" />
                  <strong style={{ fontSize: '1.02rem' }}>{doc.originalName}</strong>
                  <StatusBadge status={doc.processingStatus} />
                </div>

                <div className="flex-row text-xs text-muted" style={{ flexWrap: 'wrap', gap: 16 }}>
                  <span>Uploaded: {formatDateTime(doc.uploadedAt)}</span>
                  <span>Size: {formatFileSize(doc.fileSize)}</span>
                  <span>Pages: {doc.pageCount || 0}</span>
                  {doc.analysis?.topics?.length > 0 && (
                    <span>{doc.analysis.topics.length} Topic(s)</span>
                  )}
                </div>

                {doc.processingStatus !== 'completed' && doc.processingMessage && (
                  <div className="flex-row text-xs" style={{ color: '#fcd34d' }}>
                    <AlertCircle size={14} />
                    <span>{doc.processingMessage}</span>
                  </div>
                )}
              </div>

              <div className="flex-row" style={{ flexWrap: 'wrap' }}>
                {doc.processingStatus === 'completed' && (
                  <>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => navigate(`/pdfs/${doc._id}/analysis`)}
                    >
                      <Eye size={15} />
                      View Analysis
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => navigate(`/generate-quiz?pdfId=${doc._id}`)}
                    >
                      <Sparkles size={15} />
                      Generate Quiz
                    </button>
                  </>
                )}
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => setDeleteTarget(doc)}
                >
                  <Trash2 size={15} />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete PDF Document"
        message={`Are you sure you want to permanently delete "${deleteTarget?.originalName}"?`}
        confirmLabel="Delete PDF"
        variant="danger"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
