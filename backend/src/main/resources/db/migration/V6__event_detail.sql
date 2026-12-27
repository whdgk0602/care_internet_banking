-- Menu finding events carry one short detail: how the destination was picked, the off-route screen title, or the tap count.
ALTER TABLE guide_event ADD COLUMN detail VARCHAR(40);
