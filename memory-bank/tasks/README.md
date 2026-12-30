# Per-Task / Feature Context (`memory-bank/tasks/`)

To prevent Git merge conflicts when multiple developers run AI coding agents in parallel, **do not** put in-progress feature notes inside `memory-bank/activeContext.md`.

Instead, create one short file per branch/ticket/feature:
- Naming: `<ticket-id>-<short-slug>.md` (e.g., `LMS-104-mentor-assignment.md`)
- Delete or move key lasting conclusions into `docs/adr/` or `memory-bank/systemPatterns.md` when the PR merges.

## Template
```markdown
# Task: <Title>
- **Owner / Branch:** <name> / `<branch>`
- **Status:** In Progress | Blocked | Ready for Review
- **Goal:** <1-2 sentences>
- **Files / Modules Touched:** <list>
- **Architecture / Diagram Updates:** <path or "none — justification">
- **Decisions / Gotchas Discovered:** <bullets>
- **Next Step:** <1 sentence>
```
