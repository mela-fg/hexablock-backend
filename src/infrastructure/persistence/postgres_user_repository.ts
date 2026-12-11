import { ConflictError } from '../../application/auth_errors.js';
import type { IUserRepository } from '../../application/ports/i_user_repository.js';
import { User } from '../../domain/user.js';
import { Prisma, type PrismaClient } from '../../generated/prisma/client.js';

export class PostgresUserRepository implements IUserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findByEmail(email: string): Promise<User | null> {
    const record = await this.prisma.user.findUnique({ where: { email } });
    return record && new User(record.id, record.email, record.passwordHash, record.createdAt);
  }

  async save(user: User): Promise<User> {
    const { id, email, passwordHash, createdAt } = user;
    try {
      const record = await this.prisma.user.create({ data: { id, email, passwordHash, createdAt } });
      return new User(record.id, record.email, record.passwordHash, record.createdAt);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        // Driver adapter metadata varies by Prisma version. Check the email's
        // presence to distinguish its unique constraint from an ID collision.
        if (await this.findByEmail(email)) {
          throw new ConflictError('Email already registered');
        }
      }
      throw error;
    }
  }
}
