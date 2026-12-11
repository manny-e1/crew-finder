import type {
  PublicAuditionPostDto,
  PublicTalentDto,
} from '@crew-finder/contracts';
import { and, eq, ne } from 'drizzle-orm';
import { ROLE } from '../constants/enums.constants.js';
import { db } from '../db/index.js';
import { auditionPosts, projects, users } from '../db/schema.js';
import { isId } from '../db/shape.js';
import { ErrorResponse } from '../utils/errorResponse.js';

function assertId(id: string, message: string) {
  if (!isId(id)) throw new ErrorResponse(message, 404);
}

async function getPublicAuditionPost(id: string): Promise<PublicAuditionPostDto> {
  assertId(id, 'Audition post not found');
  const [row] = await db
    .select({
      post: auditionPosts,
      author: {
        _id: users._id,
        fullName: users.fullName,
        avatar: users.avatar,
        verification: users.verification,
      },
      project: { _id: projects._id, title: projects.title },
    })
    .from(auditionPosts)
    .innerJoin(users, eq(users._id, auditionPosts.author))
    .leftJoin(projects, eq(projects._id, auditionPosts.project))
    .where(eq(auditionPosts._id, id))
    .limit(1);
  if (!row) throw new ErrorResponse('Audition post not found', 404);
  const { post, author, project } = row;
  return {
    _id: post._id,
    title: post.title,
    text: post.text,
    talents: post.talents as PublicAuditionPostDto['talents'],
    ageRange: { min: post.ageMin ?? 0, max: post.ageMax ?? 0 },
    languages: post.languages,
    gender: post.gender as PublicAuditionPostDto['gender'],
    region: post.region,
    isAcceptingApplication: post.isAcceptingApplication ?? true,
    applicationCount: post.applicationCount ?? 0,
    createdAt: post.createdAt.toISOString(),
    project: project ? { _id: project._id, title: project.title } : undefined,
    author: {
      _id: author._id,
      fullName: author.fullName,
      avatar: author.avatar || undefined,
      verification: author.verification || undefined,
    },
  };
}

async function getPublicTalent(id: string): Promise<PublicTalentDto> {
  assertId(id, 'Profile not found');
  const [user] = await db
    .select({
      _id: users._id,
      fullName: users.fullName,
      username: users.username,
      role: users.role,
      talent: users.talent,
      otherTalents: users.otherTalents,
      bio: users.bio,
      avatar: users.avatar,
      showcasePics: users.showcasePics,
      showcaseVids: users.showcaseVids,
      links: users.links,
      certifications: users.certifications,
      verification: users.verification,
      addressCountry: users.addressCountry,
      addressRegion: users.addressRegion,
    })
    .from(users)
    .where(and(eq(users._id, id), eq(users.isActive, true), ne(users.role, ROLE.ADMIN)))
    .limit(1);
  if (!user) throw new ErrorResponse('Profile not found', 404);
  return {
    _id: user._id,
    fullName: user.fullName,
    username: user.username,
    role: user.role as PublicTalentDto['role'],
    talent: (user.talent || undefined) as PublicTalentDto['talent'],
    otherTalents: user.otherTalents as PublicTalentDto['otherTalents'],
    bio: user.bio || undefined,
    avatar: user.avatar || undefined,
    showcasePics: user.showcasePics,
    showcaseVids: user.showcaseVids,
    links: user.links,
    certifications: user.certifications,
    verification: (user.verification || undefined) as PublicTalentDto['verification'],
    address: { country: user.addressCountry, region: user.addressRegion },
  };
}

export { getPublicAuditionPost, getPublicTalent };
