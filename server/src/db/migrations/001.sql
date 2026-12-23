CREATE TABLE IF NOT EXISTS plans (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), "workspaceId" uuid NOT NULL,
 title varchar(160) NOT NULL, department varchar(100), location varchar(160) NOT NULL,
 "workMode" text CHECK ("workMode" IN ('remote','hybrid','onsite')),
 "experienceRange" varchar(80), "salaryMin" numeric(14,2), "salaryMax" numeric(14,2), currency varchar(3),
 description varchar(5000) NOT NULL, "requiredSkills" text[] NOT NULL CHECK(cardinality("requiredSkills") BETWEEN 1 AND 40),
 deadline date NOT NULL, status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','active','closed')),
 "createdAt" timestamptz NOT NULL DEFAULT now(), "updatedAt" timestamptz NOT NULL DEFAULT now(),
 "publishedSlug" varchar(64) UNIQUE,
 CHECK("salaryMin" >= 0 AND "salaryMax" >= 0 AND "salaryMin" <= "salaryMax"),
 CHECK(("salaryMin" IS NULL AND "salaryMax" IS NULL) OR currency IS NOT NULL),
 CHECK("publishedSlug" IS NULL OR status='active')
);
CREATE TABLE IF NOT EXISTS tasks (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), "planId" uuid REFERENCES plans NOT NULL,
 title varchar(200) NOT NULL, description varchar(2000) NOT NULL DEFAULT '',
 "dueDate" date, status text NOT NULL DEFAULT 'todo' CHECK(status IN ('todo','in_progress','done')),
 position integer NOT NULL CHECK(position>=0), UNIQUE("planId",position)
);
CREATE TABLE IF NOT EXISTS activity (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), "planId" uuid REFERENCES plans NOT NULL,
 action varchar(200) NOT NULL, source text NOT NULL CHECK(source IN ('Claude MCP','user')),
 timestamp timestamptz NOT NULL DEFAULT now()
);
