-- Several sets on the same stage (one stage, two lives): every set stays its own appearance with its own
-- 持ち時間 / SE / setlist. 1 marks a set that followed on the same stage as the appearance before it;
-- such sets get their own box on the event page but count as one stage.
ALTER TABLE appearances ADD COLUMN same_stage INTEGER NOT NULL DEFAULT 0;
