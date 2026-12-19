# Push the VIRAAM frontend to the project's GitHub repository

The finished VIRAAM monorepo is saved, exactly as it is now, to the GitHub repository already selected for this project.
After that, the repository holds the payer app, the trusted-contact app, the bank console, the design system, the shared packages and the README.

## Who it's for
- The VIRAAM team, who will plug in the real gateway and port the screens to Jetpack Compose.
- Jury and reviewers, who will read the public repository.

## Core features and experience
- One save puts the whole current codebase into the selected repository.
- Nothing in the code changes before the push. The user asked for no pre-push safety check.
- The README already explains how to run each app (`pnpm install`, `pnpm dev`) and how to switch from mock to the real API.

## User flow
1. Open the **"Save to GitHub"** button in the chat input box.
2. Choose the repository already selected for this project (the connected account: Suresh's GitHub).
3. Pick the branch (default: `main`) and confirm.
4. Open the repository on GitHub and check that `apps/`, `packages/` and `README.md` are there.

## UI/UX feel
Not applicable. No screens change.

## Implementation phases
- **Phase 1 (now):** push the current code as it is, through Save to GitHub, to the selected repository.
- **Phase 2:** build the trusted-contact web app and the payer simulator, then save again.
- **Phase 3:** optional public-release tidy-up: a privacy scan, a licence file, and GitHub issues for the backlog.

## Assumptions
- The push uses the platform's "Save to GitHub" feature. The GitHub connector is not used to write code.
- The target is the repository already selected for this project. The default branch is used unless one is chosen during the save.
- The code goes up unchanged, with no privacy scan, because the user chose to skip it. All data in it is fictional by design.
- Platform folders (`.git`, `.emergent`) are left as they are. `.pnpm-store` is already in `.gitignore`.
