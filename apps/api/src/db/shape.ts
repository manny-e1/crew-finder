import type { AuditionPostRow, UserRow } from './schema.js';

export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isId(value: unknown): value is string {
  return typeof value === 'string' && UUID_PATTERN.test(value);
}

const PRIVATE_USER_FIELDS = [
  'password',
  'emailConfirmationTokenHash',
  'emailConfirmationTokenExpiresAt',
  'passwordResetTokenHash',
  'passwordResetTokenExpiresAt',
] as const;

type UserJson = Omit<UserRow, 'addressCountry' | 'addressRegion'> & {
  address: { country: string; region: string };
};

// Rebuilds the document shape the API returned under Mongo: _id and a nested address.
export function userJson(row: Partial<UserRow> | null | undefined, fields?: readonly string[]) {
  if (!row) return row ?? null;
  const { addressCountry, addressRegion, ...rest } = row;
  const full: Record<string, unknown> = { ...rest };
  if (addressCountry !== undefined || addressRegion !== undefined) {
    full.address = { country: addressCountry, region: addressRegion };
  }
  if (!fields) {
    for (const key of PRIVATE_USER_FIELDS) delete full[key];
    return full as Partial<UserJson>;
  }
  const picked: Record<string, unknown> = { _id: row._id };
  for (const key of fields) if (key in full) picked[key] = full[key];
  return picked as Partial<UserJson>;
}

export function userWithSecrets(row: UserRow) {
  const { addressCountry, addressRegion, ...rest } = row;
  return { ...rest, address: { country: addressCountry, region: addressRegion } };
}

export function addressColumns(address?: { country?: string; region?: string } | null) {
  if (!address) return {};
  return {
    ...(address.country !== undefined ? { addressCountry: address.country } : {}),
    ...(address.region !== undefined ? { addressRegion: address.region } : {}),
  };
}

export function auditionPostJson<A = string>(row: AuditionPostRow, author?: A) {
  const { ageMin, ageMax, ...rest } = row;
  return {
    ...rest,
    ageRange: { min: ageMin, max: ageMax },
    ...(author !== undefined ? { author } : {}),
  };
}

export function ageRangeColumns(ageRange?: { min?: number; max?: number } | null) {
  if (!ageRange) return {};
  return {
    ...(ageRange.min !== undefined ? { ageMin: ageRange.min } : {}),
    ...(ageRange.max !== undefined ? { ageMax: ageRange.max } : {}),
  };
}

export function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, (c) => `\\${c}`);
}

export function isUniqueViolation(error: unknown) {
  const err = error as { code?: string; cause?: { code?: string } };
  return err?.code === '23505' || err?.cause?.code === '23505';
}
