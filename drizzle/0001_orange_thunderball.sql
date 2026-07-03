CREATE TABLE IF NOT EXISTS "concept_budgets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fiscal_year_id" uuid NOT NULL,
	"concept_id" uuid NOT NULL,
	"monthly_amount" numeric(12, 2) NOT NULL,
	"annual_total" numeric(12, 2),
	"actual_payment_month" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_budget_fiscal_year_concept" UNIQUE("fiscal_year_id","concept_id"),
	CONSTRAINT "chk_budget_payment_month" CHECK ("concept_budgets"."actual_payment_month" IS NULL OR ("concept_budgets"."actual_payment_month" >= 1 AND "concept_budgets"."actual_payment_month" <= 12))
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "monthly_actuals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fiscal_month_id" uuid NOT NULL,
	"concept_id" uuid NOT NULL,
	"actual_amount" numeric(12, 2) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_actual_fiscal_month_concept" UNIQUE("fiscal_month_id","concept_id")
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "concept_budgets" ADD CONSTRAINT "concept_budgets_fiscal_year_id_fiscal_years_id_fk" FOREIGN KEY ("fiscal_year_id") REFERENCES "public"."fiscal_years"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "concept_budgets" ADD CONSTRAINT "concept_budgets_concept_id_concepts_id_fk" FOREIGN KEY ("concept_id") REFERENCES "public"."concepts"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "monthly_actuals" ADD CONSTRAINT "monthly_actuals_fiscal_month_id_fiscal_months_id_fk" FOREIGN KEY ("fiscal_month_id") REFERENCES "public"."fiscal_months"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "monthly_actuals" ADD CONSTRAINT "monthly_actuals_concept_id_concepts_id_fk" FOREIGN KEY ("concept_id") REFERENCES "public"."concepts"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
