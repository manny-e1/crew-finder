import { and, eq, gt, ilike, inArray, or, sql, type SQL } from 'drizzle-orm';
import { ROLE, TALENT } from '../../constants/enums.constants.js';
import { db } from '../../db/index.js';
import { users, type UserRow } from '../../db/schema.js';
import { addressColumns, escapeLike, isId, isUniqueViolation, userJson } from '../../db/shape.js';
import { generateJWT } from '../../utils/generateJWT.js';
import { ErrorResponse } from '../../utils/errorResponse.js';

type UserFilter = {
  _id?: unknown;
  email?: string;
  username?: string;
  passwordResetTokenHash?: string;
  emailConfirmationTokenHash?: string;
  passwordResetTokenExpiresAt?: { $gt: Date | number };
  emailConfirmationTokenExpiresAt?: { $gt: Date | number };
};

function projectionFields(projection?: string | Record<string, number>) {
  if (!projection) return undefined;
  const keys =
    typeof projection === 'string'
      ? projection.split(/\s+/).filter(Boolean)
      : Object.entries(projection).filter(([, on]) => on).map(([key]) => key);
  return keys.length ? keys : undefined;
}

async function findUserRow(filter: UserFilter): Promise<UserRow | null> {
  const conditions: SQL[] = [];
  if (filter._id !== undefined) {
    const id = String(filter._id);
    if (!isId(id)) return null;
    conditions.push(eq(users._id, id));
  }
  if (filter.email !== undefined) conditions.push(eq(users.email, filter.email));
  if (filter.username !== undefined) conditions.push(eq(users.username, filter.username));
  if (filter.passwordResetTokenHash !== undefined) {
    conditions.push(eq(users.passwordResetTokenHash, filter.passwordResetTokenHash));
  }
  if (filter.emailConfirmationTokenHash !== undefined) {
    conditions.push(eq(users.emailConfirmationTokenHash, filter.emailConfirmationTokenHash));
  }
  if (filter.passwordResetTokenExpiresAt?.$gt !== undefined) {
    conditions.push(gt(users.passwordResetTokenExpiresAt, new Date(filter.passwordResetTokenExpiresAt.$gt)));
  }
  if (filter.emailConfirmationTokenExpiresAt?.$gt !== undefined) {
    conditions.push(
      gt(users.emailConfirmationTokenExpiresAt, new Date(filter.emailConfirmationTokenExpiresAt.$gt))
    );
  }
  if (conditions.length === 0) return null;
  const [row] = await db.select().from(users).where(and(...conditions)).limit(1);
  return row ?? null;
}

async function getUser(filter: UserFilter, projection?: string | Record<string, number>) {
  const row = await findUserRow(filter);
  if (!row) return null;
  return userJson(row, projectionFields(projection)) as any;
}

async function getUserRow(filter: UserFilter) {
  return findUserRow(filter);
}

async function updateUserRow(id: string, values: Partial<typeof users.$inferInsert>) {
  const [row] = await db.update(users).set(values).where(eq(users._id, id)).returning();
  return row ?? null;
}

async function getMatchingUsers(query) {
  const pattern = `%${escapeLike(String(query))}%`;
  const rows = await db
    .select()
    .from(users)
    .where(
      and(
        inArray(users.role, [ROLE.APPLICANT, ROLE.PRO_DIRECTOR]),
        or(
          ilike(sql`coalesce(${users.talent}::text, '')`, pattern),
          ilike(users.fullName, pattern),
          ilike(users.username, pattern),
          sql`exists (select 1 from unnest(${users.otherTalents}) t where t::text ilike ${pattern})`
        )
      )
    );
  return rows.map((row) => {
    const json = userJson(row) as Record<string, unknown>;
    delete json.email;
    delete json.phoneNumber;
    return json;
  });
}

async function getAllUsers() {
  const rows = await db.select().from(users).orderBy(users.createdAt);
  return rows.map((row) => userJson(row));
}

async function deleteUser(id) {
  if (isId(id)) await db.delete(users).where(eq(users._id, id));
  return {
    message: 'Success',
  };
}

function validateText(value, field, { min = 0, max }) {
  if (typeof value !== 'string') {
    throw new ErrorResponse(`${field} must be text`, 400);
  }
  const trimmed = value.trim();
  if (trimmed.length < min || trimmed.length > max) {
    throw new ErrorResponse(
      `${field} must be between ${min} and ${max} characters`,
      400
    );
  }
  return trimmed;
}

function validateWebUrl(value, field, { httpsOnly = false } = {}) {
  const url = validateText(value, field, { min: 1, max: 2048 });
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && (httpsOnly || parsed.protocol !== 'http:')) {
      throw new Error();
    }
  } catch {
    throw new ErrorResponse(
      `${field} must be a valid ${httpsOnly ? 'HTTPS' : 'HTTP or HTTPS'} URL`,
      400
    );
  }
  return url;
}

