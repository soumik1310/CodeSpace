# CodeSpace

**Code. Compile. Solve.**

**Live demo: [code-space-snowy.vercel.app](https://code-space-snowy.vercel.app/)**

A full-stack coding practice platform. Browse curated DSA problems, write and run code in the browser, submit against hidden test cases, track what you've solved, and ask an AI for hints when you're stuck. There's also a standalone compiler mode for running code with no problem attached.

---

## Features

- **Practice mode** — a searchable, filterable, paginated problem list (10 per page) with topic, difficulty and solved/unsolved filters, plus a live "x / y solved" counter
- **Compiler mode** — run code in multiple languages with custom input, no problem needed
- **In-browser editor** — Monaco editor with run and submit against visible and hidden test cases
- **Submission tracking** — every submission is stored with its verdict, runtime, memory and test cases passed, and solved problems are tracked per user
- **AI doubt assistant** — chat about the problem you have open and get hints without the full solution (powered by Groq)
- **Video solutions** — admins upload video editorials through Cloudinary
- **Authentication** — signup/login with JWT in HTTP-only cookies and bcrypt password hashing; Redis blacklists tokens on logout
- **Admin tools** — create, update and delete problems, and upload or delete video solutions
- **Light and dark theme** — one-click toggle that follows your OS setting by default
- **Animated landing page** — a dotted 3D globe that assembles itself on load, drifts and rotates, and scatters away from your cursor

---

## Tech stack

**Frontend**
- React 19 + Vite
- Redux Toolkit + React Redux
- React Router
- Tailwind CSS 4 + daisyUI
- Monaco Editor (`@monaco-editor/react`)
- React Hook Form + Zod
- HTML canvas for the globe animation

**Backend**
- Node.js + Express 5
- MongoDB + Mongoose
- Redis
- JWT + bcrypt
- Judge0 for code execution
- Groq (OpenAI-compatible API) for AI chat
- Cloudinary for video storage

---

## Project structure

```
.
├── backend/
│   ├── scripts/          # seed.js, problem sets, compiler test
│   └── src/
│       ├── config/       # MongoDB and Redis setup
│       ├── controllers/  # auth, problems, submissions, compiler, AI, video
│       ├── middleware/   # JWT auth and admin checks
│       ├── models/       # Mongoose schemas
│       ├── routes/       # Express routes
│       ├── utils/        # Judge0 helpers, validators
│       └── index.js      # entry point
└── frontend/
    └── src/
        ├── components/   # Globe, ModeSwitch, ThemeToggle, admin panels, chat...
        ├── hooks/        # useTheme and others
        ├── pages/        # Landing (login / sign up), Homepage, ProblemPage, Compiler, Admin
        ├── store/        # Redux store
        ├── index.css     # theme tokens (light and dark)
        └── landing.css   # login page styles
```

---

## API overview

| Base route    | Purpose                                              |
| ------------- | ---------------------------------------------------- |
| `/user`       | Register, login, logout, session check, admin signup |
| `/problem`    | Create, update, delete, list, fetch, solved list     |
| `/submission` | Run and submit code against a problem's test cases   |
| `/compiler`   | List languages and run code (compiler mode)          |
| `/ai`         | AI doubt-solving chat                                |
| `/video`      | Upload signature, save and delete video solutions    |

---

## Getting started

### Prerequisites

- Node.js 18+
- A MongoDB instance (local or Atlas)
- A Redis instance
- A [Groq API key](https://console.groq.com/keys) for the AI chat
- A Cloudinary account for video uploads
- Judge0: the public `https://ce.judge0.com` works for testing, or use your own or a RapidAPI key

### Backend

```bash
cd backend
npm install
cp .env.example .env     # on Windows: copy .env.example .env
```

Fill in `backend/.env`:

```
PORT=3000
FRONTEND_URL=http://localhost:5173

DB_CONNECT_STRING=
JWT_KEY=

REDIS_HOST=
REDIS_PORT=
REDIS_PASS=

GROQ_KEY=
GROQ_MODEL=llama-3.3-70b-versatile

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

JUDGE0_KEY=
JUDGE0_URL=https://ce.judge0.com
```

Start the server:

```bash
npm run dev      # auto-restarts on changes
# or
npm start
```

### Add problems

Load the starter problem set into your database:

```bash
node scripts/seed.js
```

To make an account an admin while seeding:

```bash
node scripts/seed.js --email you@example.com --make-admin
```

Re-running is safe: problems are matched by title and updated, not duplicated.

Other helper scripts:

```bash
node scripts/testCompiler.js     # check that your Judge0 setup can run code
npm run test:ai                  # check that your Groq key works
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The app runs at `http://localhost:5173` and talks to the backend at `http://localhost:3000`. The live site is deployed on Vercel. To point the frontend at a deployed backend, create `frontend/.env` with:

```
VITE_API_URL=https://your-backend-url
```

---

## Notes

- Never commit your `.env` file. Only `.env.example` belongs in the repo.
- Code execution depends on the Judge0 service. If a run fails with "Code runner is unavailable", the service is temporarily down or rate-limited; wait a minute and retry.

---

## License

ISC
