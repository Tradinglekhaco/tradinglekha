# Archived AI Coach Engine & Diagnostics

This folder contains components, schemas, and API handlers previously used for the experimental AI Coach and Execution Diagnostics features:

- `api/route.ts`: OpenAI inference handler that analyzed trade histories for behavioral leaks, plan adherence, and verdict summaries.
- `components/coach-client.tsx`: Interactive AI Coach chat/diagnosis interface.
- `components/page.tsx`: The `/dashboard/ai-coach` page container.
- `components/execution-diagnostics.tsx`: The diagnostics widget formerly embedded on the analytics page.

### Note:
These files are safely archived here so they do not slow down page loading or active routing for real users. They can be re-imported and re-enabled in future releases if desired.
