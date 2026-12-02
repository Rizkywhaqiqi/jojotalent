# Candidate portal migration 004

Run once as avnadmin in HeidiSQL against jojo_recruitment after 001–003; keep TALENT_ENABLED=false. Backup first. DDL is not transactional; if a statement fails, stop and inspect before retrying. Expect 20 tables.

NIK is a 16-digit string normalized server-side and indexed as a keyed HMAC-SHA256 binary digest, not plaintext or a raw SHA hash. Keep a stable dedicated HMAC key in server secrets and plan key rotation before changing it. This migration deliberately does not retain a reversible NIK; ownership verification and onboarding identity collection must be designed separately. Database uniqueness does not verify identity.

Use separate candidate sessions, secure cookies, bcrypt, throttling, verified contact recovery and ownership checks. Update/clear verification timestamps when contacts change. No KTP files. Only versioned PDF CV objects, private R2, 1.5 MiB maximum, quarantine by default. Existing applications remain intact. For new submissions, require authenticated candidate, both foreign keys, matching CV snapshot and complete required profile; select the CV version server-side. The existing email/job uniqueness and required application email remain until the legacy anonymous endpoint is retired, so use an email in the candidate profile before applying. A shared email can still conflict on the same job. No automatic migration of legacy identities.

This is schema only: registration, login, recovery delivery, applicant portal, actual scan, notifications and retention enforcement are not yet implemented. No change to other HR schemas. Update readiness check to include the new tables before activation.
