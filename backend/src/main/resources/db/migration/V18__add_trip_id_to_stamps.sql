-- V18: 여행 완료 스탬프 대상(trip_id) 컬럼 추가 (#14)
--
-- 여행(Trip)을 마쳤을 때 여권에 발급되는 도장을 모임/코스 스탬프와 구분하고,
-- 동일 여행에 대한 중복 발급을 안전하게 방지하기 위해 trip_id 를 저장한다.

ALTER TABLE stamps ADD COLUMN IF NOT EXISTS trip_id BIGINT;

CREATE INDEX IF NOT EXISTS idx_stamps_user_trip ON stamps (user_id, trip_id);