function validateStringList(
  value,
  field,
  { maxItems, maxLength = 2000, url = false, httpsOnly = false }
) {
  if (!Array.isArray(value) || value.length > maxItems) {
    throw new ErrorResponse(`${field} must contain no more than ${maxItems} entries`, 400);
  }
  return value.map((item) =>
    url
      ? validateWebUrl(item, field, { httpsOnly })
      : validateText(item, field, { min: 1, max: maxLength })
  );
}

function validateProfileFields(fields) {
  if (fields.fullName !== undefined) {
    fields.fullName = validateText(fields.fullName, 'Full name', { min: 3, max: 100 });
  }
  if (fields.username !== undefined) {
    fields.username = validateText(fields.username, 'Username', { min: 3, max: 30 });
  }
  if (fields.bio !== undefined) {
    fields.bio = validateText(fields.bio, 'Bio', { max: 1000 });
  }
  if (fields.phoneNumber !== undefined) {
    fields.phoneNumber = validateText(fields.phoneNumber, 'Phone number', { max: 30 });
  }
  if (fields.links !== undefined) {
    fields.links = validateStringList(fields.links, 'Links', {
      maxItems: 20,
      url: true,
    });
  }
  if (fields.showcaseVids !== undefined) {
    fields.showcaseVids = validateStringList(fields.showcaseVids, 'Video links', {
      maxItems: 10,
      url: true,
    });
  }
  if (fields.showcasePics !== undefined) {
    fields.showcasePics = validateStringList(fields.showcasePics, 'Showcase photos', {
      maxItems: 10,
      url: true,
      httpsOnly: true,
    });
  }
  if (fields.certifications !== undefined) {
    fields.certifications = validateStringList(fields.certifications, 'Certifications', {
      maxItems: 30,
      maxLength: 150,
    });
  }
  if (fields.address !== undefined) {
    if (
      !fields.address ||
      typeof fields.address !== 'object' ||
      Array.isArray(fields.address)
    ) {
      throw new ErrorResponse('Address must include a country and region', 400);
    }
    fields.address = {
      country: validateText(fields.address.country, 'Country', { min: 2, max: 3 }),
      region: validateText(fields.address.region, 'Region', { min: 1, max: 100 }),
    };
  }
  if (fields.otherTalents !== undefined) {
    if (
      !Array.isArray(fields.otherTalents) ||
      fields.otherTalents.length > 10 ||
      fields.otherTalents.some((talent) => !Object.values(TALENT).includes(talent))
    ) {
      throw new ErrorResponse('Other talents must be a list of valid talents', 400);
    }
  }
  if (fields.avatar !== undefined) {
    fields.avatar = validateWebUrl(fields.avatar, 'Avatar', { httpsOnly: true });
  }
  return fields;
}

async function updateSelf(id, body) {
  const allowedFields = [
    'fullName',
    'username',
    'talent',
    'otherTalents',
    'bio',
    'links',
    'phoneNumber',
    'address',
    'birthdate',
    'gender',
    'avatar',
    'showcasePics',
    'showcaseVids',
    'certifications',
  ];
  const safeFields = Object.fromEntries(
    Object.entries(body).filter(([key]) => allowedFields.includes(key))
  );
  if (Object.keys(safeFields).length === 0) {
    throw new ErrorResponse('No editable profile fields were provided', 400);
  }
  validateProfileFields(safeFields);
  const { address, ...rest } = safeFields as Record<string, any>;
  if (rest.birthdate !== undefined) rest.birthdate = new Date(rest.birthdate);
  let row: UserRow | null;
  try {
    row = isId(String(id)) ? await updateUserRow(String(id), { ...rest, ...addressColumns(address) }) : null;
  } catch (error) {
    if (isUniqueViolation(error)) throw new ErrorResponse('A record with these details already exists', 409);
    throw error;
  }
  const user = row ? (userJson(row) as any) : null;
  if (!user) throw new ErrorResponse('User does not exist', 404);
  const token = await generateJWT(user._id.toString());
  return {
    _id: user._id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    verification: user.verification,
    bio: user.bio,
    links: user.links,
    showcasePics: user.showcasePics,
    showcaseVids: user.showcaseVids,
    certifications: user.certifications,
    phoneNumber: user.phoneNumber,
    address: user.address,
    birthdate: user.birthdate,
    gender: user.gender,
    otherTalents: user.otherTalents,
    username: user.username,
    talent: user.talent,
    avatar: user.avatar,
    token,
  };
}

async function deleteUsers() {
  return db.delete(users);
}

export {
  getUser,
  getUserRow,
  updateUserRow,
  getMatchingUsers,
  getAllUsers,
  deleteUser,
  updateSelf,
  deleteUsers,
};
