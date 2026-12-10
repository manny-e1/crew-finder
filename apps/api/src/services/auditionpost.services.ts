import ApplicationModel from '../models/application.mongoose.js';
import AuditionPostModel from '../models/auditionPost.mongoose.js';
import type { SortOrder } from 'mongoose';

type Pagination = {
  page?: number;
  limit?: number;
  sort?: 'newest' | 'oldest' | 'applications';
};

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function createAuditionPost(body, author) {
  return AuditionPostModel.create({
    ...body,
    author,
  });
}

async function getAuditionPosts(filter = {}, pagination: Pagination = {}) {
  const { page = 1, limit = 20, sort = 'newest' } = pagination;
  const sortOrder: Record<string, SortOrder> =
    sort === 'oldest'
      ? { createdAt: 1 }
      : sort === 'applications'
      ? { applicationCount: -1, createdAt: -1 }
      : { createdAt: -1 };
  const [items, total] = await Promise.all([
    AuditionPostModel.find(filter)
      .sort(sortOrder)
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('author', 'id fullName role verification address'),
    AuditionPostModel.countDocuments(filter),
  ]);
  return { items, total, page, limit, pageCount: Math.ceil(total / limit) };
}

async function getMatchedAuditionPosts(query: string, pagination: Pagination = {}) {
  const { page = 1, limit = 20, sort = 'newest' } = pagination;
  const sortOrder: Record<string, SortOrder> =
    sort === 'oldest'
      ? { createdAt: 1 }
      : sort === 'applications'
      ? { applicationCount: -1, createdAt: -1 }
      : { createdAt: -1 };
  const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regexx = new RegExp(escapedQuery, 'i');
  const filter = {
    $or: [
      {
        title: regexx,
      },
      {
        region: regexx,
      },
      {
        text: regexx,
      },
      {
        talents: {
          $in: [regexx],
        },
      },
      {
        languages: {
          $in: [regexx],
        },
      },
    ],
  };
  const [items, total] = await Promise.all([
    AuditionPostModel.find(filter)
      .sort(sortOrder)
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('author', 'id fullName role verification address'),
    AuditionPostModel.countDocuments(filter),
  ]);
  return { items, total, page, limit, pageCount: Math.ceil(total / limit) };
}

async function getPersonalizedAuditionPosts(userData) {
  const talents = [...userData.otherTalents, userData.talent];
  const region = userData.address.region;
  return AuditionPostModel.find({
    $and: [
      {
        gender: userData.gender,
      },
      {
        region: { $regex: escapeRegex(region), $options: 'i' },
      },
      {
        talents: {
          $in: talents,
        },
      },
    ],
  }).populate('author', 'id fullName role verification address');
}

async function getAuditionPost(id) {
  return AuditionPostModel.findById(id).populate(
    'author',
    'id fullName role verification address'
  );
}

async function updateAuditionPost(id, body) {
  return AuditionPostModel.updateOne(
    { _id: id },
    { $set: body },
    { runValidators: true }
  );
}

async function deleteAuditionPost(id) {
  const deleted = await AuditionPostModel.findByIdAndDelete(id);
  await ApplicationModel.deleteMany({ auditionPostId: id });

  return deleted;
}

async function deleteAuditionPosts() {
  return AuditionPostModel.deleteMany();
}

async function getApplicationCount(id) {
  const auditionPost = await getAuditionPost(id);
  if (!auditionPost) return 0;
  return auditionPost.applicationCount;
}

export {
  createAuditionPost,
  getAuditionPosts,
  getAuditionPost,
  updateAuditionPost,
  deleteAuditionPost,
  deleteAuditionPosts,
  getApplicationCount,
  getPersonalizedAuditionPosts,
  getMatchedAuditionPosts,
};
