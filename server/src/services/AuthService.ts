import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import db from '../config/database';
import { User, JwtPayload, MAX_FAILED_LOGINS, LOCKOUT_MINUTES } from '../models/types';
import { RegisterInput, LoginInput, UpdateProfileInput } from '../schemas/authSchemas';

export class AuthService {
  register(input: RegisterInput): { token: string; user: Omit<User, 'password_hash'> } {
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(input.email);
    if (existing) throw new Error('EMAIL_EXISTS');

    const id = uuidv4();
    const password_hash = bcrypt.hashSync(input.password, 10);

    db.prepare(
      'INSERT INTO users (id, name, email, password_hash, role, phone, dietary_preferences) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(id, input.name, input.email, password_hash, 'guest', input.phone ?? null, input.dietary_preferences ?? null);

    const user = db
      .prepare('SELECT id, name, email, role, phone, dietary_preferences, created_at FROM users WHERE id = ?')
      .get(id) as Omit<User, 'password_hash' | 'failed_login_attempts' | 'locked_until'>;

    const token = this.signToken({ userId: id, role: 'guest' });
    return { token, user: user as Omit<User, 'password_hash'> };
  }

  login(input: LoginInput): { token: string; user: Omit<User, 'password_hash'> } {
    const user = db
      .prepare('SELECT * FROM users WHERE email = ?')
      .get(input.email) as User | undefined;

    if (!user) throw new Error('INVALID_CREDENTIALS');

    if (user.locked_until && Date.now() < user.locked_until * 1000) {
      const remainingMinutes = Math.ceil((user.locked_until * 1000 - Date.now()) / 60000);
      throw new Error(`ACCOUNT_LOCKED:${remainingMinutes}`);
    }

    const valid = bcrypt.compareSync(input.password, user.password_hash);

    if (!valid) {
      const attempts = user.failed_login_attempts + 1;
      if (attempts >= MAX_FAILED_LOGINS) {
        const lockedUntil = Math.floor(Date.now() / 1000) + LOCKOUT_MINUTES * 60;
        db.prepare('UPDATE users SET failed_login_attempts = ?, locked_until = ? WHERE id = ?').run(
          attempts,
          lockedUntil,
          user.id
        );
        throw new Error(`ACCOUNT_LOCKED:${LOCKOUT_MINUTES}`);
      }
      db.prepare('UPDATE users SET failed_login_attempts = ? WHERE id = ?').run(attempts, user.id);
      throw new Error('INVALID_CREDENTIALS');
    }

    db.prepare('UPDATE users SET failed_login_attempts = 0, locked_until = NULL WHERE id = ?').run(user.id);

    const token = this.signToken({ userId: user.id, role: user.role });
    const { password_hash: _, failed_login_attempts: __, locked_until: ___, ...safeUser } = user;
    return { token, user: safeUser as Omit<User, 'password_hash'> };
  }

  getProfile(userId: string): Omit<User, 'password_hash'> {
    const user = db
      .prepare(
        'SELECT id, name, email, role, phone, dietary_preferences, failed_login_attempts, locked_until, created_at FROM users WHERE id = ?'
      )
      .get(userId) as Omit<User, 'password_hash'> | undefined;
    if (!user) throw new Error('USER_NOT_FOUND');
    return user;
  }

  updateProfile(userId: string, input: UpdateProfileInput): Omit<User, 'password_hash'> {
    const fields: string[] = [];
    const values: unknown[] = [];

    if (input.name !== undefined) { fields.push('name = ?'); values.push(input.name); }
    if (input.phone !== undefined) { fields.push('phone = ?'); values.push(input.phone); }
    if (input.dietary_preferences !== undefined) { fields.push('dietary_preferences = ?'); values.push(input.dietary_preferences); }

    if (fields.length === 0) throw new Error('NO_CHANGES');

    values.push(userId);
    db.prepare(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`).run(...values);

    return this.getProfile(userId);
  }

  private signToken(payload: JwtPayload): string {
    return jwt.sign(payload, process.env.JWT_SECRET || 'fallback-secret', { expiresIn: '7d' });
  }
}
