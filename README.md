# PDF2Quiz AI — Smart Learning & Performance Analysis Platform

A full-stack MERN + AI platform that converts uploaded PDF study materials into structured chapter analyses, flashcards, timed adaptive quizzes, backend-graded results, and personalized revision plans.

## Tech Stack

- **Frontend:** React 18, Vite, JavaScript, CSS3 (Dark Navy & Purple SaaS theme), Axios, React Router DOM, Recharts, jsPDF, Lucide React
- **Backend:** Node.js, Express.js, Mongoose (MongoDB Atlas), JWT (`jsonwebtoken`), `bcryptjs`, Multer, `pdf-parse`, Cloudinary, Gemini / OpenAI AI API
- **Deployment:** Vercel (Frontend), Render (Backend), MongoDB Atlas (Database), Cloudinary (Persistent PDF Storage)

## Project Structure

```text
QuizAianalysis/
├── frontend/               # React + Vite SPA
│   ├── src/
│   │   ├── components/     # Shared UI components (StatCard, Modal, Skeleton, etc.)
│   │   ├── context/        # AuthContext & ToastContext
│   │   ├── hooks/          # useAuth, useToast
│   │   ├── layouts/        # DashboardLayout & PublicLayout
│   │   ├── pages/          # Landing, Auth, Dashboard, PDF Upload, Analysis, Quiz Exam, Results, Analytics, History, Profile/Settings
│   │   ├── services/       # Axios API client & endpoint wrappers
│   │   ├── styles/         # CSS3 theme, layout, component, and page styles
│   │   └── utils/          # Formatters & PDF report exporter
│   ├── vercel.json         # SPA routing rewrites for Vercel
│   └── .env                # Frontend environment variables
├── backend/                # Node.js + Express REST API
│   ├── config/             # Environment, MongoDB Atlas & Cloudinary configs
│   ├── controllers/        # Auth, PDF, Quiz & Analytics controllers
│   ├── middleware/         # JWT protect, Multer PDF validation, error handling
│   ├── models/             # User, PDFDocument, Quiz, QuizAttempt, RevisionPlan
│   ├── routes/             # REST API routers
│   ├── services/           # PDF extraction, Cloud storage, AI generation, Evaluation, Analytics
│   ├── tests/              # Automated backend tests
│   └── .env                # Backend secrets (gitignored)
├── render.yaml             # Render Web Service blueprint
└── .gitignore
```

## Local Setup & Environment Variables

### 1. Backend (`backend/.env`)
Configure your real credentials in `backend/.env`:
- `MONGODB_URI`: MongoDB Atlas connection string
- `MONGODB_DNS_SERVERS`: Optional comma-separated DNS servers for SRV discovery (for example `8.8.8.8,8.8.4.4`)
- `JWT_SECRET`: Long random secret (pre-generated locally)
- `AI_API_KEY`: Google Gemini (`AIza...`) or OpenAI (`sk-...`) API key
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: Cloudinary credentials for persistent cloud PDF storage
- `CLIENT_URL`: `http://localhost:5173` (or your Vercel URL in production)

### 2. Frontend (`frontend/.env`)
- `VITE_API_URL=http://localhost:5000` (set to your Render backend URL in Vercel)

### 3. Run Locally
```bash
# Terminal 1 — Backend
cd backend
npm install
npm run dev

# Terminal 2 — Frontend
cd frontend
npm install
npm run dev
```

### 4. Run Tests & Production Build
```bash
# Backend automated test suite
cd backend
npm test

# Frontend production build verification
cd frontend
npm run build
```

## Deployment Guide

### MongoDB Atlas
1. Create a free M0 cluster in MongoDB Atlas.
2. Create a database user with read/write access and whitelist Render/your IP (`0.0.0.0/0` if using dynamic Render IPs).
3. Copy the SRV connection string into `MONGODB_URI`.

### Cloudinary
1. Sign in to Cloudinary and copy your `Cloud Name`, `API Key`, and `API Secret`.
2. Add them to `backend/.env` and Render environment variables so uploaded PDFs persist across backend restarts.

### Render (Backend)
1. Push this repo (excluding `.env`, `node_modules/`, `backend/uploads/*`) to GitHub.
2. Create a **New Web Service** (or use `render.yaml` Blueprint) pointing to `backend/`.
3. Build command: `npm install` | Start command: `npm start`.
4. Add `MONGODB_URI`, `JWT_SECRET`, `AI_API_KEY`, `CLIENT_URL` (your Vercel domain), and Cloudinary env vars.
5. Verify health check at `GET /api/health`.

### Vercel (Frontend)
1. Import the repo in Vercel and set the Root Directory to `frontend`.
2. Add environment variable `VITE_API_URL=https://<your-render-service>.onrender.com`.
3. `frontend/vercel.json` handles SPA client-side routing automatically.
