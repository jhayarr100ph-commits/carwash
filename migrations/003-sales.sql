CREATE TABLE sales(id TEXT PRIMARY KEY, no INTEGER NOT NULL UNIQUE, date TEXT NOT NULL, time TEXT, customer TEXT, items TEXT NOT NULL, total INTEGER NOT NULL, cash INTEGER NOT NULL, voided INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL);
CREATE INDEX sales_date ON sales(date);
INSERT INTO settings VALUES('shop_name','Lola''s Store'),('shop_info','');
