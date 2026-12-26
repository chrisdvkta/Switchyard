# Deployment

One image holds the API and the web app. It applies migrations when it starts.

- **CI** (`.github/workflows/ci.yml`): lint, types, tests with PostgreSQL, web build
  and image build, on pull requests and branches.
- **CD** (`.github/workflows/cd.yml`): on `main`, the same checks, then the image is
  published to `ghcr.io`, then Render is told to deploy.

To deploy to Render:

1. Create a **private** Supabase Storage bucket.
2. In Render choose **New > Blueprint** and this repository. It reads `render.yaml`
   and asks for `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and `SUPABASE_BUCKET`.
3. Copy the deploy hook from the settings of the service into the GitHub Actions
   secret `RENDER_DEPLOY_HOOK_URL`.

| GitHub setting                                 | Kind      | Needed for                              |
| ---------------------------------------------- | --------- | --------------------------------------- |
| `RENDER_DEPLOY_HOOK_URL`                       | Secret    | Deploying. Without it, the step is skipped |
| `VITE_DEMO_EMAIL`, `VITE_DEMO_PASSWORD`        | Variables | The demo button in the published image (optional) |

Publishing to `ghcr.io` uses the token that GitHub Actions provides.

## More than one server process

Socket.io rooms and rate limit counters live in the memory of one process. Before
running several, add the Socket.io Redis adapter and a shared rate limit store.
