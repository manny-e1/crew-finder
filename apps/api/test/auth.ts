import jwt from 'jsonwebtoken';

export const testTokenFor = (id: string) =>
  jwt.sign({ id }, process.env.SECRET_KEY!);
