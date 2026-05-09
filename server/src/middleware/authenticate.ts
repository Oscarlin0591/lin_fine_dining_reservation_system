import { Request, Response, NextFunction } from 'express';
import passport from '../config/passport';

export const requireAuth = (req: Request, res: Response, next: NextFunction) => {
  passport.authenticate('jwt', { session: false }, (err: unknown, user: Express.User | false) => {
    if (err || !user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    req.user = user;
    next();
  })(req, res, next);
};

export const requireHost = (req: Request, res: Response, next: NextFunction) => {
  requireAuth(req, res, () => {
    if (req.user?.role !== 'host') {
      return res.status(403).json({ error: 'Host access required' });
    }
    next();
  });
};

export const requireGuest = (req: Request, res: Response, next: NextFunction) => {
  requireAuth(req, res, () => {
    if (req.user?.role !== 'guest') {
      return res.status(403).json({ error: 'Guest access required' });
    }
    next();
  });
};
