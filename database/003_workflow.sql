-- Apply only to isolated jojo_recruitment after 001 and 002.
CREATE TABLE interviews (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 application_id BIGINT UNSIGNED NOT NULL,
 recruiter_id BIGINT UNSIGNED NOT NULL,
 scheduled_at DATETIME NOT NULL,
 interviewer VARCHAR(150) NOT NULL,
 location VARCHAR(150) NOT NULL,
 status ENUM('Scheduled','Completed','No show','Cancelled') NOT NULL DEFAULT 'Scheduled',
 note VARCHAR(1000) NOT NULL DEFAULT '',
 INDEX ix_interview_application(application_id,status),
 FOREIGN KEY(application_id) REFERENCES applications(id),
 FOREIGN KEY(recruiter_id) REFERENCES recruiters(id)
);
CREATE TABLE employment_offers (
 application_id BIGINT UNSIGNED PRIMARY KEY,
 recruiter_id BIGINT UNSIGNED NOT NULL,
 salary DECIMAL(14,0) NOT NULL CHECK(salary>0),
 placement VARCHAR(150) NOT NULL,
 contract_type ENUM('PKWT','PKWTT') NOT NULL,
 start_date DATE NOT NULL,
 status ENUM('Draft','Sent','Accepted','Declined','Expired') NOT NULL DEFAULT 'Draft',
 FOREIGN KEY(application_id) REFERENCES applications(id),
 FOREIGN KEY(recruiter_id) REFERENCES recruiters(id)
);
CREATE TABLE talent_pool (
 application_id BIGINT UNSIGNED PRIMARY KEY,
 recruiter_id BIGINT UNSIGNED NOT NULL,
 note VARCHAR(500) NOT NULL,
 consent_reference VARCHAR(200) NOT NULL,
 consent_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(application_id) REFERENCES applications(id),
 FOREIGN KEY(recruiter_id) REFERENCES recruiters(id)
);
ALTER TABLE onboarding_transfers ADD COLUMN company VARCHAR(150),ADD COLUMN placement VARCHAR(150),ADD COLUMN start_date DATE,ADD COLUMN verified_by BIGINT UNSIGNED,ADD FOREIGN KEY(verified_by) REFERENCES recruiters(id);
CREATE TABLE workspace_settings (
 id TINYINT UNSIGNED PRIMARY KEY CHECK(id=1),
 name VARCHAR(100) NOT NULL,
 retention_days SMALLINT UNSIGNED NOT NULL CHECK(retention_days BETWEEN 1 AND 365)
);
CREATE TABLE workflow_audit (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 recruiter_id BIGINT UNSIGNED NOT NULL,
 application_id BIGINT UNSIGNED NULL,
 action VARCHAR(60) NOT NULL,
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(recruiter_id) REFERENCES recruiters(id),
 FOREIGN KEY(application_id) REFERENCES applications(id)
);
ALTER TABLE applications ADD INDEX ix_stage_id(stage,id);
