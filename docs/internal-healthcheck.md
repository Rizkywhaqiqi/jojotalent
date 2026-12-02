# Internal readiness check

POST /api/internal/health with Authorization: Bearer <TALENT_HEALTHCHECK_TOKEN>.
Disabled by default; requires a dedicated server-only random token (at least 32 characters), VERCEL_ENV=production, and TALENT_ENABLED=false. All other requests return 404. Never put the token in a URL, GitHub, or client-side env. Configure it directly in Vercel only for a reviewed staged production deployment that does not assign the live domain. Do not promote the deployment for testing. Remove the token and retire the staged deployment after testing.

MySQL checks are read-only: verify identity, TLS cipher, required table names and existence of an active administrator. R2 uses HeadBucket only. Turnstile checks configuration presence, not actual challenge verification. No candidate records, credentials, or raw errors are returned. A passing check does not prove R2 writes, password authentication, RBAC, malware scanning, or full workflow integration. No HR schema or candidate record is modified. Preview environments deliberately return 404.
