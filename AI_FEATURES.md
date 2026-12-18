# InternConnect AI Features

## Overview

The AI tools are available to authenticated students at `/student/ai`. The backend uses the existing Express, JWT, role middleware, MongoDB, and Mongoose architecture. Gemini is called only from the server. Resume text is extracted in memory, contact details are redacted before provider submission, and raw extracted text is not persisted.

AI output is advisory. Resume analysis must be checked by the student, internship match scores are not hiring decisions, and the system does not approve or reject applicants.

## Setup

1. Install server dependencies from the repository root:

   ```sh
   cd server
   npm install
   ```

2. Copy `server/.env.example` to `server/.env` and set `MONGODB_URI`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `CLIENT_URL`, and `GEMINI_API_KEY`. `GEMINI_MODEL` defaults to `gemini-3.5-flash-lite` and can be changed to a model available to the Google AI project.

3. Install and run the frontend:

   ```sh
   cd client
   npm install
   npm run dev
   ```

4. Run the server in a separate terminal:

   ```sh
   cd server
   npm run dev
   ```

Set client `VITE_API_URL` to the backend API origin plus `/api` when the backend is not at `http://localhost:5000/api`.

## API

Every `/api/ai` endpoint requires a valid existing JWT and the `student` role. AI routes are limited to 10 requests per 15 minutes per client IP. Resume uploads are PDF-only and limited to 5 MB.

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/ai/analyze-resume` | Multipart `resume` PDF; extracts categories, quality score, gaps, and actionable feedback. |
| `GET` | `/api/ai/recommendations` | Return the student's saved recommendations, filtering out internships no longer active, approved, and open. |
| `GET` | `/api/ai/recommendations?refresh=true` | Recompute and persist up to 8 recommendations. |
| `POST` | `/api/ai/skill-gap` | Compare skills with `{ "internshipId": "...", "learningGoals": ["..."] }`; an active internship is required. |
| `POST` | `/api/ai/learning-roadmap` | Same generation contract as skill-gap analysis. |
| `PATCH` | `/api/ai/learning-roadmap/:roadmapId/tasks/:taskId` | Set task progress with `{ "completed": true }`. |
| `GET` | `/api/ai/history` | Return the authenticated student's recent resume analyses, recommendations, and roadmaps. |

The skill-gap and roadmap endpoints also accept a manually selected target with `{ "requiredSkills": ["React", "TypeScript"], "targetTitle": "Frontend Intern", "learningGoals": [] }`. Required skills are bounded to 30 entries.

Recommendation scores are calculated outside Gemini: 80% required-skill fit and 20% lexical overlap between explicit profile interests and role context. Skill aliases are canonicalized and related frameworks receive partial credit. If no interests are set, the skill-fit score is used. Gemini only explains the calculated result; its explanation does not change the score.

## Database

Three collections are added automatically by Mongoose when first written:

- `ResumeAnalysis`: student association, extracted categories, quality score, strengths, weaknesses, missing sections, suggestions, project ideas, timestamp. Raw resume text is not stored.
- `AIRecommendation`: one current ranked result per student, with internship references, calculated scores, matched/missing skills, and explanation.
- `LearningRoadmap`: per-student target, readiness, missing and additional skills, generated tasks, and completion timestamps.

The existing `User` schema gains `interests: [String]`; it is editable in the student profile. No migration is required for existing MongoDB documents.

## Security and operations

- Keep `GEMINI_API_KEY` only in the backend environment; never set it as a `VITE_` variable.
- Existing resumes are no longer served through a public `/uploads` static mount. Student downloads require student authentication; company downloads require ownership of the internship application. The generic application-detail route is limited to the applicant, listing company, or admin.
- The AI resume endpoint processes its file in memory. The pre-existing profile upload still supports PDF/DOC/DOCX on disk for existing application workflows; those files are not publicly served.
- Local disk uploads are ephemeral on most serverless hosts. For production resume uploads, configure persistent private object storage or a persistent volume before relying on the legacy upload flow.
- Configure exact frontend origin in `CLIENT_URL`, use HTTPS in production, and set all existing JWT/Mongo secrets as backend host environment variables.

## Deployment

The current `vercel.json` builds only the Vite static client. Deploy the client to Vercel with `VITE_API_URL=https://<backend-host>/api`. Deploy `server/` separately to a Node.js host that supports a persistent MongoDB connection, set backend environment variables there, and set `CLIENT_URL` to the Vercel origin. Do not deploy the Gemini key to Vercel's client build environment.

Before production, use private persistent storage for legacy resume uploads and add automated integration tests against a staging MongoDB and a mocked Gemini provider. The current AI request throttle is in-memory; use a shared store if deploying multiple backend instances.

## Tests

Run the deterministic matching unit tests with `cd server && npm test`. Frontend production build: `cd client && npm run build`. The repository does not currently have an end-to-end test harness; validate authentication, uploads, provider errors, database persistence, and legacy workflows in a staging environment before deployment.