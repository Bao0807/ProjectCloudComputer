-- Allow safe video replacement without deleting the existing READY S3 object before confirm
ALTER TABLE lecture_videos ADD COLUMN pending_s3_key VARCHAR(512);
ALTER TABLE lecture_videos ADD COLUMN pending_file_size_bytes BIGINT;
ALTER TABLE lecture_videos ADD COLUMN pending_content_type VARCHAR(100);

