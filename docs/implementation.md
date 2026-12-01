# Implementation phases

This branch is a frontend prototype with simulated candidates and in-memory interaction only. No real recruitment submissions, credentials, CVs, database or HRIS integration. Keep deployment private until access controls are implemented.

Next: isolated MySQL schema with jobs, candidates, applications, stage_events, recruiter roles, interviews, assessments and onboarding transfer ledger; server-side RBAC and scoped queries; private R2 CV storage, malware checks, consent and retention; public career API with rate limits and Turnstile; auditable stage transitions and idempotent approved HRjj onboarding. Never allow public clients direct HRIS access. No automatic employee creation.
