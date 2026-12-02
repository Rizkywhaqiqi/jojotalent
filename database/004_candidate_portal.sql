-- 004_candidate_portal.sql
-- MySQL 8.4. Run ONCE as migration administrator after 001-003.
-- Keep TALENT_ENABLED=false. Back up jojo_recruitment first.
-- MySQL DDL implicitly commits; stop on first error, do not blindly rerun.
USE `jojo_recruitment`;

CREATE TABLE candidate_accounts (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 nik_hash BINARY(32) NOT NULL COMMENT 'HMAC-SHA256 of normalized 16-digit NIK; server key only',
 password_hash VARCHAR(100) NOT NULL,
 active BOOLEAN NOT NULL DEFAULT TRUE,
 consent_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 privacy_version VARCHAR(32) NOT NULL,
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 UNIQUE KEY uq_candidate_nik (nik_hash)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE candidate_profiles (
 candidate_id BIGINT UNSIGNED PRIMARY KEY,
 full_name VARCHAR(150) NOT NULL,
 phone VARCHAR(30) NOT NULL,
 email VARCHAR(254) NULL,
 email_verified_at DATETIME NULL,
 phone_verified_at DATETIME NULL,
 birth_place VARCHAR(100) NULL,
 birth_date DATE NULL,
 gender ENUM('MALE','FEMALE','UNDISCLOSED') NULL,
 domicile VARCHAR(255) NULL,
 education VARCHAR(100) NULL,
 experience TEXT NULL,
 updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 FOREIGN KEY (candidate_id) REFERENCES candidate_accounts(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE candidate_sessions (
 token_hash BINARY(32) PRIMARY KEY,
 candidate_id BIGINT UNSIGNED NOT NULL,
 expires_at DATETIME NOT NULL,
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 INDEX ix_candidate_session_expiry (expires_at),
 INDEX ix_candidate_session_owner (candidate_id),
 FOREIGN KEY (candidate_id) REFERENCES candidate_accounts(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE candidate_documents (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 candidate_id BIGINT UNSIGNED NOT NULL,
 object_key VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 mime_type VARCHAR(40) NOT NULL DEFAULT 'application/pdf',
 size_bytes INT UNSIGNED NOT NULL,
 scan_status ENUM('QUARANTINED','CLEAN','REJECTED') NOT NULL DEFAULT 'QUARANTINED',
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE KEY uq_candidate_cv_object (object_key),
 UNIQUE KEY uq_candidate_cv_owner (candidate_id,id),
 INDEX ix_candidate_cv_latest (candidate_id,created_at,id),
 CHECK (size_bytes BETWEEN 5 AND 1572864),
 CHECK (mime_type='application/pdf'),
 FOREIGN KEY (candidate_id) REFERENCES candidate_accounts(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE candidate_login_limits (
 subject_hash BINARY(32) PRIMARY KEY,
 attempts INT UNSIGNED NOT NULL DEFAULT 0,
 expires_at DATETIME NOT NULL,
 INDEX ix_candidate_limit_expiry (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE candidate_notifications (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 candidate_id BIGINT UNSIGNED NOT NULL,
 title VARCHAR(150) NOT NULL,
 message VARCHAR(1000) NOT NULL,
 read_at DATETIME NULL,
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 INDEX ix_candidate_notification_owner (candidate_id,read_at,id),
 FOREIGN KEY (candidate_id) REFERENCES candidate_accounts(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE candidate_recovery_tokens (
 token_hash BINARY(32) PRIMARY KEY,
 candidate_id BIGINT UNSIGNED NOT NULL,
 purpose ENUM('VERIFY_EMAIL','VERIFY_PHONE','RESET_PASSWORD') NOT NULL,
 expires_at DATETIME NOT NULL,
 used_at DATETIME NULL,
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 INDEX ix_candidate_recovery_expiry (expires_at),
 INDEX ix_candidate_recovery_owner (candidate_id,purpose),
 FOREIGN KEY (candidate_id) REFERENCES candidate_accounts(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Existing applications are preserved (NULL links for legacy applications).
-- New portal submissions must set both links and snapshot existing contact/CV fields.
-- Keep legacy uq_job_email until legacy submission endpoint is retired.
ALTER TABLE applications
 ADD COLUMN candidate_id BIGINT UNSIGNED NULL,
 ADD COLUMN candidate_document_id BIGINT UNSIGNED NULL,
 ADD UNIQUE KEY uq_job_candidate (job_id,candidate_id),
 ADD INDEX ix_candidate_application_doc (candidate_id,candidate_document_id),
 ADD CONSTRAINT fk_application_candidate FOREIGN KEY (candidate_id) REFERENCES candidate_accounts(id) ON DELETE RESTRICT,
 ADD CONSTRAINT fk_application_candidate_cv FOREIGN KEY (candidate_id,candidate_document_id) REFERENCES candidate_documents(candidate_id,id) ON DELETE RESTRICT,
 ADD CONSTRAINT ck_application_candidate_links CHECK (
 (candidate_id IS NULL AND candidate_document_id IS NULL) OR
 (candidate_id IS NOT NULL AND candidate_document_id IS NOT NULL)
 );

-- Verification: expected total 20 base tables after migrations 001-004.
SELECT COUNT(*) AS total_tabel FROM information_schema.tables
WHERE table_schema='jojo_recruitment' AND table_type='BASE TABLE';
SHOW COLUMNS FROM applications;
SHOW INDEX FROM applications;
