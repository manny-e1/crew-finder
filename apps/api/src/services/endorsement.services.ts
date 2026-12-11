import { and, asc, count, eq, isNull } from 'drizzle-orm';
import { ROLE, VERIFICATION } from '../constants/enums.constants.js';
import { db } from '../db/index.js';
import { endorsements, users } from '../db/schema.js';
import { isId, userJson } from '../db/shape.js';
import { ErrorResponse } from '../utils/errorResponse.js';
import { getUser } from './user/user.services.js';

const PARTY_FIELDS = ['fullName', 'role', 'verification'];

async function endorseUser(endorserId: string, endorseeId: unknown) {
  const endorsee = await getUser({ _id: endorseeId });
  if (!endorsee) {
    throw new ErrorResponse('User not found', 404);
  }
  if (endorsee.role === ROLE.PRO_DIRECTOR)
    throw new ErrorResponse("Can't endorse directors or producers", 400);
  const alreadyEndorsed = await db.$count(
    endorsements,
    and(eq(endorsements.endorser, endorserId), eq(endorsements.endorsee, endorsee._id))
  );
  if (alreadyEndorsed)
    throw new ErrorResponse('You have already endorsed this user', 409);

  return db.transaction(async (tx) => {
    const [endorsed] = await tx
      .insert(endorsements)
      .values({ endorser: endorserId, endorsee: endorsee._id })
      .returning();
    const [{ famousEndorsements }] = await tx
      .select({ famousEndorsements: count() })
      .from(endorsements)
      .innerJoin(users, eq(users._id, endorsements.endorser))
      .where(
        and(
          eq(endorsements.endorsee, endorsee._id),
          eq(users.role, ROLE.PRO_DIRECTOR),
          eq(users.verification, VERIFICATION.FAMOUS)
        )
      );
    if (famousEndorsements > 5) {
      await tx
        .update(users)
        .set({ verification: VERIFICATION.ENDORSED })
        .where(and(eq(users._id, endorsee._id), isNull(users.verification)));
    }
    return endorsed;
  });
}

async function getAllEndorsements() {
  return db.select().from(endorsements).orderBy(asc(endorsements.createdAt));
}

async function getEndorsementByID(id: unknown) {
  const [endorsement] = isId(id)
    ? await db.select().from(endorsements).where(eq(endorsements._id, id))
    : [];
  if (!endorsement) throw new ErrorResponse('Endorsement not found', 404);
  return endorsement;
}

async function getGivenEndorsements(endorserId: string) {
  const rows = await db.query.endorsements.findMany({
    where: eq(endorsements.endorser, endorserId),
    orderBy: [asc(endorsements.createdAt)],
    with: { endorseeUser: true },
  });
  return rows.map(({ endorseeUser, ...row }) => ({
    ...row,
    endorsee: userJson(endorseeUser, PARTY_FIELDS),
  }));
}

async function getReceivedEndorsements(endorseeId: unknown) {
  if (!isId(endorseeId)) return [];
  const rows = await db.query.endorsements.findMany({
    where: eq(endorsements.endorsee, endorseeId),
    orderBy: [asc(endorsements.createdAt)],
    with: { endorserUser: true },
  });
  return rows.map(({ endorserUser, ...row }) => ({
    ...row,
    endorser: userJson(endorserUser, PARTY_FIELDS),
  }));
}

async function deleteEndorsements() {
  const result = await db.delete(endorsements);
  return { acknowledged: true, deletedCount: result.rowCount ?? 0 };
}

async function deleteEndorsement(id: unknown) {
  if (!isId(id)) return null;
  const [deleted] = await db.delete(endorsements).where(eq(endorsements._id, id)).returning();
  return deleted ?? null;
}

export {
  endorseUser,
  getAllEndorsements,
  getEndorsementByID,
  getGivenEndorsements,
  deleteEndorsements,
  deleteEndorsement,
  getReceivedEndorsements,
};
