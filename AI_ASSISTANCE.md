# AI Assistance Disclosure

This document transparently discloses how **Google Antigravity** was used during the development of **Eventora (Event Discovery & Ticket Booking System)** for the Incubyte assessment.

## Division of Responsibilities

### Developer (MahaManisha)
- Defined all product requirements, milestone goals, and acceptance criteria.
- Made architectural, database, and UI/UX decisions.
- Configured and verified the MongoDB Atlas cluster (`eventora` and `eventora_test`) and managed local `.env` files.
- Reviewed all generated code, test results, screenshots, and documentation before approving changes.
- Managed GitHub repository setup, branch synchronization, and milestone sign-offs.

### AI Assistant (Google Antigravity)
- Assisted in breaking down requirements into incremental milestones (Authentication, Event Management, Booking Management, Frontend, Admin Analytics, Manage Users).
- Suggested Express/Mongoose/React/Tailwind architecture and TDD test structures.
- Generated backend and frontend implementation code, unit tests, and integration tests.
- Helped debug environment, database connection, transaction, and UI layout issues.
- Assisted with code refactoring, documentation (`README.md`, `TEST_REPORT.md`), and Git workflows.

## Conversation History (`prompts/`)
The original Google Antigravity session transcripts were copied into JSONL files, with sensitive credentials and local paths redacted for security, and are preserved in [`prompts/`](prompts/README.md):
- `prompts/antigravity-session-01.jsonl`
- `prompts/antigravity-session-02.jsonl`
- `prompts/antigravity-session-03.jsonl`
- `prompts/antigravity-session-04.jsonl`

- **ChatGPT conversation history**: Pending (not yet exported/included).

## Git History & Co-Authorship Transparency
- **22 commits** exist on `main` (`1eb2718` through `6d748f1`).
- **2 commits** (`9fa0558`, `6d748f1`) include an explicit `Co-authored-by:` trailer.
- **20 earlier commits** (`1eb2718` through `c47b44a`) were created without a `Co-authored-by:` trailer; existing commit history has been preserved without rewriting or force-pushing.
- All future AI-assisted commits will include the required `Co-authored-by:` trailer.
