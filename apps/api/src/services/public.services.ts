import type {
  PublicAuditionPostDto,
  PublicTalentDto,
} from '@crew-finder/contracts';
import AuditionPostModel from '../models/auditionPost.mongoose.js';
import UserModel from '../models/user.mongoose.js';
import { ROLE } from '../constants/enums.constants.js';
import { ErrorResponse } from '../utils/errorResponse.js';

const OBJECT_ID = /^[a-f\d]{24}$/i;

const TALENT_FIELDS =
  '_id fullName username role talent otherTalents bio avatar showcasePics showcaseVids links certifications verification address.country address.region';

function assertObjectId(id: string, message: string) {
  if (typeof id !== 'string' || !OBJECT_ID.test(id)) {
    throw new ErrorResponse(message, 404);
  }
}

async function getPublicAuditionPost(id: string): Promise<PublicAuditionPostDto> {
  assertObjectId(id, 'Audition post not found');
  const post = await AuditionPostModel.findById(id)
    .populate<{
      author: {
        _id: unknown;
        fullName: string;
        avatar?: string;
        verification?: PublicAuditionPostDto['author']['verification'];
      } | null;
    }>('author', '_id fullName avatar verification')
    .populate<{ project: { _id: unknown; title: string } | null }>('project', '_id title')
    .lean();
  if (!post || !post.author) {
    throw new ErrorResponse('Audition post not found', 404);
  }
  return {
    _id: String(post._id),
    title: post.title,
    text: post.text,
    talents: post.talents as PublicAuditionPostDto['talents'],
    ageRange: { min: post.ageRange?.min ?? 0, max: post.ageRange?.max ?? 0 },
    languages: post.languages,
    gender: post.gender as PublicAuditionPostDto['gender'],
    region: post.region,
    isAcceptingApplication: post.isAcceptingApplication ?? true,
    applicationCount: post.applicationCount ?? 0,
    createdAt: new Date(post.createdAt).toISOString(),
    project: post.project
      ? { _id: String(post.project._id), title: post.project.title }
      : undefined,
    author: {
      _id: String(post.author._id),
      fullName: post.author.fullName,
      avatar: post.author.avatar || undefined,
      verification: post.author.verification || undefined,
    },
  };
}

async function getPublicTalent(id: string): Promise<PublicTalentDto> {
  assertObjectId(id, 'Profile not found');
  const user = await UserModel.findOne({
    _id: id,
    isActive: true,
    role: { $ne: ROLE.ADMIN },
  })
    .select(TALENT_FIELDS)
    .lean();
  if (!user) throw new ErrorResponse('Profile not found', 404);
  return {
    _id: String(user._id),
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
    address: user.address
      ? { country: user.address.country, region: user.address.region }
      : undefined,
  };
}

export { getPublicAuditionPost, getPublicTalent };
