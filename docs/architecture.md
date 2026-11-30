# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

- Presentation tier decision: Use React 19 components under `octofit-tracker/frontend/src/components` and the shared `api/client.ts` helper for every API request. Keep loading, empty, error, and success states accessible in each capability view. Components own rendering only; the client owns API transport and base URL handling.
- Logic tier decision: Keep Express route handlers thin and implement validation, persistence, aggregation, and recommendation behavior in `octofit-tracker/backend/src/services/octofitService.ts`. Route handlers translate service results into HTTP responses and return deliberate `4xx` responses for invalid input or missing resources, reserving `500` responses for unexpected server failures.
- Data tier decision: Model users, teams, activities, and workouts with Mongoose under `octofit-tracker/backend/src/models`. Require meaningful fields and link users and teams through valid ObjectIds. Seed stable demo records idempotently under `octofit-tracker/backend/src/scripts/seed.ts` without deleting unrelated application data.
- Activity tracking approach: Validate `userId`, `teamId`, `type`, and `minutes` before writing. Confirm that both references exist, reject malformed ObjectIds with a `4xx`, calculate positive `points` from submitted minutes, set `occurredAt`, and expose activities through list and create operations.
- Team management approach: Require a team name and mascot, default `members` to an empty array, preserve submitted members in create and list responses, and reject a missing team name with `400`.
- Leaderboard approach: Aggregate activity `points` by team, sum all points for each team, sort descending, assign ranks starting at `1`, and return `teamName`, `totalPoints`, and `rank` for each entry.
- Workout suggestions approach: Find the requested user by email, use the user's fitness goal and most recent activity type to select matching workouts, include a reason for the first suggestion, and return a deliberate `4xx` such as `404` when no user exists.

## Test plan

Implement and verify one tier at a time. Stop at the first failing contract and fix that tier before expanding scope.

1. **Data tier**: Run `npm run test:data --prefix octofit-tracker/backend`. This verifies Mongoose required fields and object references, representative seed records, and idempotent seed behavior without deleting application data.
2. **API tier**: After the data contract passes, run `npm run test:api --prefix octofit-tracker/backend`. This verifies activity and team creation/listing, leaderboard ordering, workout matching, and deliberate `4xx` handling for invalid or missing resources.
3. **Presentation tier**: After the API contract passes, run `npm test --prefix octofit-tracker/frontend`. This verifies React routing, API data rendering, the shared API client, and accessible loading, empty, success, and error states for all capability views.
4. **Backend build**: Run `npm run build --prefix octofit-tracker/backend` to confirm the Express and Mongoose implementation type-checks.
5. **Frontend build**: Run `npm run build --prefix octofit-tracker/frontend` to confirm the React application and Vite configuration compile for production.
