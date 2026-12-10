# Code0 Usage Log

Each entry records a task actually performed with Code0 (CodeZero VS Code extension).

## Activity 1: Project understanding and architecture

| Field | Details |
|---|---|
| Activity | Asked Code0 to inspect the initial project structure, explain each client/server folder, and suggest missing pieces for a maintainable MERN app. Told it not to change files. |
| Development stage | Project setup (Phase 1) |
| Code0 assistance | Produced a folder-by-folder explanation and a list of suggested additions. Made no file changes (confirmed in its reply and by checking git status). |
| Independent verification | Compared its output with the actual folders in VS Code Explorer. Found that its "missing folders" were ones I had already created but which are empty, so it likely could not see them. Accepted the error-handling, DB-connection and testing suggestions. Rejected services/validations folders, Docker, CI and structured logging as overengineering for this project. |
| Final outcome | Architecture confirmed as suitable. Accepted suggestions are scheduled for Phases 2, 3, 7 and 8. Evidence: screenshots/code0-activity1.png |

Note: Code0 needed the GitHub Copilot CLI installed and signed in before it would respond. This was fixed by installing Copilot CLI (v1.0.124).