import passport from 'passport';
import { Strategy as JwtStrategy, ExtractJwt, StrategyOptions } from 'passport-jwt';
import db from './database';
import { User, JwtPayload } from '../models/types';

const opts: StrategyOptions = {
  jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
  secretOrKey: process.env.JWT_SECRET || 'fallback-secret',
};

passport.use(
  new JwtStrategy(opts, (payload: JwtPayload, done) => {
    const user = db
      .prepare('SELECT id, name, email, role FROM users WHERE id = ?')
      .get(payload.userId) as Pick<User, 'id' | 'name' | 'email' | 'role'> | undefined;

    if (!user) return done(null, false);
    return done(null, { id: user.id, name: user.name, email: user.email, role: user.role });
  })
);

export default passport;
