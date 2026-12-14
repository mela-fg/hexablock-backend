import { ConflictError } from '../../application/auth_errors.js';
import type { IUserRepository } from '../../application/ports/i_user_repository.js';
import { User } from '../../domain/user.js';
import { Prisma, type PrismaClient, type User as UserRow } from '../../generated/prisma/client.js';

function toDomain({ id, email, username, passwordHash, createdAt }: UserRow): User {
  return new User(id, email, username, passwordHash, createdAt);
}

export class PostgresUserRepository implements IUserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findByEmail(email: string): Promise<User | null> {
    const record = await this.prisma.user.findUnique({ where: { email } });
    return record && toDomain(record);
  }

  async findByUsername(username: string): Promise<User | null> {
    const record = await this.prisma.user.findUnique({ where: { username } });
    return record && toDomain(record);
  }

  async save(user: User): Promise<User> {
    const { id, email, username, passwordHash, createdAt } = user;
    try {
      const record = await this.prisma.user.create({ data: { id, email, username, passwordHash, createdAt } });
      return toDomain(record);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        // Query the conflicting keys after Prisma rejects the insert. Driver
        // metadata varies, and UUID conflicts must remain internal errors.
        if (await this.findByEmail(email)) {
          throw new ConflictError('Email already registered');
        }
        if (await this.findByUsername(username)) {
          throw new ConflictError('Username already registered');
        }
      }
      throw error;
    }
  }
}
