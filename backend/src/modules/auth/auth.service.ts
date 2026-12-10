import type { AuthUser, LoginInput, RegisterInput } from '@multistore/shared';
import { type Prisma } from '../../generated/prisma/client.js';
import { signSession } from '../../lib/jwt.js';
import { hashPassword, verifyPassword } from '../../lib/password.js';
import { prisma } from '../../lib/prisma.js';
import { HttpError } from '../../utils/http-error.js';

const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

type PublicUserRow = Prisma.UserGetPayload<{ select: typeof publicUserSelect }>;

function toAuthUser(user: PublicUserRow): AuthUser {
  return { ...user, createdAt: user.createdAt.toISOString() };
}

// Compared against when the email is unknown, so both paths take about the same time
// and response timing does not reveal which emails have accounts.
const dummyHash = hashPassword('timing-equalizer-not-a-real-password');

export interface AuthResult {
  user: AuthUser;
  token: string;
}

export async function register(input: RegisterInput): Promise<AuthResult> {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });
  if (existing) {
    throw HttpError.conflict('An account with this email already exists', {
      email: ['An account with this email already exists'],
    });
  }

  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash: await hashPassword(input.password),
    },
    select: publicUserSelect,
  });

  return { user: toAuthUser(user), token: signSession({ sub: user.id, email: user.email }) };
}

export async function login(input: LoginInput): Promise<AuthResult> {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    select: { ...publicUserSelect, passwordHash: true },
  });

  const valid = await verifyPassword(input.password, user?.passwordHash ?? (await dummyHash));
  if (!user || !valid) {
    throw HttpError.unauthorized('Invalid email or password');
  }

  const { passwordHash: _hash, ...publicUser } = user;
  return {
    user: toAuthUser(publicUser),
    token: signSession({ sub: user.id, email: user.email }),
  };
}

export async function getUserById(id: string): Promise<AuthUser> {
  const user = await prisma.user.findUnique({ where: { id }, select: publicUserSelect });
  if (!user) throw HttpError.unauthorized();
  return toAuthUser(user);
}
