ALTER TABLE rooms ADD COLUMN IF NOT EXISTS room_no VARCHAR(20);
UPDATE rooms SET room_no = block || '-' || floor || '-' || room_id WHERE room_no IS NULL;
ALTER TABLE rooms ALTER COLUMN room_no SET NOT NULL;
-- Add unique constraint if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'unique_room_no'
    ) THEN
        ALTER TABLE rooms ADD CONSTRAINT unique_room_no UNIQUE (room_no);
    END IF;
END $$;
