-- Run only against a newly provisioned jojo_recruitment database.
-- No cross-schema references or writes.
CREATE TABLE recruiters (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 email VARCHAR(254) NOT NULL UNIQUE,
 password_hash VARCHAR(100) NOT NULL,
 role ENUM('ADMIN','RECRUITER') NOT NULL DEFAULT 'RECRUITER',
 active BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE TABLE recruiter_sessions (
 token_hash CHAR(64) PRIMARY KEY,
 recruiter_id BIGINT UNSIGNED NOT NULL,
 expires_at DATETIME NOT NULL,
 INDEX ix_expiry(expires_at),
 FOREIGN KEY(recruiter_id) REFERENCES recruiters(id) ON DELETE CASCADE
);
CREATE TABLE login_limits (
 subject_hash CHAR(64) PRIMARY KEY,
 attempts INT UNSIGNED NOT NULL DEFAULT 0,
 expires_at DATETIME NOT NULL,
 INDEX ix_limit_expiry(expires_at)
);
CREATE TABLE jobs (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 title VARCHAR(120) NOT NULL, brand VARCHAR(80) NOT NULL,
 location VARCHAR(120) NOT NULL, employment VARCHAR(40) NOT NULL,
 description TEXT NOT NULL,
 status ENUM('DRAFT','PUBLISHED','CLOSED') NOT NULL DEFAULT 'DRAFT',
 created_by BIGINT UNSIGNED NOT NULL,
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 INDEX ix_jobs_status(status,created_at),
 FOREIGN KEY(created_by) REFERENCES recruiters(id)
);
CREATE TABLE applications (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 job_id BIGINT UNSIGNED NOT NULL,
 full_name VARCHAR(150) NOT NULL, email VARCHAR(254) NOT NULL,
 phone VARCHAR(30) NOT NULL, cv_key VARCHAR(255) NOT NULL,
 cv_status ENUM('QUARANTINED','CLEAN','REJECTED') NOT NULL DEFAULT 'QUARANTINED',
 stage ENUM('Applied','Screening','Interview','Offering','Hired','Rejected') NOT NULL DEFAULT 'Applied',
 consent_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE KEY uq_job_email(job_id,email),
 INDEX ix_stage(stage,created_at),
 FOREIGN KEY(job_id) REFERENCES jobs(id)
);
CREATE TABLE stage_events (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 application_id BIGINT UNSIGNED NOT NULL,
 recruiter_id BIGINT UNSIGNED NOT NULL,
 from_stage VARCHAR(20) NOT NULL, to_stage VARCHAR(20) NOT NULL,
 reason VARCHAR(160), note VARCHAR(500),
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 INDEX ix_application_history(application_id,created_at),
 FOREIGN KEY(application_id) REFERENCES applications(id),
 FOREIGN KEY(recruiter_id) REFERENCES recruiters(id)
);
CREATE TABLE onboarding_transfers (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 application_id BIGINT UNSIGNED NOT NULL UNIQUE,
 state ENUM('PENDING','TRANSFERRED','FAILED') NOT NULL DEFAULT 'PENDING',
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(application_id) REFERENCES applications(id)
);
