import { and, asc, eq, type SQL } from 'drizzle-orm';
import { db } from '../db/index.js';
import { auditionPosts, favorites, type AuditionPostRow, type UserRow } from '../db/schema.js';
import { auditionPostJson, isId, userJson } from '../db/shape.js';
import { ErrorResponse } from '../utils/errorResponse.js';

type FavoriteWithPost = typeof favorites.$inferSelect & {
  post: (AuditionPostRow & { authorUser: UserRow | null }) | null;
};

function favoriteJson({ user, post, ...favorite }: FavoriteWithPost) {
  if (!post) return { ...favorite, auditionPost: null };
  const { authorUser, ...row } = post;
  return {
    ...favorite,
    auditionPost: auditionPostJson(row, userJson(authorUser, ['fullName', 'verification', 'role'])),
  };
}

function findFavorites(where: SQL | undefined) {
  return db.query.favorites.findMany({
    where,
    orderBy: [asc(favorites.createdAt)],
    with: { post: { with: { authorUser: true } } },
  });
}

async function addToFavorites(auditionPostId: unknown, userId: string) {
  if (!isId(auditionPostId)) throw new ErrorResponse('Audition does not exist', 404);
  const post = await db.$count(auditionPosts, eq(auditionPosts._id, auditionPostId));
  if (!post) throw new ErrorResponse('Audition does not exist', 404);
  const fav = await db.$count(
    favorites,
    and(eq(favorites.auditionPost, auditionPostId), eq(favorites.user, userId))
  );
  if (fav) throw new ErrorResponse("You've already favorite this", 400);
  const [created] = await db.insert(favorites).values({ auditionPost: auditionPostId, user: userId }).returning();
  return created;
}

async function getFavorite(id: unknown, userId: string) {
  const [favorite] = isId(id)
    ? await findFavorites(and(eq(favorites._id, id), eq(favorites.user, userId)))
    : [];
  if (!favorite) throw new ErrorResponse('Favorite not found', 404);
  return favoriteJson(favorite);
}

async function checkFavorite(auditionPostId: unknown, userId: string) {
  if (!isId(auditionPostId)) return null;
  const [favorite] = await findFavorites(
    and(eq(favorites.auditionPost, auditionPostId), eq(favorites.user, userId))
  );
  return favorite ? favoriteJson(favorite) : null;
}

async function removeFromFavorites(auditionPostId: unknown, userId: string) {
  if (!isId(auditionPostId)) return { acknowledged: true, deletedCount: 0 };
  const result = await db
    .delete(favorites)
    .where(and(eq(favorites.auditionPost, auditionPostId), eq(favorites.user, userId)));
  return { acknowledged: true, deletedCount: result.rowCount ?? 0 };
}

async function getFavorites(userId: string) {
  const rows = await findFavorites(eq(favorites.user, userId));
  return rows.map(favoriteJson);
}

export {
  addToFavorites,
  getFavorite,
  removeFromFavorites,
  getFavorites,
  checkFavorite,
};
