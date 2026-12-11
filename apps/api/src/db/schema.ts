import { relations, sql } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { GENDER, ROLE, STATUS, TALENT, VERIFICATION } from '../constants/enums.constants.js';

const values = <T extends Record<string, string>>(obj: T) =>
  Object.values(obj) as [T[keyof T], ...T[keyof T][]];

export const roleEnum = pgEnum('role', values(ROLE));
export const talentEnum = pgEnum('talent', values(TALENT));
export const genderEnum = pgEnum('gender', values(GENDER));
export const verificationEnum = pgEnum('verification', values(VERIFICATION));
export const applicationStatusEnum = pgEnum('application_status', values(STATUS));
export const projectTypeEnum = pgEnum('project_type', [
  'FILM',
  'SERIES',
  'COMMERCIAL',
  'MUSIC_VIDEO',
  'THEATRE',
  'OTHER',
]);
export const projectStatusEnum = pgEnum('project_status', [
  'DEVELOPMENT',
  'CASTING',
  'IN_PRODUCTION',
  'WRAPPED',
]);
export const departmentEnum = pgEnum('department', ['CAST', 'CREW']);
export const mediaKindEnum = pgEnum('media_kind', ['REEL', 'VOICE', 'SELF_TAPE']);
export const flagStatusEnum = pgEnum('flag_status', ['open', 'dismissed', 'actioned']);
export const flagActionEnum = pgEnum('flag_action', ['none', 'close_post', 'delete_post']);
export const reportDecisionEnum = pgEnum('report_decision', ['pending', 'dismissed', 'actioned']);
export const reportActionEnum = pgEnum('report_action', ['none', 'deactivate']);
export const verificationRequestStatusEnum = pgEnum('verification_request_status', [
  'pending',
  'approved',
  'rejected',
]);
export const verificationBadgeEnum = pgEnum('verification_badge', ['VERIFIED', 'FAMOUS']);

const id = () => uuid('id').primaryKey().defaultRandom();
const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());
const userRef = (name: string) => uuid(name).references(() => users._id, { onDelete: 'cascade' });
const userRefNullable = (name: string) =>
  uuid(name).references(() => users._id, { onDelete: 'set null' });

