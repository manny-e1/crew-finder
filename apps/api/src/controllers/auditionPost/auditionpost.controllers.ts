import type {
  CreateAuditionPostRequest,
  UpdateAuditionPostRequest,
} from '@crew-finder/contracts';
import type { Request, Response } from 'express';
import {
  createAuditionPost,
  deleteAuditionPost,
  deleteAuditionPosts,
  getAuditionPost,
  getAuditionPosts,
  getMatchedAuditionPosts,
  getPersonalizedAuditionPosts,
  updateAuditionPost,
} from '../../services/auditionpost.services.js';
import { ErrorResponse } from '../../utils/errorResponse.js';
import { validationResult } from 'express-validator';
import { GENDER, ROLE, TALENT } from '../../constants/enums.constants.js';
import { emit } from '../../events.js';

function parseEnumFilter(value, allowedValues, fieldName) {
  if (value === undefined) return undefined;
  if (!value || typeof value.in !== 'string') {
    throw new ErrorResponse(`Invalid ${fieldName} filter`, 400);
  }
  const values = value.in.split(',').map((item) => item.trim().toUpperCase());
  if (values.length > 20 || values.some((item) => !allowedValues.includes(item))) {
    throw new ErrorResponse(`Invalid ${fieldName} filter`, 400);
  }
  return values;
}

function nestBracketKeys(query: Record<string, unknown>) {
  const nested: Record<string, any> = {};
  for (const [key, value] of Object.entries(query)) {
    const match = /^(\w+)\[(\w+)\]$/.exec(key);
    if (!match) {
      nested[key] = value;
      continue;
    }
    const [, field, operator] = match;
    if (nested[field] !== undefined && (typeof nested[field] !== 'object' || nested[field] === null)) {
      throw new ErrorResponse('Unsupported audition post filter', 400);
    }
    nested[field] = { ...(nested[field] ?? {}), [operator]: value };
  }
  return nested;
}

function getPagination(query) {
  const page = query.page === undefined ? 1 : Number(query.page);
  const limit = query.limit === undefined ? 20 : Number(query.limit);
  const sort = query.sort === undefined ? 'newest' : query.sort;
  if (
    !Number.isInteger(page) ||
    page < 1 ||
    page > 10000 ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 50 ||
    !['newest', 'oldest', 'applications'].includes(sort)
  ) {
    throw new ErrorResponse('Invalid pagination or sort options', 400);
  }
  return { page, limit, sort };
}

async function httpCreateAuditionPost(
  req: Request<Record<string, string>, unknown, CreateAuditionPostRequest>,
  res: Response
) {
  let errorMessages = {};
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    errors.array().forEach((error) => {
      errorMessages[error.type === 'field' ? error.path : 'request'] = error.msg;
    });
    throw new ErrorResponse(JSON.stringify(errorMessages), 400);
  }
  const auditionPost = await createAuditionPost(req.body, req.user._id);
  await emit('auditionPost.created', {
    auditionPostId: auditionPost._id.toString(),
    authorId: req.user._id.toString(),
  });
  return res.status(201).json(auditionPost);
}

async function httpGetAuditionPosts(req, res) {
  const query = nestBracketKeys(req.query);
  const allowedKeys = [
    'gender',
    'talents',
    'applicationCount',
    'region',
    'page',
    'limit',
    'sort',
  ];
  if (Object.keys(query).some((key) => !allowedKeys.includes(key))) {
    throw new ErrorResponse('Unsupported audition post filter', 400);
  }

  const filter: Parameters<typeof getAuditionPosts>[0] = {};
  const talents = parseEnumFilter(query.talents, Object.values(TALENT), 'talents');
  const genders = parseEnumFilter(query.gender, Object.values(GENDER), 'gender');
  if (talents) filter.talents = talents;
  if (genders) filter.genders = genders;

  const applicationCount = query.applicationCount;
  if (applicationCount !== undefined) {
    if (!applicationCount || typeof applicationCount !== 'object') {
      throw new ErrorResponse('Invalid application count filter', 400);
    }
    const range: { gte?: number; lte?: number } = {};
    for (const operator of ['gte', 'lte']) {
      if (applicationCount[operator] === undefined) continue;
      const value = Number(applicationCount[operator]);
      if (!Number.isInteger(value) || value < 0 || value > 1000000) {
        throw new ErrorResponse('Invalid application count filter', 400);
      }
      range[operator] = value;
    }
    if (Object.keys(range).length === 0) {
      throw new ErrorResponse('Invalid application count filter', 400);
    }
    filter.applicationCount = range;
  }

  if (query.region !== undefined) {
    if (typeof query.region !== 'string' || query.region.length > 100) {
      throw new ErrorResponse('Invalid region filter', 400);
    }
    filter.region = query.region;
  }
  return res
    .status(200)
    .json(await getAuditionPosts(filter, getPagination(query)));
}

