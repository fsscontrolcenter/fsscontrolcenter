# Local Development Commands

## Intent

Let developers start each FSS Control Center service with `npm run dev` from its own directory.

## Approach

Add a minimal `be/package.json` with a `dev` script that runs Uvicorn through the existing root `.venv-build` environment. Keep `fe/package.json` unchanged because Vite already provides the requested command.

## Constraints

- Keep backend on `127.0.0.1:8000`.
- Keep frontend on Vite's default `localhost:5173`.
- Add no dependencies.
- Preserve the existing local, uncommitted workspace.

## Non-goals

- Cross-platform backend launch scripts.
- Dependency installation or environment creation.
- Launcher or deployment changes.
