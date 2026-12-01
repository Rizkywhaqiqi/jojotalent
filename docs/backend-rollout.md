# Recruitment backend rollout — disabled by default

The root is still a simulated Kanban; /recruitment is the authenticated database-backed workspace, /career is public only when TALENT_ENABLED=true. Preview database access is blocked. Recruiter and Admin roles are group-wide; brand-level RBAC is not yet implemented. ADMIN creates/publishes/closes jobs; recruiters can manage stages. All real transitions are guarded and recorded transactionally. Real board uses accessible forms, not drag-and-drop yet. Hired does not create an employee.

Before enabling:
1. Make repository private, create isolated jojo_recruitment MySQL database and dedicated runtime user (no DDL, no other schemas); run 001_recruitment.sql using migration user. Provision initial Admin with bcrypt hash cost 12 via secure offline process; never store default passwords. Confirm TLS identity and account permissions.
2. Provision separate private R2 bucket with scoped object credentials; no public domain. Quarantined CVs cannot be downloaded. Implement malware scanning and clean-file release with least-privilege authorization before recruiters read CV. Review cleanup and orphan reconciliation.
3. Configure Turnstile site/secret and TURNSTILE_EXPECTED_HOSTNAME, WAF/IP rate limits, privacy notice including retention and deletion policy, plus scheduled cleanup of expired sessions/rate limits. Public submissions require explicit consent and valid challenge. Account login throttling exists; add edge IP limits before launch.
4. Add integration tests against isolated MySQL, concurrency and browser tests, verify production region. Keep TALENT_ENABLED=false until approved. Do not use real applicants during testing.
5. Public website JOJO Group links to /career; cross-site API/branding integration and onboarding HRjj approval/idempotent transfer are not implemented. No HRjj credentials or writes are present. onboarding_transfers is reserved for future integration.
