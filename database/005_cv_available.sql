-- Apply once to jojo_recruitment only, before deploying the new application.
-- Backup first. Add enum value at the end to preserve existing enum indexes.
-- Do not promote any historical quarantined or rejected documents automatically.
USE jojo_recruitment;
ALTER TABLE candidate_documents MODIFY scan_status ENUM('QUARANTINED','CLEAN','REJECTED','AVAILABLE') NOT NULL DEFAULT 'QUARANTINED';
ALTER TABLE applications MODIFY cv_status ENUM('QUARANTINED','CLEAN','REJECTED','AVAILABLE') NOT NULL DEFAULT 'QUARANTINED';
SHOW COLUMNS FROM candidate_documents LIKE 'scan_status';
SHOW COLUMNS FROM applications LIKE 'cv_status';
