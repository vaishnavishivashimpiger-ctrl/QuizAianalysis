import { Link } from 'react-router-dom';
import {
  FileText,
  Sparkles,
  BarChart3,
  ShieldCheck,
  Clock,
  Brain,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';

const FEATURES = [
  {
    icon: FileText,
    title: 'Intelligent PDF Extraction',
    desc: 'Upload lecture notes, textbooks, or research papers. Automatic chapter detection, summaries, definitions, and flashcards.',
  },
  {
    icon: Sparkles,
    title: 'Grounded AI Quiz Generator',
    desc: 'Generate 5 to 50 questions across MCQ, True/False, Fill in the Blanks, and Short Answer — strictly grounded in your PDF.',
  },
  {
    icon: Clock,
    title: 'Realistic Exam Interface',
    desc: 'Timed test environment with question palette, mark-for-review flags, auto-submit on expiry, and backend grading.',
  },
  {
    icon: BarChart3,
    title: 'Deep Performance Analytics',
    desc: 'Track score trends, topic-wise accuracy, strong vs. weak subjects, and compare retakes with interactive charts.',
  },
  {
    icon: Brain,
    title: 'AI Revision & Weak-Topic Drills',
    desc: 'Automatically identify weak topics, receive personalized chapter revision plans, and launch targeted practice quizzes.',
  },
  {
    icon: ShieldCheck,
    title: 'Private & Secure Workspace',
    desc: 'JWT-authenticated personal library with encrypted passwords, cloud PDF storage, and downloadable PDF score reports.',
  },
];

export default function LandingPage() {
  return (
    <PublicLayout>
      <section className="hero-section">
        <div className="container">
          <div className="hero-pill">
            <Sparkles size={15} />
            AI-Powered Study & Exam Intelligence
          </div>
          <h1 className="hero-title">
            Turn Any Study PDF Into{' '}
            <span className="gradient-text">Smart Quizzes & Mastery Analytics</span>
          </h1>
          <p className="hero-subtitle">
            Upload your PDF notes, extract structured chapters and flashcards, practice under real
            exam conditions, and let AI pinpoint the exact topics you need to revise next.
          </p>
          <div className="hero-actions">
            <Link to="/register" className="btn btn-primary btn-lg">
              Start Learning Free
              <ArrowRight size={18} />
            </Link>
            <Link to="/login" className="btn btn-secondary btn-lg">
              Sign In to Workspace
            </Link>
          </div>

          <div
            className="flex-row"
            style={{ justifyContent: 'center', marginTop: 28, flexWrap: 'wrap', gap: 22 }}
          >
            {['Multi-PDF Upload', '4 Question Formats', 'Instant PDF Reports'].map((item) => (
              <span key={item} className="flex-row text-sm text-secondary">
                <CheckCircle2 size={16} color="#10b981" />
                {item}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="container" style={{ paddingBottom: 84 }}>
        <div className="grid-3">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="card card-hover stack-sm">
              <div className="stat-icon">
                <Icon size={20} />
              </div>
              <h3 style={{ fontSize: '1.1rem' }}>{title}</h3>
              <p className="text-muted text-sm">{desc}</p>
            </div>
          ))}
        </div>
      </section>
    </PublicLayout>
  );
}
