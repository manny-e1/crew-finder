import jwt from 'jsonwebtoken';
import { generatePasswordHash, validatePassword } from '../../src/utils/hashpassword.js';
import { generateToken, hashToken } from '../../src/utils/generateToken.js';
import { generateJWT } from '../../src/utils/generateJWT.js';

test('hashes and checks passwords', async () => {
  const hash = await generatePasswordHash('Secret123@');
  expect(hash).not.toBe('Secret123@');
  expect(await validatePassword('Secret123@', hash)).toBe(true);
  expect(await validatePassword('Wrong123@', hash)).toBe(false);
});

test('generated tokens hash to the stored value', () => {
  const { token, hashedToken, expiration } = generateToken();
  expect(hashToken(token)).toBe(hashedToken);
  expect(Number(new Date(expiration))).toBeGreaterThan(Date.now());
});

test('jwt carries the user id', () => {
  const decoded = jwt.verify(generateJWT('abc123'), process.env.SECRET_KEY!) as { id: string };
  expect(decoded.id).toBe('abc123');
});
