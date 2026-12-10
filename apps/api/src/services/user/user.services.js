import { ROLE } from '../../constants/enums.constants.js';
import ApplicationModel from '../../models/application.mongoose.js';
import AuditionPostModel from '../../models/auditionPost.mongoose.js';
import UserModel from '../../models/user.mongoose.js';
import { generateJWT } from '../../utils/generateJWT.js';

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
  const user = await UserModel.findByIdAndUpdate(
    id,
    { $set: safeFields },
    { new: true, runValidators: true }
  ).select(
    '-__v -password -emailConfirmationTokenHash -emailConfirmationTokenExpiresAt -passwordResetTokenHash -passwordResetTokenExpiresAt'
  );
  const token = await generateJWT(user._id);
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
