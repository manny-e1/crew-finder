import 'dotenv/config';
import { count } from 'drizzle-orm';
import { MongoClient, type Document } from 'mongodb';
import { GENDER, ROLE, STATUS, TALENT, VERIFICATION } from '../constants/enums.constants.js';
import { db, pool, type Tx } from '../db/index.js';
import { runMigrations } from '../db/migrate.js';
import * as t from '../db/schema.js';

const skipped: Record<string, number> = {};
const skip = (what: string) => {
  skipped[what] = (skipped[what] ?? 0) + 1;
};

// ObjectIds become uuids by zero-padding, so every reference maps without a lookup table.
function uuidOf(value: unknown): string | null {
  if (value == null) return null;
  const hex = String(value).toLowerCase();
  if (!/^[0-9a-f]{24}$/.test(hex)) return null;
  const padded = `00000000${hex}`;
  return `${padded.slice(0, 8)}-${padded.slice(8, 12)}-${padded.slice(12, 16)}-${padded.slice(16, 20)}-${padded.slice(20)}`;
}

const oneOf = <T extends string>(allowed: Record<string, T>, value: unknown): T | null =>
  (Object.values(allowed) as string[]).includes(value as string) ? (value as T) : null;
const listOf = <T extends string>(allowed: Record<string, T>, value: unknown): T[] =>
  Array.isArray(value) ? value.map((v) => oneOf(allowed, v)).filter((v): v is T => v !== null) : [];
const strings = (value: unknown) => (Array.isArray(value) ? value.filter((v) => typeof v === 'string') : []);
const date = (value: unknown) => (value ? new Date(value as string) : null);
const stamps = (doc: Document) => ({
  createdAt: date(doc.createdAt) ?? date(doc._id?.getTimestamp?.()) ?? new Date(),
  ...(doc.updatedAt ? { updatedAt: new Date(doc.updatedAt) } : {}),
});

async function insertAll<T>(tx: Tx, table: any, rows: T[]) {
  for (let i = 0; i < rows.length; i += 500) {
    await tx.insert(table).values(rows.slice(i, i + 500) as any);
  }
  return rows.length;
}

