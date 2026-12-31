const { hashPassword, verifyPassword } = require('../auth/password');
const { HttpError } = require('../http');
const { User } = require('../models');
const { assertSignInAllowed, clearFailedSignIns, recordFailedSignIn } = require('./signInLimit');

const MIN_PASSWORD_LENGTH = 8;
const normaliseEmail = (email) => email.trim().toLowerCase();
// Unknown emails cost the same work as wrong passwords, so timing reveals neither.
const unknownUserHash = hashPassword('unknown user');

const toPublicUser = ({ id, email, role }) => ({ id, email, role });

function readCredentials({ email, password } = {}) {
  if (typeof email !== 'string' || !email.includes('@') || typeof password !== 'string') {
    throw new HttpError(400, 'Email and password are required');
  }
  return { email: normaliseEmail(email), password };
}

async function createUser(body) {
  const { email, password } = readCredentials(body);
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new HttpError(400, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
  }
  try {
    return await User.create({ email, password: await hashPassword(password) });
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      throw new HttpError(409, 'An account with this email already exists');
    }
    throw error;
  }
}

// address is the visitor's network address, which limits repeated guessing.
async function authenticate(body, address) {
  const { email, password } = readCredentials(body);
  await assertSignInAllowed(email, address);
  const user = await User.findOne({ where: { email } });
  const valid = await verifyPassword(password, user ? user.password : await unknownUserHash);
  if (!user || !valid) {
    await recordFailedSignIn(email, address);
    throw new HttpError(401, 'Invalid email or password');
  }
  await clearFailedSignIns(email, address);
  return user;
}

// Used by the make-admin command only; no route leads here.
async function makeAdmin(email) {
  if (typeof email !== 'string' || !email.includes('@')) throw new HttpError(400, 'Give the email of an account');
  const user = await User.findOne({ where: { email: normaliseEmail(email) } });
  if (!user) throw new HttpError(404, 'No account has this email. Sign up on the site first');
  return user.update({ role: 'admin' });
}

module.exports = { authenticate, createUser, makeAdmin, toPublicUser };
