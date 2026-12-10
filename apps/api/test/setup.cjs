require('dotenv').config();

const mongoose = require('mongoose');

function refersToSameDatabase(left, right) {
  if (!left || !right) return false;
  const leftUrl = new URL(left);
  const rightUrl = new URL(right);
  return (
    leftUrl.protocol === rightUrl.protocol &&
    leftUrl.hostname === rightUrl.hostname &&
    leftUrl.port === rightUrl.port &&
    leftUrl.pathname === rightUrl.pathname
  );
}

beforeAll(async () => {
  const testUri = process.env.MONGO_DB_TEST;
  if (!testUri) {
    throw new Error('MONGO_DB_TEST must point to a dedicated test database');
  }
  const databaseName = new URL(testUri).pathname.slice(1);
  if (!/_test$/i.test(databaseName)) {
    throw new Error('The MONGO_DB_TEST database name must end in _test');
  }
  if (
    refersToSameDatabase(testUri, process.env.MONGO_DB_LOCAL) ||
    refersToSameDatabase(testUri, process.env.MONGO_DB_PRODUCTION)
  ) {
    throw new Error('MONGO_DB_TEST must not point to a shared application database');
  }
  await mongoose.connect(testUri, {
    useNewUrlParser: true,
    useCreateIndex: true,
    useUnifiedTopology: true,
  });
});

afterAll(async () => {
  await mongoose.disconnect();
});
