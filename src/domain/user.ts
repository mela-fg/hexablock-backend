
/**
 * Domain model representing a registered user.
 *
 * This class does not depend on Express,
 * databases, JWT or external frameworks.
 */
export class User {
  constructor(
    public readonly id: string,
    public readonly email: string,
    public readonly passwordHash: string,
    public readonly createdAt: Date,
  ) {
    if (!id.trim()) {
      throw new Error("User ID is required");
    }

    if (!email.trim()) {
      throw new Error("User email is required");
    }

    if (!passwordHash.trim()) {
      throw new Error("Password hash is required");
    }

    if (Number.isNaN(createdAt.getTime())) {
      throw new Error("Invalid creation date");
    }
  }
}
