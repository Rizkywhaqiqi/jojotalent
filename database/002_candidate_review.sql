-- Apply only in jojo_recruitment after 001.
CREATE TABLE candidate_reviews (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 application_id BIGINT UNSIGNED NOT NULL,
 recruiter_id BIGINT UNSIGNED NOT NULL,
 stage ENUM('Applied','Screening','Interview','Offering') NOT NULL,
 qualification TINYINT UNSIGNED NOT NULL CHECK (qualification BETWEEN 1 AND 5),
 experience TINYINT UNSIGNED NOT NULL CHECK (experience BETWEEN 1 AND 5),
 communication TINYINT UNSIGNED NOT NULL CHECK (communication BETWEEN 1 AND 5),
 readiness TINYINT UNSIGNED NOT NULL CHECK (readiness BETWEEN 1 AND 5),
 competency TINYINT UNSIGNED NOT NULL CHECK (competency BETWEEN 1 AND 5),
 note VARCHAR(1000) NOT NULL DEFAULT '',
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 INDEX ix_review(application_id,id),
 FOREIGN KEY(application_id) REFERENCES applications(id),
 FOREIGN KEY(recruiter_id) REFERENCES recruiters(id)
);
