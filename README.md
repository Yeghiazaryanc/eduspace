# EduSpace — Full-Stack Learning Management System (LMS)

EduSpace is a production-oriented, full-stack Learning Management System built with **React, TypeScript, Node.js, Express, and PostgreSQL**. It provides multi-page, role-based workflows for **Students** and **Administrators**, featuring a clean SaaS interface (`Light` and `Neutral Zinc Dark` modes), automatic lesson completion tracking, network resilience, performance optimization, and automated testing.

---

## Key Features

### Student Experience
- **Multi-Page SaaS Views:** Dedicated routes for Landing (`/`), Explore Catalog (`/courses`), My Learning (`/my-learning`), Classroom Player (`/courses/:id`), and Profile (`/profile`), built with `lucide-react` icons and `Inter` typography.
- **Category, Level & Debounced Search:** Server-side filtering by category (`Frontend`, `Backend`, `System Design`, `DevOps`, `CS Core`), difficulty level, and real-time search with `500ms` debouncing, URL query sync, and automatic cancellation of stale network requests.
- **Automatic Lesson Completion (`90%` / Video End):** Powered by the YouTube IFrame Player API (`setInterval` playback tracking + `YT.PlayerState.ENDED`) to automatically mark lessons completed at `90%` watched or video completion without manual button clicks, paired with client/database idempotency (`ref` guard + `UNIQUE(user_id, lesson_id)` with `ON CONFLICT DO NOTHING`).
- **Continue Learning & Enrollment Flow:** Tracks `completed_lessons_count`, `total_lessons_count`, `progress_percentage`, and the next unfinished lesson on `/my-learning`, with instant enrollment and unenrollment.
- **Community Engagement:** Optimistic course liking with automatic snapshot rollback on failure, and paginated comment threads (`Load More`).
- **Profile & Preferences:** Instant multipart avatar uploads (with client/server validation), profile editing, and persistent `Light` / `Neutral Zinc Dark` theme synchronization across devices.
- **Smart Notifications:** Visibility-aware notification polling with mark-all-read and clear actions.
- **1-Click Demo Access:** Instant `Demo as Student` and `Demo as Admin` sign-in actions for quick evaluation without manual credential entry.

### Admin Capabilities (`/admin`)
- **Platform KPIs:** Aggregated metrics for total courses, students, lessons, and active enrollments.
- **Courses Data Table & Modals:** Full course `CRUD` via modals (`Create`, `Edit`, `Delete` confirmation) and an interactive `Curriculum / Lessons` manager (`add`, `edit`, `delete`, ordering).

---

## Engineering & Architectural Highlights

- **Separation of Concerns (SOLID):** All asynchronous state, API communication, and business logic are isolated inside dedicated Custom Hooks (`useDashboard`, `useCourseDetails`, `useComments`, `useCourseActions`, `useNotifications`), keeping Page components thin and declarative.
- **Performance Optimizations:**
  - **Route-Based Code Splitting:** Implemented with `React.lazy` and `Suspense` to minimize initial bundle size and improve First Contentful Paint (FCP).
  - **Algorithmic Efficiency:** Replaced $O(N \times M)$ nested array lookups with a `Set`-backed $O(N)$ single-pass partitioning algorithm in `useDashboard`, zero-allocation `.reduce()` counting in `useNotifications`, and SQL-level filtering/indexing in PostgreSQL.
  - **CLS Prevention:** Implemented Skeleton Loading states (`CourseCardSkeleton`, dashboard/player skeletons) to prevent Cumulative Layout Shift during data fetches.
- **Network Resilience & Race Condition Protection:**
  - **Parallel Data Fetching:** Eliminated Request Waterfalls using `Promise.all` for independent API endpoints.
  - **`AbortController` Cleanup:** Prevents stale responses and Zombie State across rapid route changes, search queries, and background notification polling.
  - **Page Visibility API:** Pauses background notification polling when the browser tab is inactive to reduce server load and client battery usage.
  - **Centralized Axios Interceptors:** Automatic `Bearer` JWT injection, request timeouts, and global `401 Unauthorized` session recovery.
- **UX & Fault Tolerance:**
  - **Optimistic vs. Pessimistic UI:** Optimistic updates with snapshot rollback for low-risk actions (likes), and pessimistic confirmation for destructive actions (deletions).
  - **Error Boundaries:** Graceful runtime fallback UI preventing full application crashes.
- **Automated Testing:** Configured with **Vitest** and **React Testing Library** covering pure utility logic and DOM component rendering.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React, TypeScript, Vite, Tailwind CSS, React Router, Zustand, Axios, React Hot Toast |
| **Testing** | Vitest, React Testing Library, JSDOM, Jest-DOM |
| **Backend** | Node.js, Express, PostgreSQL, JWT Authentication, Multer |

---

## Project Structure

```text
eduspace/
├── client/                     # React + Vite + TypeScript Frontend
│   ├── src/
│   │   ├── components/         # Reusable UI components & __tests__
│   │   ├── hooks/              # Custom hooks (isolated business logic)
│   │   ├── pages/              # Route-level container pages (lazy-loaded)
│   │   ├── services/           # Centralized Axios instance & interceptors
│   │   ├── store/              # Zustand global stores (Auth, Theme)
│   │   ├── types/              # Shared TypeScript domain interfaces
│   │   └── utils/              # Pure helper functions & unit tests
│   ├── .env.example
│   └── package.json
├── server/                     # Node.js + Express + PostgreSQL Backend
│   ├── .env.example
│   └── package.json
├── .gitignore
└── README.md
```

---

## Getting Started

### Prerequisites
- **Node.js** (v18+ recommended)
- **PostgreSQL** (v14+ recommended)

### 1. Clone the Repository
```bash
git clone https://github.com/Yeghiazaryanc/eduspace.git
cd eduspace
```

### 2. Backend Setup
```bash
cd server
npm install
cp .env.example .env
# Update server/.env with your PostgreSQL credentials and JWT_SECRET
npm run dev
```

### 3. Frontend Setup
```bash
cd ../client
npm install
cp .env.example .env
# Ensure VITE_API_URL points to your running backend (default: http://localhost:3000)
npm run dev
```

### 4. Running Tests & Production Build
```bash
cd client
npx tsc --noEmit
npm run test     # Run Vitest unit & component test suite
npm run build    # Type-check with TypeScript and create optimized production bundle
```

---

## Roadmap & Production Enhancements

- **CI/CD Pipeline:** GitHub Actions workflow to enforce `tsc`, `vitest`, and `vite build` checks on every Pull Request.
- **Containerization:** Multi-stage `Dockerfile` and `docker-compose.yml` for reproducible deployment of Frontend (Nginx), Backend, and PostgreSQL.
- **Real-Time Architecture:** Migrate notification Short Polling to **Server-Sent Events (SSE)** or WebSockets.
- **Enterprise Auth Security:** Transition JWT storage from `localStorage` to `HttpOnly`, `Secure`, `SameSite=Strict` cookies with Refresh Token Rotation.
