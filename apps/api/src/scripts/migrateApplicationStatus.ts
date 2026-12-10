import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { pathToFileURL } from 'url';
import ApplicationModel from '../models/application.mongoose.js';
import { STATUS } from '../constants/enums.constants.js';

export const LEGACY_STATUS_MAP: Record<string, string> = {
  PENDING: STATUS.APPLIED,
  APPROVED: STATUS.SHORTLISTED,
};

export async function migrateApplicationStatus() {
  const collection = ApplicationModel.collection;
  let applications = 0;
  let historyEntries = 0;
  for (const [legacy, current] of Object.entries(LEGACY_STATUS_MAP)) {
    const statusResult = await collection.updateMany(
      { applicationStatus: legacy },
      { $set: { applicationStatus: current } }
    );
    const historyResult = await collection.updateMany(
      { 'statusHistory.status': legacy },
      { $set: { 'statusHistory.$[entry].status': current } },
      { arrayFilters: [{ 'entry.status': legacy }] }
    );
    applications += statusResult.modifiedCount;
    historyEntries += historyResult.modifiedCount;
  }
  return { applications, historyEntries };
}

async function main() {
  dotenv.config();
  const databaseUrl = process.env.MIGRATION_DB_URL || process.env.MONGO_DB_LOCAL;
  if (!databaseUrl) throw new Error('Set MIGRATION_DB_URL or MONGO_DB_LOCAL');
  await mongoose.connect(databaseUrl);
  try {
    const result = await migrateApplicationStatus();
    console.log(
      `Updated status on ${result.applications} applications and history on ${result.historyEntries} applications`
    );
  } finally {
    await mongoose.disconnect();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
