require('dotenv').config();
const bcrypt = require('bcryptjs');
const { pool } = require('./src/config/db');

const BCRYPT_SALT_ROUNDS = 10;

const COURSES_DATA = [
    // --- FRONTEND (3) ---
    {
        title: 'React Architecture & Design Patterns',
        description:
            'Build maintainable React applications using compound components, custom hooks, atomic state selectors, and strict rendering boundaries.',
        category: 'Frontend',
        level: 'Intermediate',
        tech_stack: ['React', 'TypeScript', 'Zustand'],
        duration_hours: 14.5,
        lessons: [
            {
                title: 'React Rendering Model & Fiber Reconciliation',
                video_url: 'https://www.youtube.com/watch?v=Tn6-PIqc4UM',
                content:
                    '### Key Takeaways\n- Understand how React schedules renders via **Fiber**.\n- Avoid unnecessary reconciliation by keeping state colocated.\n- Use `React.memo` selectively only when profiling confirms a bottleneck.',
            },
            {
                title: 'State Architecture: Local vs. Server vs. Global Store',
                video_url: 'https://www.youtube.com/watch?v=O6P86uwfdR0',
                content:
                    '### State Boundaries\n- Keep form inputs and modal toggles in local state.\n- Use **Zustand atomic selectors** (`useStore(s => s.field)`) to prevent cascading re-renders.\n- Isolate async side effects inside custom hooks.',
            },
            {
                title: 'Effects, AbortController & Race Condition Prevention',
                video_url: 'https://www.youtube.com/watch?v=0ZJgIjIuY7U',
                content:
                    '### Safe Async Effects\n- Always clean up in-flight requests using `AbortController`.\n- Guard against stale closures when rapid route or search changes occur.\n- Separate event-driven actions from synchronization effects.',
            },
            {
                title: 'Compound Components & Scalable Folder Structure',
                video_url: 'https://www.youtube.com/watch?v=SqcY0GlETpg',
                content:
                    '### Composition Over Configuration\n- Replace bloated prop lists with composable sub-components.\n- Organize features by domain (`hooks/`, `services/`, `store/`, `types/`).\n- Enforce strict TypeScript contracts across component boundaries.',
            },
        ],
    },
    {
        title: 'Next.js App Router in Production',
        description:
            'Master React Server Components, streaming SSR, caching layers, server actions, and edge deployment strategies for production Next.js apps.',
        category: 'Frontend',
        level: 'Advanced',
        tech_stack: ['Next.js', 'React', 'SSR'],
        duration_hours: 16.0,
        lessons: [
            {
                title: 'App Router & React Server Components Mental Model',
                video_url: 'https://www.youtube.com/watch?v=Sklc_fQBmcs',
                content:
                    '### Server-First Rendering\n- Server Components execute exclusively on the server with **zero client JS bundle cost**.\n- Push `"use client"` directives down to the smallest interactive leaf nodes.\n- Pass serializable props across the server-client boundary.',
            },
            {
                title: 'Streaming, Suspense & Nested Layouts',
                video_url: 'https://www.youtube.com/watch?v=ZVnjOPwW4ZA',
                content:
                    '### Progressive Rendering\n- Stream slow database queries independently with `<Suspense>`.\n- Keep persistent navigation mounted across route transitions using `layout.tsx`.\n- Eliminate Layout Shift (CLS) with matched `loading.tsx` skeletons.',
            },
            {
                title: 'Caching, Revalidation & Full-Stack Deployment',
                video_url: 'https://www.youtube.com/watch?v=wm5gMKuwSYk',
                content:
                    '### Production Caching\n- Distinguish between Request Memoization, Data Cache, and Full Route Cache.\n- Use `revalidatePath` and `revalidateTag` for targeted invalidation after mutations.\n- Audit bundle sizes before shipping to production.',
            },
        ],
    },
    {
        title: 'GraphQL & Modern API Clients',
        description:
            'Design strongly typed GraphQL schemas, eliminate over-fetching, solve the N+1 problem with DataLoader, and manage normalized client caches.',
        category: 'Frontend',
        level: 'Intermediate',
        tech_stack: ['GraphQL', 'TypeScript', 'Apollo'],
        duration_hours: 11.5,
        lessons: [
            {
                title: 'GraphQL Core Concepts: Schema, Queries & Mutations',
                video_url: 'https://www.youtube.com/watch?v=eIQh02xuVw4',
                content:
                    '### Typed API Contracts\n- Define explicit object types, input types, and non-nullable fields in SDL.\n- Request only the exact fields required by each UI view.\n- Treat schema evolution as additive to avoid breaking clients.',
            },
            {
                title: 'Building Resolvers & Preventing N+1 Queries',
                video_url: 'https://www.youtube.com/watch?v=ZQL7tL2S0oQ',
                content:
                    '### Resolver Performance\n- Batch database lookups within a single event-loop tick using **DataLoader**.\n- Enforce query depth and complexity limits to prevent DoS attacks.\n- Authorize at the business logic layer, not only at the transport edge.',
            },
            {
                title: 'Normalized Caching & Optimistic Updates on the Client',
                video_url: 'https://www.youtube.com/watch?v=ed8SzALpx1Q',
                content:
                    '### Client Cache Mechanics\n- Store entities by `__typename` + `id` for automatic UI consistency.\n- Apply optimistic responses for instant UX with rollback on server rejection.\n- Generate TypeScript hooks automatically from GraphQL operations.',
            },
        ],
    },

    // --- BACKEND (3) ---
    {
        title: 'Node.js & Express REST APIs',
        description:
            'Engineer resilient Node.js backends covering the Event Loop, Express middleware pipelines, JWT auth, rate limiting, and PostgreSQL transactions.',
        category: 'Backend',
        level: 'Intermediate',
        tech_stack: ['Node.js', 'Express', 'PostgreSQL'],
        duration_hours: 15.0,
        lessons: [
            {
                title: 'Node.js Runtime, Libuv & Event Loop Internals',
                video_url: 'https://www.youtube.com/watch?v=ENrzD9HAZK4',
                content:
                    '### Non-Blocking I/O\n- Never block the single-threaded **Event Loop** with heavy synchronous CPU loops.\n- Understand microtasks (`Promise.then`, `process.nextTick`) vs. macrotask phases.\n- Offload CPU-bound workloads to Worker Threads or background queues.',
            },
            {
                title: 'Layered Express Architecture, Auth & Error Handling',
                video_url: 'https://www.youtube.com/watch?v=L72fhGm1tfE',
                content:
                    '### Clean Express Design\n- Separate Routing, Validation, Controllers, and Data Access layers.\n- Apply `verifyToken` and RBAC middlewares consistently on protected endpoints.\n- Route all unhandled errors to a single centralized error handler.',
            },
            {
                title: 'PostgreSQL Connection Pools & ACID Transactions',
                video_url: 'https://www.youtube.com/watch?v=Oe421EPjeBE',
                content:
                    '### Safe Database Operations\n- Always parameterize queries (`$1, $2`) to eliminate SQL Injection.\n- Wrap multi-step writes in `BEGIN / COMMIT / ROLLBACK` with `client.release()` in `finally`.\n- Tune `pg.Pool` `max` and timeouts according to database capacity.',
            },
        ],
    },
    {
        title: 'NestJS Enterprise Architecture',
        description:
            'Structure large-scale TypeScript backends with NestJS Modules, Dependency Injection, Guards, Interceptors, Pipes, and clean domain boundaries.',
        category: 'Backend',
        level: 'Advanced',
        tech_stack: ['NestJS', 'TypeScript', 'DI'],
        duration_hours: 18.0,
        lessons: [
            {
                title: 'NestJS Core: Modules, Providers & Dependency Injection',
                video_url: 'https://www.youtube.com/watch?v=wqhNoDE6pb4',
                content:
                    '### Inversion of Control\n- Decouple services using constructor-based **Dependency Injection**.\n- Encapsulate domain features inside cohesive `@Module()` boundaries.\n- Inject interfaces/tokens so repositories can be mocked trivially in unit tests.',
            },
            {
                title: 'Request Lifecycle: Guards, Pipes & Interceptors',
                video_url: 'https://www.youtube.com/watch?v=GHTA143_b-s',
                content:
                    '### Execution Pipeline\n- Middleware $\\rightarrow$ Guards (Auth/RBAC) $\\rightarrow$ Interceptors (before) $\\rightarrow$ Pipes (DTO validation) $\\rightarrow$ Controller $\\rightarrow$ Exception Filters.\n- Validate every incoming payload using `class-validator` and `whitelist: true`.\n- Standardize logging and response shaping with Interceptors.',
            },
            {
                title: 'Testing & Production Readiness in NestJS',
                video_url: 'https://www.youtube.com/watch?v=TlB_eWDSMt4',
                content:
                    '### Enterprise Patterns\n- Write fast unit tests with `Test.createTestingModule` and E2E tests with Supertest.\n- Validate environment variables at boot time using schema validation.\n- Enable graceful shutdown hooks (`SIGTERM`) for zero-downtime deployments.',
            },
        ],
    },
    {
        title: 'PostgreSQL Indexing & Query Optimization',
        description:
            'Dive into PostgreSQL internals: B-Tree vs. GIN indexes, EXPLAIN ANALYZE execution plans, composite keys, locks, and high-throughput SQL patterns.',
        category: 'Backend',
        level: 'Advanced',
        tech_stack: ['PostgreSQL', 'SQL', 'Performance'],
        duration_hours: 13.5,
        lessons: [
            {
                title: 'Relational Modeling, Constraints & Data Integrity',
                video_url: 'https://www.youtube.com/watch?v=qw--VYLpxG4',
                content:
                    '### Schema First Principles\n- Enforce integrity at the database layer using `UNIQUE`, `CHECK`, and `FOREIGN KEY` constraints.\n- Use `ON DELETE CASCADE` deliberately where child rows cannot outlive parents.\n- Prefer `ON CONFLICT DO NOTHING` for idempotent writes.',
            },
            {
                title: 'B-Tree Indexes, Leftmost Prefix & EXPLAIN ANALYZE',
                video_url: 'https://www.youtube.com/watch?v=zsjvFFKOm3c',
                content:
                    '### Query Planning\n- Inspect real query cost with `EXPLAIN (ANALYZE, BUFFERS)`.\n- Understand why `Seq Scan` can outperform `Index Scan` on small tables.\n- Balance read speed gains against index **Write Amplification**.',
            },
            {
                title: 'Joins, LATERAL Subqueries & Avoiding N+1 Bottlenecks',
                video_url: 'https://www.youtube.com/watch?v=HXV3zeQKqGY',
                content:
                    '### High-Efficiency SQL\n- Replace application-side query loops with single set-based `JOIN` or `LATERAL` queries.\n- Use `unnest()` for bulk inserts instead of firing hundreds of individual `INSERT` statements.\n- Cast `COUNT(*)::int` in PostgreSQL to avoid `BIGINT` string serialization in Node.js.',
            },
        ],
    },

    // --- DEVOPS (1) ---
    {
        title: 'Docker, Nginx & CI/CD Pipelines',
        description:
            'Containerize full-stack applications with multi-stage Dockerfiles, reverse-proxy traffic with Nginx, and automate test/build pipelines in GitHub Actions.',
        category: 'DevOps',
        level: 'Intermediate',
        tech_stack: ['Docker', 'Nginx', 'GitHub Actions'],
        duration_hours: 12.0,
        lessons: [
            {
                title: 'Docker Containers, Layers & Multi-Stage Builds',
                video_url: 'https://www.youtube.com/watch?v=Gjnup-PuquQ',
                content:
                    '### Lean Production Images\n- Order `Dockerfile` instructions from least-frequently to most-frequently changed to maximize layer cache hits.\n- Use **multi-stage builds** to ship only compiled assets without devDependencies.\n- Never bake `.env` secrets into Docker images.',
            },
            {
                title: 'Docker Compose for Full-Stack Local & Staging Stacks',
                video_url: 'https://www.youtube.com/watch?v=3c-iBn73dDE',
                content:
                    '### Multi-Container Orchestration\n- Connect Frontend, Express API, and PostgreSQL over an isolated bridge network.\n- Persist database files via named volumes and define `healthcheck` probes.\n- Run containers as a non-root user for hardened security.',
            },
            {
                title: 'Nginx Reverse Proxy, Caching & TLS Termination',
                video_url: 'https://www.youtube.com/watch?v=9t9Mp0BGnyI',
                content:
                    '### Edge Traffic Control\n- Serve static Vite builds directly from Nginx while proxying `/api/*` to Node.js.\n- Configure `try_files $uri /index.html` for React Router SPA history fallback.\n- Apply Gzip/Brotli compression and security headers at the proxy layer.',
            },
            {
                title: 'Automated CI/CD Workflows with GitHub Actions',
                video_url: 'https://www.youtube.com/watch?v=R8_veQiYBjI',
                content:
                    '### Continuous Integration\n- Trigger `tsc`, `vitest`, and `vite build` automatically on every Pull Request.\n- Cache `npm` dependencies to keep pipeline feedback loops under 2 minutes.\n- Store deployment credentials exclusively in encrypted GitHub Secrets.',
            },
        ],
    },

    // --- CS CORE (1) ---
    {
        title: 'Data Structures & Algorithms in Practice',
        description:
            'Master fundamental algorithmic patterns—Sliding Window, Two Pointers, Hash Maps, Trees, and Graphs—with Big O, amortized analysis, and real-world systems context.',
        category: 'CS Core',
        level: 'Intermediate',
        tech_stack: ['Algorithms', 'Big O', 'TypeScript'],
        duration_hours: 20.0,
        lessons: [
            {
                title: 'Big O, Amortized Time & Memory Trade-Offs',
                video_url: 'https://www.youtube.com/watch?v=8hly31xKli0',
                content:
                    '### Complexity First Principles\n- Analyze both **Time Complexity** and **Space Complexity** for worst-case inputs.\n- Understand why dynamic array resizing achieves $O(1)$ **Amortized** push cost.\n- Account for CPU Cache locality when comparing contiguous arrays vs. linked lists.',
            },
            {
                title: 'Hash Maps, Sets & O(1) Lookups in Real Systems',
                video_url: 'https://www.youtube.com/watch?v=RBSGKlAvoiM',
                content:
                    '### Hash-Based Structures\n- Turn $O(N \\times M)$ nested loops into $O(N + M)$ passes using `Set` and `Map`.\n- Understand hash collisions and how Hash Flooding DoS attacks degrade lookups to $O(N)$.\n- Connect theory to production: Redis dictionaries and database Hash Joins.',
            },
            {
                title: 'Graphs, BFS & DFS Traversals',
                video_url: 'https://www.youtube.com/watch?v=09_LlHjoEiY',
                content:
                    '### Traversal Patterns\n- Use **BFS (Queue)** for shortest paths in unweighted graphs.\n- Use **DFS (Recursion / Stack)** for cycle detection, topological sort, and tree paths.\n- Track visited nodes to prevent infinite loops and Call Stack overflow.',
            },
            {
                title: 'Dynamic Programming: Memoization vs. Tabulation',
                video_url: 'https://www.youtube.com/watch?v=oBt53YbR9Kk',
                content:
                    '### Optimal Substructure\n- Identify overlapping subproblems by drawing the **Recursion Tree** first.\n- Start with top-down Memoization, then convert to bottom-up Tabulation to eliminate stack overhead.\n- Optimize space complexity from $O(N)$ to $O(1)$ whenever only the previous states are needed.',
            },
        ],
    },
];