async function httpGetMatchedAuditionPosts(req, res) {
  const allowedKeys = ['search', 'page', 'limit', 'sort'];
  if (Object.keys(req.query).some((key) => !allowedKeys.includes(key))) {
    throw new ErrorResponse('Unsupported audition post search option', 400);
  }
  const query = req.query.search ?? '';
  if (typeof query !== 'string' || query.length > 100) {
    throw new ErrorResponse('Search must be 100 characters or fewer', 400);
  }

  return res
    .status(200)
    .json(await getMatchedAuditionPosts(query, getPagination(req.query)));
}

async function httpGetPersonalizedAuditionPosts(req, res) {
  return res.status(200).json(await getPersonalizedAuditionPosts(req.user));
}

async function httpGetAuditionPost(req, res) {
  const auditionPost = await getAuditionPost(req.params.id);
  if (!auditionPost) {
    throw new ErrorResponse('Audition does not exist', 404);
  }
  return res.status(200).json(auditionPost);
}

async function httpUpdateAuditionPost(
  req: Request<Record<string, string>, unknown, UpdateAuditionPostRequest>,
  res: Response
) {
  const auditionpost = await getAuditionPost(req.params.id);
  if (!auditionpost) {
    throw new ErrorResponse('Audition does not exist', 404);
  }
  if (
    auditionpost.author._id.toString() !== req.user._id.toString() &&
    req.user.role !== ROLE.ADMIN
  )
    throw new ErrorResponse("You're not authorized to do this", 403);

  const allowedFields = [
    'title',
    'text',
    'talents',
    'ageRange',
    'languages',
    'gender',
    'region',
    'isAcceptingApplication',
  ];
  const updates = Object.fromEntries(
    Object.entries(req.body).filter(([key]) => allowedFields.includes(key))
  );

  const result = await updateAuditionPost(auditionpost._id, updates);
  await emit('auditionPost.updated', {
    auditionPostId: auditionpost._id.toString(),
    authorId: auditionpost.author._id.toString(),
  });
  return res.status(200).json(result);
}

async function httpDeleteAuditionPost(req, res) {
  const auditionExists = await getAuditionPost(req.params.id);
  if (!auditionExists) {
    throw new ErrorResponse('Audition does not exist', 404);
  }
  if (
    auditionExists.author._id.toString() !== req.user._id.toString() &&
    req.user.role !== ROLE.ADMIN
  ) {
    throw new ErrorResponse("You're not authorized to do this", 403);
  }
  const deleted = await deleteAuditionPost(req.params.id);
  await emit('auditionPost.deleted', {
    auditionPostId: auditionExists._id.toString(),
    authorId: auditionExists.author._id.toString(),
  });
  return res.status(200).json(deleted);
}

async function httpDeleteAuditionPosts(req, res) {
  const auditionsExist = await getAuditionPosts();
  if (!auditionsExist) {
    throw new ErrorResponse('There is no audition to show', 404);
  }
  return res.status(200).json(await deleteAuditionPosts());
}

export {
  httpCreateAuditionPost,
  httpUpdateAuditionPost,
  httpGetAuditionPosts,
  httpGetAuditionPost,
  httpDeleteAuditionPost,
  httpDeleteAuditionPosts,
  httpGetPersonalizedAuditionPosts,
  httpGetMatchedAuditionPosts,
};
