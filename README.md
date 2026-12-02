# 🤖 MockInterview AI

> **Full-Stack AI-Powered Voice Interview Platform** built with **Next.js (App Router), React, TypeScript, Reactstrap, React Icons, MongoDB, OpenRouter & Razorpay**.

---

## ✨ Features

- 🎙️ **AI Voice Interview** — Real-time Web Speech API voice recognition with Text-to-Speech AI interviewer
- 📄 **PDF Resume Analysis** — Upload PDF resume → in-memory `pdfjs-dist` extraction + AI auto-fills role, skills & projects
- 🧠 **Smart Question Generation** — OpenRouter (`openai/gpt-4o-mini`) personalized Technical & HR questions
- 📊 **Performance Analytics** — Confidence, Communication & Correctness scores + Recharts trend + downloadable PDF report
- 🏦 **Credit System** — Razorpay checkout & server-side verified credit top-ups
- 📜 **Interview History** — Full history with detailed question-wise feedback reports
- 🔐 **Auth System** — Firebase Google OAuth + HTTP-only JWT cookie session

---

## 🛠️ Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router) + React 19 + TypeScript |
| UI & Icons | Reactstrap + Bootstrap 5 + React Icons + CSS Modules |
| State Management | Redux Toolkit + React Redux |
| Animations & Charts | Motion (`motion/react`), Recharts, `react-circular-progressbar` |
| PDF Tools | `pdfjs-dist` (resume parsing), `jsPDF` + `jspdf-autotable` (report export) |
| Database | MongoDB + Mongoose |
| Auth | Firebase Google OAuth + JWT (`jsonwebtoken`, HTTP-only cookies) |
| AI & Payments | OpenRouter (`openai/gpt-4o-mini`), Razorpay |

---

## 📁 Project Structure

```text
src/
├── app/
│   ├── api/                        # Next.js Backend Route Handlers
│   │   ├── auth/
│   │   │   ├── google/route.ts
│   │   │   └── logout/route.ts
│   │   ├── user/
│   │   │   └── current-user/route.ts
│   │   ├── interview/
│   │   │   ├── resume/route.ts
│   │   │   ├── generate-questions/route.ts
│   │   │   ├── submit-answer/route.ts
│   │   │   ├── finish/route.ts
│   │   │   ├── get-interview/route.ts
│   │   │   └── report/[id]/route.ts
│   │   └── payment/
│   │       ├── order/route.ts
│   │       └── verify/route.ts
│   ├── auth/page.tsx
│   ├── history/page.tsx
│   ├── interview/page.tsx
│   ├── pricing/page.tsx
│   ├── report/[id]/page.tsx
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── api/                            # Client-side Axios helpers
├── components/
│   ├── auth/                       # AuthClient, AuthModel (+ CSS Modules)
│   ├── common/                     # Navbar, Footer, Timer (+ CSS Modules)
│   └── interview/                  # Step1SetUp, Step2Interview, Step3Report (+ CSS Modules)
├── lib/                            # DB connection cache, JWT auth helper, OpenRouter, Razorpay, plans
├── models/                         # Mongoose models (User, Interview, Payment)
├── redux/                          # store, userSlice, StoreProvider
├── types/                          # Shared TypeScript interfaces & global declarations
└── utils/                          # Firebase client config
public/
├── img1.png
├── images/
└── videos/
```

---

## 🚀 Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in your credentials:

```env
MONGODB_URL=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key
OPENROUTER_API_KEY=your_openrouter_api_key
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
NEXT_PUBLIC_RAZORPAY_KEY_ID=your_razorpay_key_id
NEXT_PUBLIC_FIREBASE_APIKEY=your_firebase_api_key
```

### 3. Run Development Server

```bash
npm run dev
```

Open `http://localhost:3000`.

### 4. Verify Typecheck, Lint & Production Build

```bash
npm run typecheck
npm run lint
npm run build
```