async function seed() {
    const client = await pool.connect();

    try {
        console.log('🌱 Starting idempotent EduSpace database seed...');
        await client.query('BEGIN');

        // 1. Մաքրում ենք հին թեստային տվյալները և զրոյացնում SERIAL sequence-ները
        await client.query(`
            TRUNCATE TABLE
                notifications,
                lesson_completions,
                comments,
                course_likes,
                enrollments,
                lessons,
                courses,
                users
            RESTART IDENTITY CASCADE;
        `);

        // 2. Ստեղծում ենք Demo հաշիվները + 4 լրացուցիչ ուսանողներ՝ իրական սոցիալական ակտիվության համար
        const studentPassHash = await bcrypt.hash('DemoStudent123!', BCRYPT_SALT_ROUNDS);
        const adminPassHash = await bcrypt.hash('DemoAdmin123!', BCRYPT_SALT_ROUNDS);
        const peerPassHash = await bcrypt.hash('PeerPass123!', BCRYPT_SALT_ROUNDS);

        const usersToInsert = [
            {
                name: 'Armen Yeghiazaryan',
                email: 'student@eduspace.dev',
                password_hash: studentPassHash,
                role: 'student',
                theme: 'dark',
                avatar_url:
                    'https://ui-avatars.com/api/?name=Armen+Yeghiazaryan&background=2563EB&color=fff&bold=true',
            },
            {
                name: 'Alex Mercer',
                email: 'admin@eduspace.dev',
                password_hash: adminPassHash,
                role: 'admin',
                theme: 'dark',
                avatar_url:
                    'https://ui-avatars.com/api/?name=Alex+Mercer&background=4F46E5&color=fff&bold=true',
            },
            {
                name: 'Elena Rostova',
                email: 'elena.rostova@eduspace.dev',
                password_hash: peerPassHash,
                role: 'student',
                theme: 'dark',
                avatar_url:
                    'https://ui-avatars.com/api/?name=Elena+Rostova&background=0EA5E9&color=fff&bold=true',
            },
            {
                name: 'David Chen',
                email: 'david.chen@eduspace.dev',
                password_hash: peerPassHash,
                role: 'student',
                theme: 'light',
                avatar_url:
                    'https://ui-avatars.com/api/?name=David+Chen&background=10B981&color=fff&bold=true',
            },
            {
                name: 'Marcus Vance',
                email: 'marcus.vance@eduspace.dev',
                password_hash: peerPassHash,
                role: 'student',
                theme: 'dark',
                avatar_url:
                    'https://ui-avatars.com/api/?name=Marcus+Vance&background=8B5CF6&color=fff&bold=true',
            },
            {
                name: 'Sofia Petrova',
                email: 'sofia.petrova@eduspace.dev',
                password_hash: peerPassHash,
                role: 'student',
                theme: 'light',
                avatar_url:
                    'https://ui-avatars.com/api/?name=Sofia+Petrova&background=EC4899&color=fff&bold=true',
            },
        ];

        const userIdsByEmail = {};
        for (const u of usersToInsert) {
            const res = await client.query(
                `
                INSERT INTO users (name, email, password_hash, role, theme, avatar_url)
                VALUES ($1, $2, $3, $4, $5, $6)
                RETURNING id;
                `,
                [u.name, u.email, u.password_hash, u.role, u.theme, u.avatar_url]
            );
            userIdsByEmail[u.email] = res.rows[0].id;
        }

        const demoStudentId = userIdsByEmail['student@eduspace.dev'];
        const elenaId = userIdsByEmail['elena.rostova@eduspace.dev'];
        const davidId = userIdsByEmail['david.chen@eduspace.dev'];
        const marcusId = userIdsByEmail['marcus.vance@eduspace.dev'];
        const sofiaId = userIdsByEmail['sofia.petrova@eduspace.dev'];

        // 3. Տեղադրում ենք 8 ինժեներական դասընթացները և դրանց դասերը
        const createdCourses = [];
        for (const c of COURSES_DATA) {
            const courseRes = await client.query(
                `
                INSERT INTO courses (title, description, category, level, tech_stack, duration_hours)
                VALUES ($1, $2, $3, $4, $5, $6)
                RETURNING id, title;
                `,
                [c.title, c.description, c.category, c.level, c.tech_stack, c.duration_hours]
            );
            const courseId = courseRes.rows[0].id;

            const lessonIds = [];
            for (let i = 0; i < c.lessons.length; i++) {
                const l = c.lessons[i];
                const lessonRes = await client.query(
                    `
                    INSERT INTO lessons (course_id, title, video_url, content, order_index)
                    VALUES ($1, $2, $3, $4, $5)
                    RETURNING id;
                    `,
                    [courseId, l.title, l.video_url, l.content, i + 1]
                );
                lessonIds.push(lessonRes.rows[0].id);
            }

            createdCourses.push({ id: courseId, title: c.title, lessonIds });
        }

        // Կուրսերի ինդեքսները COURSES_DATA-ում՝
        // 0: React Architecture (4 lessons), 1: Next.js, 2: GraphQL,
        // 3: Node.js & Express (3 lessons), 4: NestJS, 5: PostgreSQL, 6: Docker, 7: DSA
        const reactCourse = createdCourses[0];
        const nextCourse = createdCourses[1];
        const graphqlCourse = createdCourses[2];
        const nodeCourse = createdCourses[3];
        const nestCourse = createdCourses[4];
        const pgCourse = createdCourses[5];
        const dockerCourse = createdCourses[6];
        const dsaCourse = createdCourses[7];

        // 4. Գրանցումներ (Enrollments)
        // Demo ուսանողը նախապես գրանցված է 2 դասընթացի վրա (React + Node.js)
        const enrollments = [
            // Demo student (Armen)
            [demoStudentId, reactCourse.id],
            [demoStudentId, nodeCourse.id],
            // Peer students՝ իրական students_count ստանալու համար
            [elenaId, reactCourse.id],
            [elenaId, nextCourse.id],
            [elenaId, pgCourse.id],
            [elenaId, dsaCourse.id],
            [davidId, nodeCourse.id],
            [davidId, nestCourse.id],
            [davidId, dockerCourse.id],
            [davidId, pgCourse.id],
            [marcusId, reactCourse.id],
            [marcusId, graphqlCourse.id],
            [marcusId, dockerCourse.id],
            [marcusId, dsaCourse.id],
            [sofiaId, nextCourse.id],
            [sofiaId, nodeCourse.id],
            [sofiaId, dsaCourse.id],
        ];

        for (const [userId, courseId] of enrollments) {
            await client.query(
                `
                INSERT INTO enrollments (user_id, course_id)
                VALUES ($1, $2)
                ON CONFLICT DO NOTHING;
                `,
                [userId, courseId]
            );
        }

        // 5. Ավարտված դասեր (Lesson Completions)
        // Demo ուսանողը React-ում ավարտել է 2/4 դաս (50%), Node.js-ում՝ 1/3 դաս (33%)
        const completions = [
            [demoStudentId, reactCourse.lessonIds[0]],
            [demoStudentId, reactCourse.lessonIds[1]],
            [demoStudentId, nodeCourse.lessonIds[0]],
            // Peer completions
            [elenaId, reactCourse.lessonIds[0]],
            [elenaId, pgCourse.lessonIds[0]],
            [davidId, dockerCourse.lessonIds[0]],
            [davidId, dockerCourse.lessonIds[1]],
        ];

        for (const [userId, lessonId] of completions) {
            await client.query(
                `
                INSERT INTO lesson_completions (user_id, lesson_id)
                VALUES ($1, $2)
                ON CONFLICT (user_id, lesson_id) DO NOTHING;
                `,
                [userId, lessonId]
            );
        }

        // 6. Լայքեր (Course Likes)
        const likes = [
            [demoStudentId, reactCourse.id],
            [demoStudentId, pgCourse.id],
            [elenaId, reactCourse.id],
            [elenaId, nextCourse.id],
            [elenaId, dsaCourse.id],
            [davidId, nodeCourse.id],
            [davidId, pgCourse.id],
            [davidId, dockerCourse.id],
            [marcusId, reactCourse.id],
            [marcusId, nestCourse.id],
            [marcusId, dsaCourse.id],
            [sofiaId, nextCourse.id],
            [sofiaId, graphqlCourse.id],
            [sofiaId, dsaCourse.id],
        ];

        for (const [userId, courseId] of likes) {
            await client.query(
                `
                INSERT INTO course_likes (user_id, course_id)
                VALUES ($1, $2)
                ON CONFLICT DO NOTHING;
                `,
                [userId, courseId]
            );
        }

        // 7. Մեկնաբանություններ (Comments)
        const comments = [
            [
                elenaId,
                reactCourse.id,
                'The breakdown of Zustand atomic selectors and AbortController cleanup immediately fixed two race conditions in my side project.',
            ],
            [
                marcusId,
                reactCourse.id,
                'Super clear explanation of why colocation beats throwing everything into global state.',
            ],
            [
                davidId,
                nodeCourse.id,
                'The PostgreSQL transaction pattern with client.release() in finally is gold. Essential for production Node APIs.',
            ],
            [
                sofiaId,
                nodeCourse.id,
                'Finally understood how the Event Loop handles microtasks vs timers under heavy I/O load.',
            ],
            [
                elenaId,
                pgCourse.id,
                'Running EXPLAIN (ANALYZE, BUFFERS) on our reporting queries dropped latency from 1.8s down to 22ms.',
            ],
            [
                davidId,
                dockerCourse.id,
                'Multi-stage Docker builds cut our Node container image size from 1.1GB down to 145MB.',
            ],
            [
                marcusId,
                dsaCourse.id,
                'Connecting Hash Maps directly to Redis internals and Hash Collision DoS makes the theory click.',
            ],
        ];

        for (const [userId, courseId, content] of comments) {
            await client.query(
                `
                INSERT INTO comments (user_id, course_id, content)
                VALUES ($1, $2, $3);
                `,
                [userId, courseId, content]
            );
        }

        // 8. Ծանուցումներ (Notifications) Demo ուսանողի համար
        await client.query(
            `
            INSERT INTO notifications (user_id, course_id, message, is_read)
            VALUES
                ($1, $2, 'Welcome to EduSpace! Pick up Lesson 3 in "React Architecture & Design Patterns".', FALSE),
                ($1, $3, 'A new lesson has been added to the "Node.js & Express REST APIs" course.', FALSE);
            `,
            [demoStudentId, reactCourse.id, nodeCourse.id]
        );

        await client.query('COMMIT');

        console.log('✅ Seed completed successfully!');
        console.log('   Demo Student: student@eduspace.dev / DemoStudent123!');
        console.log('   Demo Admin:   admin@eduspace.dev   / DemoAdmin123!');
        console.log(`   Seeded ${createdCourses.length} courses with lessons, enrollments, completions, likes & comments.`);
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('❌ Seed failed (rolled back):', error);
        process.exitCode = 1;
    } finally {
        client.release();
        await pool.end();
    }
}

seed();