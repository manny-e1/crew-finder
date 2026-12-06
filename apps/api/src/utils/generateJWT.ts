import jwt from 'jsonwebtoken'

export const generateJWT = (id: string) => {
    const secret = process.env.SECRET_KEY;
    if (!secret) throw new Error('SECRET_KEY is not configured');
    return jwt.sign({
        id,
    }, secret)
}