async function run() {
  const mongoUrl = process.env.MONGO_IMPORT_URL;
  if (!mongoUrl) throw new Error('Set MONGO_IMPORT_URL to the MongoDB database to import from');
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not configured');

  await runMigrations();
  const [{ value: existingUsers }] = await db.select({ value: count() }).from(t.users);
  if (Number(existingUsers) > 0) throw new Error('The Postgres database already has users; import into an empty database');

  const client = await MongoClient.connect(mongoUrl);
  const mongo = client.db();
  const all = (name: string) => mongo.collection(name).find().toArray();

  try {
    const [
      users, projects, posts, applications, conversations, messages, endorsements,
      favorites, media, flags, reports, telegramLinks, telegramTokens, verifications,
    ] = await Promise.all(
      ['users', 'projects', 'auditionposts', 'applications', 'conversations', 'messages', 'endorsements',
        'favorites', 'mediaassets', 'postflags', 'reports', 'telegramlinks', 'telegramlinktokens', 'verificationrequests',
      ].map(all)
    );

    const ids = {
      users: new Set<string>(), projects: new Set<string>(), posts: new Set<string>(),
      applications: new Set<string>(), conversations: new Set<string>(),
    };
    const ref = (set: Set<string>, value: unknown) => {
      const id = uuidOf(value);
      return id && set.has(id) ? id : null;
    };

    const summary: Record<string, number> = {};
    await db.transaction(async (tx) => {
      const userRows = users.flatMap((u) => {
        const role = oneOf(ROLE, u.role);
        const gender = oneOf(GENDER, u.gender);
        if (!role || !gender || !u.email || !u.username || !u.password) return skip('users'), [];
        const _id = uuidOf(u._id)!;
        ids.users.add(_id);
        return [{
          _id, fullName: u.fullName ?? u.username, username: u.username, email: u.email, password: u.password,
          isActive: Boolean(u.isActive), deactivatedAt: date(u.deactivatedAt), role,
          talent: oneOf(TALENT, u.talent), otherTalents: listOf(TALENT, u.otherTalents),
          verification: oneOf(VERIFICATION, u.verification), birthdate: date(u.birthdate) ?? new Date('2000-01-01'),
          gender, addressCountry: u.address?.country ?? 'ET', addressRegion: u.address?.region ?? '',
          avatar: u.avatar ?? null, bio: u.bio ?? null, links: strings(u.links), showcasePics: strings(u.showcasePics),
          showcaseVids: strings(u.showcaseVids), certifications: strings(u.certifications), phoneNumber: u.phoneNumber ?? null,
          ...stamps(u),
        }];
      });
      summary.users = await insertAll(tx, t.users, userRows);

      const projectRows = projects.flatMap((p) => {
        const owner = ref(ids.users, p.owner);
        if (!owner) return skip('projects'), [];
        const _id = uuidOf(p._id)!;
        ids.projects.add(_id);
        return [{
          _id, owner, title: String(p.title ?? 'Untitled').slice(0, 120), description: p.description ?? null,
          type: p.type ?? 'OTHER', status: p.status ?? 'CASTING', region: p.region ?? null, startDate: date(p.startDate), ...stamps(p),
        }];
      });
      summary.projects = await insertAll(tx, t.projects, projectRows);
      const memberRows = projects.flatMap((p) =>
        ids.projects.has(uuidOf(p._id)!)
          ? (p.manualMembers ?? []).map((m: Document) => ({
              _id: uuidOf(m._id) ?? undefined, projectId: uuidOf(p._id)!, name: m.name, roleTitle: m.roleTitle,
              department: m.department, user: ref(ids.users, m.user),
            }))
          : []
      );
      summary.projectMembers = await insertAll(tx, t.projectMembers, memberRows);

      const postRows = posts.flatMap((p) => {
        const author = ref(ids.users, p.author);
        if (!author) return skip('auditionPosts'), [];
        const _id = uuidOf(p._id)!;
        ids.posts.add(_id);
        return [{
          _id, author, title: p.title, text: p.text, talents: listOf(TALENT, p.talents),
          applicationCount: Number(p.applicationCount ?? 0), ageMin: Number(p.ageRange?.min ?? 0), ageMax: Number(p.ageRange?.max ?? 100),
          languages: strings(p.languages), gender: listOf(GENDER, p.gender), region: p.region ?? '',
          endorsementCount: Number(p.endorsementCount ?? 0), isAcceptingApplication: p.isAcceptingApplication !== false,
          project: ref(ids.projects, p.project), ...stamps(p),
        }];
      });
      summary.auditionPosts = await insertAll(tx, t.auditionPosts, postRows);

      const seenApplications = new Set<string>();
      const applicationRows = applications.flatMap((a) => {
        const auditionPostId = ref(ids.posts, a.auditionPostId);
        const applicantId = ref(ids.users, a.applicantId);
        const key = `${auditionPostId}:${applicantId}`;
        if (!auditionPostId || !applicantId || seenApplications.has(key)) return skip('applications'), [];
        seenApplications.add(key);
        const _id = uuidOf(a._id)!;
        ids.applications.add(_id);
        return [{
          _id, auditionPostId, applicantId, applicationLetter: a.applicationLetter ?? '',
          applicationStatus: oneOf(STATUS, a.applicationStatus) ?? 'APPLIED', ...stamps(a),
        }];
      });
      summary.applications = await insertAll(tx, t.applications, applicationRows);
      const historyRows = applications.flatMap((a) => {
        const applicationId = uuidOf(a._id)!;
        if (!ids.applications.has(applicationId)) return [];
        const history = Array.isArray(a.statusHistory) && a.statusHistory.length
          ? a.statusHistory
          : [{ status: a.applicationStatus ?? 'APPLIED', changedBy: a.applicantId, changedAt: a.createdAt }];
        return history.flatMap((h: Document) => {
          const status = oneOf(STATUS, h.status);
          const changedBy = ref(ids.users, h.changedBy) ?? ref(ids.users, a.applicantId);
          if (!status || !changedBy) return skip('statusHistory'), [];
          return [{ applicationId, status, changedBy, changedAt: date(h.changedAt) ?? new Date(), note: h.note ?? null }];
        });
      });
      summary.applicationStatusHistory = await insertAll(tx, t.applicationStatusHistory, historyRows);

      const conversationRows = conversations.flatMap((c) => {
        const senderId = ref(ids.users, c.senderId);
        const receiverId = ref(ids.users, c.receiverId);
        if (!senderId || !receiverId) return skip('conversations'), [];
        const _id = uuidOf(c._id)!;
        ids.conversations.add(_id);
        return [{ _id, senderId, receiverId, ...stamps(c) }];
      });
      summary.conversations = await insertAll(tx, t.conversations, conversationRows);
      const messageRows = messages.flatMap((m) => {
        const conversationId = ref(ids.conversations, m.conversationId);
        const senderId = ref(ids.users, m.senderId);
        if (!conversationId || !senderId || !m.text) return skip('messages'), [];
        return [{ _id: uuidOf(m._id)!, conversationId, senderId, text: String(m.text).slice(0, 4000), readAt: date(m.readAt), ...stamps(m) }];
      });
      summary.messages = await insertAll(tx, t.messages, messageRows);

      const pairs = new Set<string>();
      const endorsementRows = endorsements.flatMap((e) => {
        const endorser = ref(ids.users, e.endorser);
        const endorsee = ref(ids.users, e.endorsee);
        if (!endorser || !endorsee || pairs.has(`${endorser}:${endorsee}`)) return skip('endorsements'), [];
        pairs.add(`${endorser}:${endorsee}`);
        return [{ _id: uuidOf(e._id)!, endorser, endorsee, ...stamps(e) }];
      });
      summary.endorsements = await insertAll(tx, t.endorsements, endorsementRows);

      const saved = new Set<string>();
      const favoriteRows = favorites.flatMap((f) => {
        const user = ref(ids.users, f.user);
        const auditionPost = ref(ids.posts, f.auditionPost);
        if (!user || !auditionPost || saved.has(`${user}:${auditionPost}`)) return skip('favorites'), [];
        saved.add(`${user}:${auditionPost}`);
        return [{ _id: uuidOf(f._id)!, user, auditionPost, ...stamps(f) }];
      });
      summary.favorites = await insertAll(tx, t.favorites, favoriteRows);

      const tapes = new Set<string>();
      const mediaRows = media.flatMap((m) => {
        const owner = ref(ids.users, m.owner);
        const application = ref(ids.applications, m.application);
        if (!owner || !m.url || !m.publicId) return skip('mediaAssets'), [];
        if (m.kind === 'SELF_TAPE') {
          if (!application || tapes.has(application)) return skip('mediaAssets'), [];
          tapes.add(application);
        }
        return [{
          _id: uuidOf(m._id)!, owner, kind: m.kind, application, title: m.title ?? null, url: m.url,
          thumbnailUrl: m.thumbnailUrl ?? null, publicId: m.publicId, durationSec: m.durationSec != null ? Math.round(m.durationSec) : null,
          bytes: m.bytes ?? null, format: m.format ?? null, ...stamps(m),
        }];
      });
      summary.mediaAssets = await insertAll(tx, t.mediaAssets, mediaRows);

      const flagRows = flags.flatMap((f) => {
        const auditionPost = ref(ids.posts, f.auditionPost);
        const author = ref(ids.users, f.author);
        if (!auditionPost || !author) return skip('postFlags'), [];
        return [{
          _id: uuidOf(f._id)!, auditionPost, author, signals: f.signals ?? [], contentHash: f.contentHash ?? '',
          status: f.status ?? 'open', action: f.action ?? 'none', adminNote: f.adminNote ?? null,
          reviewedBy: ref(ids.users, f.reviewedBy), reviewedAt: date(f.reviewedAt), ...stamps(f),
        }];
      });
      summary.postFlags = await insertAll(tx, t.postFlags, flagRows);

      const reportRows = reports.flatMap((r) => {
        const reporter = ref(ids.users, r.reporter);
        const reportedUser = ref(ids.users, r.reportedUser);
        if (!reporter || !reportedUser) return skip('reports'), [];
        return [{
          _id: uuidOf(r._id)!, reporter, reportedUser, reason: r.reason ?? '', decision: r.decision ?? 'pending',
          action: r.action ?? 'none', adminNote: r.adminNote ?? null, reviewedBy: ref(ids.users, r.reviewedBy),
          reviewedAt: date(r.reviewedAt), ...stamps(r),
        }];
      });
      summary.reports = await insertAll(tx, t.reports, reportRows);

      const linkRows = telegramLinks.flatMap((l) => {
        const user = ref(ids.users, l.user);
        if (!user || !l.chatId) return skip('telegramLinks'), [];
        return [{ _id: uuidOf(l._id)!, user, chatId: String(l.chatId), linkedAt: date(l.linkedAt) ?? new Date() }];
      });
      summary.telegramLinks = await insertAll(tx, t.telegramLinks, linkRows);
      const tokenRows = telegramTokens.flatMap((k) => {
        const user = ref(ids.users, k.user);
        const expiresAt = date(k.expiresAt);
        if (!user || !k.tokenHash || !expiresAt || expiresAt < new Date()) return skip('telegramLinkTokens'), [];
        return [{ _id: uuidOf(k._id)!, user, tokenHash: k.tokenHash, expiresAt }];
      });
      summary.telegramLinkTokens = await insertAll(tx, t.telegramLinkTokens, tokenRows);

      const pending = new Set<string>();
      const verificationRows = verifications.flatMap((v) => {
        const user = ref(ids.users, v.user);
        if (!user) return skip('verificationRequests'), [];
        if (v.status === 'pending') {
          if (pending.has(user)) return skip('verificationRequests'), [];
          pending.add(user);
        }
        return [{
          _id: uuidOf(v._id)!, user, note: v.note ?? '', links: strings(v.links), status: v.status ?? 'pending',
          badge: v.badge ?? null, adminNote: v.adminNote ?? null, reviewedBy: ref(ids.users, v.reviewedBy),
          reviewedAt: date(v.reviewedAt), ...stamps(v),
        }];
      });
      summary.verificationRequests = await insertAll(tx, t.verificationRequests, verificationRows);
    });

    console.table(summary);
    if (Object.keys(skipped).length) {
      console.log('Skipped rows with missing references, invalid values or duplicates:');
      console.table(skipped);
    }
  } finally {
    await client.close();
  }
}

run()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
