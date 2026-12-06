import { ROLE, TALENT } from '../../constants/enums.constants.js';
import ApplicationModel from '../../models/application.mongoose.js';
import AuditionPostModel from '../../models/auditionPost.mongoose.js';
import UserModel from '../../models/user.mongoose.js';
import { generateJWT } from '../../utils/generateJWT.js';
import { ErrorResponse } from '../../utils/errorResponse.js';

async function getUser(filter, projection = {}) {
  return UserModel.findOne(filter, projection);
}

async function getMatchingUsers(query) {
  const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return UserModel.find({
    $or: [
      {
        talent: { $regex: escapedQuery, $options: 'i' },
      },
      {
        fullName: { $regex: escapedQuery, $options: 'i' },
      },
      {
        username: { $regex: escapedQuery, $options: 'i' },
      },
      {
        otherTalents: {
          $in: [new RegExp(escapedQuery, 'i')],
        },
      },
    ],
    role: {
      $in: [ROLE.APPLICANT, ROLE.PRO_DIRECTOR],
    },
  }).select(
    '-__v -password -email -phoneNumber -emailConfirmationTokenHash -emailConfirmationTokenExpiresAt -passwordResetTokenHash -passwordResetTokenExpiresAt'
  );
}

async function getAllUsers() {
  return UserModel.find().select(
    '-__v -password -emailConfirmationTokenHash -emailConfirmationTokenExpiresAt -passwordResetTokenHash -passwordResetTokenExpiresAt'
  );
}

async function deleteUser(id) {
  await UserModel.findByIdAndDelete(id);
  await AuditionPostModel.deleteMany({ author: id });
  await ApplicationModel.deleteMany({ applicantId: id });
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
  const user = await UserModel.findByIdAndUpdate(
    id,
    { $set: safeFields },
    { new: true, runValidators: true }
  ).select(
    '-__v -password -emailConfirmationTokenHash -emailConfirmationTokenExpiresAt -passwordResetTokenHash -passwordResetTokenExpiresAt'
  );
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
  return UserModel.deleteMany();
}

export {
  getUser,
  getMatchingUsers,
  getAllUsers,
  deleteUser,
  updateSelf,
  deleteUsers,
};
