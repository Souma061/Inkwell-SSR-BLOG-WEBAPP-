import JWT from 'jsonwebtoken';


function generateToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not defined');
  }
  const payload = {
    _id: user._id,
    email: user.email,
    profileImage: user.profileImage,
    role: user.role,
  };
  return JWT.sign(payload, secret, { expiresIn: '1d' });
}


function verifyToken(token) {
  try {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new Error('JWT_SECRET is not defined');
    }
    const decoded = JWT.verify(token, secret);
    return decoded;
  } catch (error) {
    return null;
  }
}


export { generateToken, verifyToken };
