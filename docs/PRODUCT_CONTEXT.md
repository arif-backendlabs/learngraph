# LearnGraph product context

**Don't just get answers. Build understanding.**

LearnGraph is a proposed universal AI-powered adaptive learning platform that combines a traditional tutor application, a personalized knowledge graph and an adaptive learning engine.

## Problem hypotheses

- Learners can receive explanations from AI tutors without understanding the underlying concepts.
- When learners struggle, conversational tutors may repeat an explanation without finding gaps in prerequisite knowledge or incorrect mental models.
- Learners may lack reliable evidence that they can independently apply what they learned.

These hypotheses are open for investigation during Understand.

## Vision and audience

LearnGraph should identify what a learner struggles to understand, discover prerequisite knowledge gaps, adapt its teaching strategy, reassess understanding and maintain an evolving personalized knowledge graph.

The intended audience includes school students, university students, software engineers, working professionals and independent learners.

## Planned capabilities

### Learner onboarding

- Authentication and registration.
- Learner type, learning objectives, preferred learning language and existing proficiency.
- Preferred teaching approach, daily learning goals and weak subjects.
- Class and education board where applicable.

### Curriculum and learning paths

- Subject catalogue with chapter and concept selection.
- Custom learning topics and AI-generated personalized learning paths.
- Prerequisite knowledge graphs and graph-based learning recommendations.

### Interactive classroom

- Structured educational cards with concept explanations, real-world analogies, visual explanations, step-by-step explanations and practical examples.
- Up to five examples on demand.
- A “Teach me differently” option, plus controls to simplify the explanation, explain in depth or give guided hints.
- Text-based and image-based AI questions.

### Assessments

- Diagnostic assessments, multiple-choice questions, descriptive questions and application questions.
- Explain-it-back exercises and scheduled quizzes.
- Assessment marks, feedback and recommendations.

### Adaptive learning engine

- Detect misconceptions, identify missing prerequisites and traverse the prerequisite graph.
- Select adaptive teaching strategies, target remediation and reassess using different questions.
- Calculate mastery from evidence and track mastery confidence and evidence coverage.
- Manage learning session state and recommend the next action for the learner.

### Progress and engagement

- Interactive personalized knowledge graph and learning history.
- Views of weak concepts, mastered concepts and assessment performance.
- Revision recommendations, scheduled revision and daily curiosity content.

### Future features

- Parent monitoring with appropriate consent.
- Friend quiz challenges.
- Moderated collaborative study rooms.
- Mobile applications.

## Competition MVP

The approved MVP serves adult technical learners and uses consistent hashing followed by distributed caching as the two-session demonstration. A learner can take an optional diagnostic, receive targeted remediation and attempt a fresh reassessment. In the separate session, saved evidence and inspectable prerequisite relationships support a traceable recommendation. The initial pilot is restricted to adults aged 18 or older. The two-lesson boundary is specific to the MVP. [Approved MVP requirements and future roadmap](PRODUCT_REQUIREMENTS.md)

AI generates educational content and structured evaluation suggestions. The deterministic backend controls prerequisite traversal, mastery calculations, learning decisions, state transitions and persistence.

## Proposed technology

Evaluate all choices during Design.

- Web and backend — Next.js App Router and Route Handlers for REST APIs, strict TypeScript, Tailwind CSS and shadcn/ui.
- Data and validation — Supabase PostgreSQL, Auth and Storage, Drizzle ORM and Zod.
- Visualization — React Flow and Recharts.
- AI — OpenAI Responses API.
- Testing and delivery — Vitest, Playwright, GitHub Actions and Vercel for frontend and backend deployment.

Prefer a modular monolith and free-tier infrastructure. Avoid unnecessary microservices, Kafka, Redis, Kubernetes and dedicated graph databases. Evaluate support for live AI execution, caching validated public educational content and an explicitly labelled offline demo mode.
