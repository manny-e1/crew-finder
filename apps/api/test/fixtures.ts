import mongoose from 'mongoose';
import UserModel from '../src/models/user.mongoose.js';
import AuditionPostModel from '../src/models/auditionPost.mongoose.js';
import ConversationModel from '../src/models/conversation.mongoose.js';
import { generatePasswordHash } from '../src/utils/hashpassword.js';
import { testTokenFor } from './auth.js';

export const PASSWORD = 'Test123@pass';

let seq = 0;

export async function clearDatabase() {
  const { collections } = mongoose.connection;
  await Promise.all(Object.values(collections).map((c) => c.deleteMany({})));
}

export async function makeUser(overrides: Record<string, unknown> = {}) {
  seq += 1;
  const user = await UserModel.create({
    fullName: `Test User ${seq}`,
    username: `testuser${seq}`,
    email: `user${seq}@test.com`,
    password: await generatePasswordHash(PASSWORD),
    isActive: true,
    role: 'APPLICANT',
    talent: 'ACTOR',
    birthdate: new Date('1995-01-01'),
    gender: 'FEMALE',
    address: { country: 'Ethiopia', region: 'Addis Ababa' },
    ...overrides,
  });
  return { user, id: user._id.toString(), auth: `Bearer ${testTokenFor(user._id.toString())}` };
}

export const auditionBody = {
  title: 'Lead role in a short film',
  text: 'Looking for a lead actor for a ten minute short film.',
  talents: ['ACTOR'],
  region: 'Addis Ababa',
  gender: ['FEMALE'],
  languages: ['Amharic'],
  endorsementCount: 0,
  ageRange: { min: 18, max: 40 },
};

export async function makeAudition(authorId: string, overrides: Record<string, unknown> = {}) {
  return AuditionPostModel.create({ ...auditionBody, author: authorId, ...overrides });
}

export async function makeConversation(senderId: string, receiverId: string) {
  return ConversationModel.create({ senderId, receiverId });
}
