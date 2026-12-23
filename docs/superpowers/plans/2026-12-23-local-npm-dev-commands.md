# Local npm Dev Commands Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Start backend and frontend with `npm run dev` from their own directories.

**Architecture:** Add a small `be/package.json` that runs Uvicorn through the existing root `.venv-build`. Keep the frontend package unchanged because its Vite `dev` script already exists.

**Tech Stack:** npm scripts, Python Uvicorn, Vite.

**Spec:** `docs/superpowers/specs/2026-12-23-fss-local-dev-commands-design.md`

## Global Constraints

- Keep backend on `127.0.0.1:8000`.
- Keep frontend on Vite's default `localhost:5173`.
- Add no dependencies.
- Preserve the existing local, uncommitted workspace.

## Review Focus

1. Running `npm run dev` from `be` must resolve root `.venv-build` even when repository path contains spaces.
2. Uvicorn must import `app.main:app` with `be` as its working directory.
3. Missing `.venv-build` must fail with a direct executable error, not start a wrong Python environment.
4. Backend port conflicts must remain visible instead of selecting a different API port.
5. The existing `fe` script must still use Vite and remain on port 5173.

---

### Task 1: Add the backend npm dev script

**Files:**
- Create: `be/package.json`
- Existing unchanged: `fe/package.json`

**Interfaces:**
- Consumes: root `.venv-build\Scripts\python.exe` and `app.main:app`.
- Produces: `npm run dev` from `be` starts Uvicorn with reload on `127.0.0.1:8000`.

- [x] **Step 1: Add the backend package script**

Create `be/package.json` with a `dev` script that runs:

```text
..\.venv-build\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Do not add dependencies or change `fe/package.json`.

- [x] **Step 2: Verify the npm script resolves Uvicorn**

Run from `be`: `npm run dev -- --help`

Expected: Uvicorn help prints and command exits successfully.

- [x] **Step 3: Verify both documented commands**

Run from `be`: `npm run dev`; check `http://127.0.0.1:8000/api/health`.

Run from `fe`: `npm run dev -- --host 127.0.0.1 --port 5173 --strictPort`.

Expected: backend health returns `{"status":"ok"}` and frontend serves `http://127.0.0.1:5173/`.
