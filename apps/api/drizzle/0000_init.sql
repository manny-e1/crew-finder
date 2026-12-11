CREATE TYPE "public"."application_status" AS ENUM('APPLIED', 'SHORTLISTED', 'CALLBACK', 'OFFERED', 'BOOKED', 'REJECTED');--> statement-breakpoint
CREATE TYPE "public"."department" AS ENUM('CAST', 'CREW');--> statement-breakpoint
CREATE TYPE "public"."flag_action" AS ENUM('none', 'close_post', 'delete_post');--> statement-breakpoint
CREATE TYPE "public"."flag_status" AS ENUM('open', 'dismissed', 'actioned');--> statement-breakpoint
CREATE TYPE "public"."gender" AS ENUM('MALE', 'FEMALE');--> statement-breakpoint
CREATE TYPE "public"."media_kind" AS ENUM('REEL', 'VOICE', 'SELF_TAPE');--> statement-breakpoint
CREATE TYPE "public"."project_status" AS ENUM('DEVELOPMENT', 'CASTING', 'IN_PRODUCTION', 'WRAPPED');--> statement-breakpoint
CREATE TYPE "public"."project_type" AS ENUM('FILM', 'SERIES', 'COMMERCIAL', 'MUSIC_VIDEO', 'THEATRE', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."report_action" AS ENUM('none', 'deactivate');--> statement-breakpoint
CREATE TYPE "public"."report_decision" AS ENUM('pending', 'dismissed', 'actioned');--> statement-breakpoint
CREATE TYPE "public"."role" AS ENUM('ADMIN', 'PRO_DIRECTOR', 'APPLICANT');--> statement-breakpoint
CREATE TYPE "public"."talent" AS ENUM('ACTOR', 'PRODUCER', 'DIRECTOR', 'SCREEN WRITER', 'EXECUTIVE PRODUCER', 'PRODUCTION MANAGER', 'SCRIPT SUPERVISOR', 'LOCATION MANAGER', 'LOCATION SCOUT', 'CINEMATOGRAPHER', 'CAMERA OPERATOR', 'BOOM OPERATOR', 'GRIP', 'GAFFER', 'BEST BOY', 'PRODUCTION DESIGNER', 'ART DIRECTOR', 'MAKE-UP ARTIST', 'COSTUME', 'EDITOR', 'COMPOSER');--> statement-breakpoint
CREATE TYPE "public"."verification_badge" AS ENUM('VERIFIED', 'FAMOUS');--> statement-breakpoint
CREATE TYPE "public"."verification" AS ENUM('FAMOUS', 'ENDORSED', 'VERIFIED');--> statement-breakpoint
CREATE TYPE "public"."verification_request_status" AS ENUM('pending', 'approved', 'rejected');--> statement-breakpoint
CREATE TABLE "application_status_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"application_id" uuid NOT NULL,
	"status" "application_status" NOT NULL,
	"changed_by_id" uuid NOT NULL,
	"changed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"note" varchar(500)
);
--> statement-breakpoint
CREATE TABLE "applications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"audition_post_id" uuid NOT NULL,
	"applicant_id" uuid NOT NULL,
	"application_letter" text NOT NULL,
	"application_status" "application_status" DEFAULT 'APPLIED' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audition_posts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"author_id" uuid NOT NULL,
	"title" text NOT NULL,
	"text" text NOT NULL,
	"talents" "talent"[] DEFAULT '{}' NOT NULL,
	"application_count" integer DEFAULT 0 NOT NULL,
	"age_min" integer NOT NULL,
	"age_max" integer NOT NULL,
	"languages" text[] DEFAULT '{}' NOT NULL,
	"gender" "gender"[] DEFAULT '{}' NOT NULL,
	"region" text NOT NULL,
	"endorsement_count" integer DEFAULT 0 NOT NULL,
	"is_accepting_application" boolean DEFAULT true NOT NULL,
	"project_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "conversations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sender_id" uuid NOT NULL,
	"receiver_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "endorsements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"endorser_id" uuid NOT NULL,
	"endorsee_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "favorites" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"audition_post_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "media_assets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid NOT NULL,
	"kind" "media_kind" NOT NULL,
	"application_id" uuid,
	"title" varchar(80),
	"url" text NOT NULL,
	"thumbnail_url" text,
	"public_id" text NOT NULL,
	"duration_sec" integer,
	"bytes" integer,
	"format" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"conversation_id" uuid NOT NULL,
	"sender_id" uuid NOT NULL,
	"text" varchar(4000) NOT NULL,
	"read_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "post_flags" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"audition_post_id" uuid NOT NULL,
	"author_id" uuid NOT NULL,
	"signals" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"content_hash" text NOT NULL,
	"status" "flag_status" DEFAULT 'open' NOT NULL,
	"action" "flag_action" DEFAULT 'none' NOT NULL,
	"admin_note" varchar(1000),
	"reviewed_by_id" uuid,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "post_flags_audition_post_id_unique" UNIQUE("audition_post_id")
);
--> statement-breakpoint
CREATE TABLE "project_members" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"name" varchar(120) NOT NULL,
	"role_title" varchar(120) NOT NULL,
	"department" "department" NOT NULL,
	"user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "projects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid NOT NULL,
	"title" varchar(120) NOT NULL,
	"description" varchar(2000),
	"type" "project_type" NOT NULL,
	"status" "project_status" DEFAULT 'CASTING' NOT NULL,
	"region" text,
	"start_date" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reporter_id" uuid NOT NULL,
	"reported_user_id" uuid NOT NULL,
	"reason" varchar(1000) NOT NULL,
	"decision" "report_decision" DEFAULT 'pending' NOT NULL,
	"action" "report_action" DEFAULT 'none' NOT NULL,
	"admin_note" varchar(1000),
	"reviewed_by_id" uuid,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "telegram_link_tokens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "telegram_link_tokens_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "telegram_links" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"chat_id" text NOT NULL,
	"linked_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "telegram_links_user_id_unique" UNIQUE("user_id"),
	CONSTRAINT "telegram_links_chat_id_unique" UNIQUE("chat_id")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"full_name" text NOT NULL,
	"username" text NOT NULL,
	"email" text NOT NULL,
	"password" text NOT NULL,
	"is_active" boolean DEFAULT false NOT NULL,
	"deactivated_at" timestamp with time zone,
	"role" "role" NOT NULL,
	"talent" "talent",
	"other_talents" "talent"[] DEFAULT '{}' NOT NULL,
	"verification" "verification",
	"birthdate" timestamp with time zone NOT NULL,
	"gender" "gender" NOT NULL,
	"address_country" text NOT NULL,
	"address_region" text NOT NULL,
	"avatar" text,
	"bio" text,
	"links" text[] DEFAULT '{}' NOT NULL,
	"showcase_pics" text[] DEFAULT '{}' NOT NULL,
	"showcase_vids" text[] DEFAULT '{}' NOT NULL,
	"certifications" text[] DEFAULT '{}' NOT NULL,
	"phone_number" text,
	"email_confirmation_token_hash" text,
	"email_confirmation_token_expires_at" timestamp with time zone,
	"password_reset_token_hash" text,
	"password_reset_token_expires_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_username_unique" UNIQUE("username"),
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verification_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"note" varchar(1000) NOT NULL,
	"links" text[] NOT NULL,
	"status" "verification_request_status" DEFAULT 'pending' NOT NULL,
	"badge" "verification_badge",
	"admin_note" varchar(1000),
	"reviewed_by_id" uuid,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "application_status_history" ADD CONSTRAINT "application_status_history_application_id_applications_id_fk" FOREIGN KEY ("application_id") REFERENCES "public"."applications"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "application_status_history" ADD CONSTRAINT "application_status_history_changed_by_id_users_id_fk" FOREIGN KEY ("changed_by_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "applications" ADD CONSTRAINT "applications_audition_post_id_audition_posts_id_fk" FOREIGN KEY ("audition_post_id") REFERENCES "public"."audition_posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "applications" ADD CONSTRAINT "applications_applicant_id_users_id_fk" FOREIGN KEY ("applicant_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audition_posts" ADD CONSTRAINT "audition_posts_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audition_posts" ADD CONSTRAINT "audition_posts_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_sender_id_users_id_fk" FOREIGN KEY ("sender_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_receiver_id_users_id_fk" FOREIGN KEY ("receiver_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "endorsements" ADD CONSTRAINT "endorsements_endorser_id_users_id_fk" FOREIGN KEY ("endorser_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "endorsements" ADD CONSTRAINT "endorsements_endorsee_id_users_id_fk" FOREIGN KEY ("endorsee_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "favorites" ADD CONSTRAINT "favorites_audition_post_id_audition_posts_id_fk" FOREIGN KEY ("audition_post_id") REFERENCES "public"."audition_posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "favorites" ADD CONSTRAINT "favorites_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_application_id_applications_id_fk" FOREIGN KEY ("application_id") REFERENCES "public"."applications"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_conversation_id_conversations_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."conversations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_sender_id_users_id_fk" FOREIGN KEY ("sender_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "post_flags" ADD CONSTRAINT "post_flags_audition_post_id_audition_posts_id_fk" FOREIGN KEY ("audition_post_id") REFERENCES "public"."audition_posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "post_flags" ADD CONSTRAINT "post_flags_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "post_flags" ADD CONSTRAINT "post_flags_reviewed_by_id_users_id_fk" FOREIGN KEY ("reviewed_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_members" ADD CONSTRAINT "project_members_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_members" ADD CONSTRAINT "project_members_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_reporter_id_users_id_fk" FOREIGN KEY ("reporter_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_reported_user_id_users_id_fk" FOREIGN KEY ("reported_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_reviewed_by_id_users_id_fk" FOREIGN KEY ("reviewed_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "telegram_link_tokens" ADD CONSTRAINT "telegram_link_tokens_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "telegram_links" ADD CONSTRAINT "telegram_links_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "verification_requests" ADD CONSTRAINT "verification_requests_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "verification_requests" ADD CONSTRAINT "verification_requests_reviewed_by_id_users_id_fk" FOREIGN KEY ("reviewed_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "application_status_history_app_idx" ON "application_status_history" USING btree ("application_id","changed_at");--> statement-breakpoint
CREATE UNIQUE INDEX "applications_post_applicant_uq" ON "applications" USING btree ("audition_post_id","applicant_id");--> statement-breakpoint
CREATE INDEX "applications_post_status_idx" ON "applications" USING btree ("audition_post_id","application_status");--> statement-breakpoint
CREATE INDEX "applications_applicant_idx" ON "applications" USING btree ("applicant_id");--> statement-breakpoint
CREATE INDEX "audition_posts_author_idx" ON "audition_posts" USING btree ("author_id");--> statement-breakpoint
CREATE INDEX "audition_posts_project_idx" ON "audition_posts" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX "audition_posts_created_idx" ON "audition_posts" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "conversations_sender_idx" ON "conversations" USING btree ("sender_id");--> statement-breakpoint
CREATE INDEX "conversations_receiver_idx" ON "conversations" USING btree ("receiver_id");--> statement-breakpoint
CREATE UNIQUE INDEX "endorsements_pair_uq" ON "endorsements" USING btree ("endorser_id","endorsee_id");--> statement-breakpoint
CREATE INDEX "endorsements_endorsee_idx" ON "endorsements" USING btree ("endorsee_id");--> statement-breakpoint
CREATE UNIQUE INDEX "favorites_user_post_uq" ON "favorites" USING btree ("user_id","audition_post_id");--> statement-breakpoint
CREATE INDEX "media_assets_owner_kind_idx" ON "media_assets" USING btree ("owner_id","kind");--> statement-breakpoint
CREATE UNIQUE INDEX "media_assets_self_tape_uq" ON "media_assets" USING btree ("application_id") WHERE "media_assets"."kind" = 'SELF_TAPE';--> statement-breakpoint
CREATE INDEX "messages_conversation_idx" ON "messages" USING btree ("conversation_id","created_at");--> statement-breakpoint
CREATE INDEX "project_members_project_idx" ON "project_members" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX "projects_owner_idx" ON "projects" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "reports_decision_idx" ON "reports" USING btree ("decision");--> statement-breakpoint
CREATE INDEX "telegram_link_tokens_user_idx" ON "telegram_link_tokens" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "users_role_idx" ON "users" USING btree ("role");--> statement-breakpoint
CREATE UNIQUE INDEX "verification_requests_pending_uq" ON "verification_requests" USING btree ("user_id") WHERE "verification_requests"."status" = 'pending';