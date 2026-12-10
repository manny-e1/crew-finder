import dotenv from 'dotenv';
import mongoose from 'mongoose';
import UserModel from '../models/user.mongoose.js';
import AuditionPostModel from '../models/auditionPost.mongoose.js';
import ApplicationModel from '../models/application.mongoose.js';
import { generatePasswordHash } from '../utils/hashpassword.js';

dotenv.config();

const DEV_PASSWORD = 'Crew-dev-123!';

async function seed() {
  const url = process.env.MONGO_DB_LOCAL;
  if (!url || !/_dev$/.test(new URL(url).pathname)) {
    throw new Error('MONGO_DB_LOCAL must point to a database ending in _dev');
  }
  await mongoose.connect(url);
  await mongoose.connection.dropDatabase();

  const password = await generatePasswordHash(DEV_PASSWORD);
  const base = {
    password,
    isActive: true,
    birthdate: new Date('1994-05-10'),
    address: { country: 'ET', region: 'Addis Ababa' },
  };
  const [admin, director, actor, gaffer] = await UserModel.create([
    { ...base, fullName: 'Dev Admin', username: 'devadmin', email: 'admin@crewfinder.test', role: 'ADMIN', gender: 'MALE' },
    { ...base, fullName: 'Selam Director', username: 'selamdir', email: 'director@crewfinder.test', role: 'PRO_DIRECTOR', talent: 'DIRECTOR', gender: 'FEMALE' },
    { ...base, fullName: 'Hanna Actor', username: 'hannaact', email: 'actor@crewfinder.test', role: 'APPLICANT', talent: 'ACTOR', gender: 'FEMALE', bio: 'Stage and screen actor from Addis.' },
    { ...base, fullName: 'Dawit Gaffer', username: 'dawitgaf', email: 'gaffer@crewfinder.test', role: 'APPLICANT', talent: 'GAFFER', gender: 'MALE' },
  ]);

  const post = {
    author: director._id,
    languages: ['Amharic'],
    region: 'Addis Ababa',
    endorsementCount: 0,
    ageRange: { min: 18, max: 45 },
  };
  const [lead, crew] = await AuditionPostModel.create([
    { ...post, title: 'Lead actress for a short film', text: 'Ten minute drama shooting in Addis next month. Paid role.', talents: ['ACTOR'], gender: ['FEMALE'] },
    { ...post, title: 'Gaffer for a music video', text: 'Two day shoot, lighting kit provided.', talents: ['GAFFER'], gender: ['MALE', 'FEMALE'] },
  ]);

  const applied = (applicantId, auditionPostId) => ({
    applicantId,
    auditionPostId,
    applicationLetter: 'I would love to be part of this project and am available on all shoot days.',
    applicationStatus: 'APPLIED' as const,
    statusHistory: [{ status: 'APPLIED' as const, changedBy: applicantId, changedAt: new Date() }],
  });
  await ApplicationModel.create([applied(actor._id, lead._id), applied(gaffer._id, crew._id)]);
  await AuditionPostModel.updateMany({ _id: { $in: [lead._id, crew._id] } }, { applicationCount: 1 });

  console.log(`seeded ${[admin, director, actor, gaffer].map((u) => u.email).join(', ')}`);
  await mongoose.disconnect();
}

seed().catch(async (error) => {
  console.error(error.message);
  await mongoose.disconnect();
  process.exit(1);
});