export const users = pgTable(
  'users',
  {
    _id: id(),
    fullName: text('full_name').notNull(),
    username: text('username').notNull().unique(),
    email: text('email').notNull().unique(),
    password: text('password').notNull(),
    isActive: boolean('is_active').notNull().default(false),
    deactivatedAt: timestamp('deactivated_at', { withTimezone: true }),
    role: roleEnum('role').notNull(),
    talent: talentEnum('talent'),
    otherTalents: talentEnum('other_talents').array().notNull().default(sql`'{}'`),
    verification: verificationEnum('verification'),
    birthdate: timestamp('birthdate', { withTimezone: true }).notNull(),
    gender: genderEnum('gender').notNull(),
    addressCountry: text('address_country').notNull(),
    addressRegion: text('address_region').notNull(),
    avatar: text('avatar'),
    bio: text('bio'),
    links: text('links').array().notNull().default(sql`'{}'`),
    showcasePics: text('showcase_pics').array().notNull().default(sql`'{}'`),
    showcaseVids: text('showcase_vids').array().notNull().default(sql`'{}'`),
    certifications: text('certifications').array().notNull().default(sql`'{}'`),
    phoneNumber: text('phone_number'),
    emailConfirmationTokenHash: text('email_confirmation_token_hash'),
    emailConfirmationTokenExpiresAt: timestamp('email_confirmation_token_expires_at', { withTimezone: true }),
    passwordResetTokenHash: text('password_reset_token_hash'),
    passwordResetTokenExpiresAt: timestamp('password_reset_token_expires_at', { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('users_role_idx').on(t.role)]
);

export const projects = pgTable(
  'projects',
  {
    _id: id(),
    owner: userRef('owner_id').notNull(),
    title: varchar('title', { length: 120 }).notNull(),
    description: varchar('description', { length: 2000 }),
    type: projectTypeEnum('type').notNull(),
    status: projectStatusEnum('status').notNull().default('CASTING'),
    region: text('region'),
    startDate: timestamp('start_date', { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('projects_owner_idx').on(t.owner)]
);

export const projectMembers = pgTable(
  'project_members',
  {
    _id: id(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects._id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 120 }).notNull(),
    roleTitle: varchar('role_title', { length: 120 }).notNull(),
    department: departmentEnum('department').notNull(),
    user: userRefNullable('user_id'),
    createdAt: createdAt(),
  },
  (t) => [index('project_members_project_idx').on(t.projectId)]
);

export const auditionPosts = pgTable(
  'audition_posts',
  {
    _id: id(),
    author: userRef('author_id').notNull(),
    title: text('title').notNull(),
    text: text('text').notNull(),
    talents: talentEnum('talents').array().notNull().default(sql`'{}'`),
    applicationCount: integer('application_count').notNull().default(0),
    ageMin: integer('age_min').notNull(),
    ageMax: integer('age_max').notNull(),
    languages: text('languages').array().notNull().default(sql`'{}'`),
    gender: genderEnum('gender').array().notNull().default(sql`'{}'`),
    region: text('region').notNull(),
    endorsementCount: integer('endorsement_count').notNull().default(0),
    isAcceptingApplication: boolean('is_accepting_application').notNull().default(true),
    project: uuid('project_id').references(() => projects._id, { onDelete: 'set null' }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index('audition_posts_author_idx').on(t.author),
    index('audition_posts_project_idx').on(t.project),
    index('audition_posts_created_idx').on(t.createdAt),
  ]
);

export const applications = pgTable(
  'applications',
  {
    _id: id(),
    auditionPostId: uuid('audition_post_id')
      .notNull()
      .references(() => auditionPosts._id, { onDelete: 'cascade' }),
    applicantId: userRef('applicant_id').notNull(),
    applicationLetter: text('application_letter').notNull(),
    applicationStatus: applicationStatusEnum('application_status').notNull().default('APPLIED'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex('applications_post_applicant_uq').on(t.auditionPostId, t.applicantId),
    index('applications_post_status_idx').on(t.auditionPostId, t.applicationStatus),
    index('applications_applicant_idx').on(t.applicantId),
  ]
);

export const applicationStatusHistory = pgTable(
  'application_status_history',
  {
    _id: id(),
    applicationId: uuid('application_id')
      .notNull()
      .references(() => applications._id, { onDelete: 'cascade' }),
    status: applicationStatusEnum('status').notNull(),
    changedBy: userRef('changed_by_id').notNull(),
    changedAt: timestamp('changed_at', { withTimezone: true }).notNull().defaultNow(),
    note: varchar('note', { length: 500 }),
  },
  (t) => [index('application_status_history_app_idx').on(t.applicationId, t.changedAt)]
);

export const conversations = pgTable(
  'conversations',
  {
    _id: id(),
    senderId: userRef('sender_id').notNull(),
    receiverId: userRef('receiver_id').notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index('conversations_sender_idx').on(t.senderId),
    index('conversations_receiver_idx').on(t.receiverId),
  ]
);

export const messages = pgTable(
  'messages',
  {
    _id: id(),
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => conversations._id, { onDelete: 'cascade' }),
    senderId: userRef('sender_id').notNull(),
    text: varchar('text', { length: 4000 }).notNull(),
    readAt: timestamp('read_at', { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('messages_conversation_idx').on(t.conversationId, t.createdAt)]
);

export const endorsements = pgTable(
  'endorsements',
  {
    _id: id(),
    endorser: userRef('endorser_id').notNull(),
    endorsee: userRef('endorsee_id').notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex('endorsements_pair_uq').on(t.endorser, t.endorsee),
    index('endorsements_endorsee_idx').on(t.endorsee),
  ]
);

export const favorites = pgTable(
  'favorites',
  {
    _id: id(),
    auditionPost: uuid('audition_post_id')
      .notNull()
      .references(() => auditionPosts._id, { onDelete: 'cascade' }),
    user: userRef('user_id').notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex('favorites_user_post_uq').on(t.user, t.auditionPost)]
);

export const mediaAssets = pgTable(
  'media_assets',
  {
    _id: id(),
    owner: userRef('owner_id').notNull(),
    kind: mediaKindEnum('kind').notNull(),
    application: uuid('application_id').references(() => applications._id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 80 }),
    url: text('url').notNull(),
    thumbnailUrl: text('thumbnail_url'),
    publicId: text('public_id').notNull(),
    durationSec: integer('duration_sec'),
    bytes: integer('bytes'),
    format: text('format'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index('media_assets_owner_kind_idx').on(t.owner, t.kind),
    uniqueIndex('media_assets_self_tape_uq').on(t.application).where(sql`${t.kind} = 'SELF_TAPE'`),
  ]
);

export type ScamSignal = { code: string; severity: 'high' | 'medium'; excerpt: string };

export const postFlags = pgTable('post_flags', {
  _id: id(),
  auditionPost: uuid('audition_post_id')
    .notNull()
    .unique()
    .references(() => auditionPosts._id, { onDelete: 'cascade' }),
  author: userRef('author_id').notNull(),
  signals: jsonb('signals').$type<ScamSignal[]>().notNull().default([]),
  contentHash: text('content_hash').notNull(),
  status: flagStatusEnum('status').notNull().default('open'),
  action: flagActionEnum('action').notNull().default('none'),
  adminNote: varchar('admin_note', { length: 1000 }),
  reviewedBy: userRefNullable('reviewed_by_id'),
  reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const reports = pgTable(
  'reports',
  {
    _id: id(),
    reporter: userRef('reporter_id').notNull(),
    reportedUser: userRef('reported_user_id').notNull(),
    reason: varchar('reason', { length: 1000 }).notNull(),
    decision: reportDecisionEnum('decision').notNull().default('pending'),
    action: reportActionEnum('action').notNull().default('none'),
    adminNote: varchar('admin_note', { length: 1000 }),
    reviewedBy: userRefNullable('reviewed_by_id'),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('reports_decision_idx').on(t.decision)]
);

export const telegramLinks = pgTable('telegram_links', {
  _id: id(),
  user: userRef('user_id').notNull().unique(),
  chatId: text('chat_id').notNull().unique(),
  linkedAt: timestamp('linked_at', { withTimezone: true }).notNull().defaultNow(),
});

export const telegramLinkTokens = pgTable(
  'telegram_link_tokens',
  {
    _id: id(),
    user: userRef('user_id').notNull(),
    tokenHash: text('token_hash').notNull().unique(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (t) => [index('telegram_link_tokens_user_idx').on(t.user)]
);

export const verificationRequests = pgTable(
  'verification_requests',
  {
    _id: id(),
    user: userRef('user_id').notNull(),
    note: varchar('note', { length: 1000 }).notNull(),
    links: text('links').array().notNull(),
    status: verificationRequestStatusEnum('status').notNull().default('pending'),
    badge: verificationBadgeEnum('badge'),
    adminNote: varchar('admin_note', { length: 1000 }),
    reviewedBy: userRefNullable('reviewed_by_id'),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex('verification_requests_pending_uq').on(t.user).where(sql`${t.status} = 'pending'`),
  ]
);

export const usersRelations = relations(users, ({ many }) => ({
  auditionPosts: many(auditionPosts),
  applications: many(applications),
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  ownerUser: one(users, { fields: [projects.owner], references: [users._id] }),
  members: many(projectMembers),
  auditionPosts: many(auditionPosts),
}));

export const projectMembersRelations = relations(projectMembers, ({ one }) => ({
  projectRow: one(projects, { fields: [projectMembers.projectId], references: [projects._id] }),
  userRow: one(users, { fields: [projectMembers.user], references: [users._id] }),
}));

export const auditionPostsRelations = relations(auditionPosts, ({ one, many }) => ({
  authorUser: one(users, { fields: [auditionPosts.author], references: [users._id] }),
  projectRow: one(projects, { fields: [auditionPosts.project], references: [projects._id] }),
  applications: many(applications),
}));

export const applicationsRelations = relations(applications, ({ one, many }) => ({
  auditionPost: one(auditionPosts, {
    fields: [applications.auditionPostId],
    references: [auditionPosts._id],
  }),
  applicant: one(users, { fields: [applications.applicantId], references: [users._id] }),
  history: many(applicationStatusHistory),
  selfTape: one(mediaAssets, { fields: [applications._id], references: [mediaAssets.application] }),
}));

export const applicationStatusHistoryRelations = relations(applicationStatusHistory, ({ one }) => ({
  applicationRow: one(applications, {
    fields: [applicationStatusHistory.applicationId],
    references: [applications._id],
  }),
  changedByUser: one(users, {
    fields: [applicationStatusHistory.changedBy],
    references: [users._id],
  }),
}));

export const conversationsRelations = relations(conversations, ({ one, many }) => ({
  sender: one(users, { fields: [conversations.senderId], references: [users._id], relationName: 'sender' }),
  receiver: one(users, { fields: [conversations.receiverId], references: [users._id], relationName: 'receiver' }),
  messages: many(messages),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  conversation: one(conversations, { fields: [messages.conversationId], references: [conversations._id] }),
  sender: one(users, { fields: [messages.senderId], references: [users._id] }),
}));

export const mediaAssetsRelations = relations(mediaAssets, ({ one }) => ({
  ownerUser: one(users, { fields: [mediaAssets.owner], references: [users._id] }),
  applicationRow: one(applications, { fields: [mediaAssets.application], references: [applications._id] }),
}));

export const postFlagsRelations = relations(postFlags, ({ one }) => ({
  post: one(auditionPosts, { fields: [postFlags.auditionPost], references: [auditionPosts._id] }),
  authorUser: one(users, { fields: [postFlags.author], references: [users._id], relationName: 'flagAuthor' }),
  reviewer: one(users, { fields: [postFlags.reviewedBy], references: [users._id], relationName: 'flagReviewer' }),
}));

export const reportsRelations = relations(reports, ({ one }) => ({
  reporterUser: one(users, { fields: [reports.reporter], references: [users._id], relationName: 'reporter' }),
  reported: one(users, { fields: [reports.reportedUser], references: [users._id], relationName: 'reported' }),
  reviewer: one(users, { fields: [reports.reviewedBy], references: [users._id], relationName: 'reportReviewer' }),
}));

export const verificationRequestsRelations = relations(verificationRequests, ({ one }) => ({
  userRow: one(users, { fields: [verificationRequests.user], references: [users._id], relationName: 'verificationUser' }),
  reviewer: one(users, { fields: [verificationRequests.reviewedBy], references: [users._id], relationName: 'verificationReviewer' }),
}));

export const endorsementsRelations = relations(endorsements, ({ one }) => ({
  endorserUser: one(users, { fields: [endorsements.endorser], references: [users._id], relationName: 'endorser' }),
  endorseeUser: one(users, { fields: [endorsements.endorsee], references: [users._id], relationName: 'endorsee' }),
}));

export const favoritesRelations = relations(favorites, ({ one }) => ({
  post: one(auditionPosts, { fields: [favorites.auditionPost], references: [auditionPosts._id] }),
  userRow: one(users, { fields: [favorites.user], references: [users._id] }),
}));

export const telegramLinksRelations = relations(telegramLinks, ({ one }) => ({
  userRow: one(users, { fields: [telegramLinks.user], references: [users._id] }),
}));

export type UserRow = typeof users.$inferSelect;
export type AuditionPostRow = typeof auditionPosts.$inferSelect;
export type ApplicationRow = typeof applications.$inferSelect;
export type ProjectRow = typeof projects.$inferSelect;
