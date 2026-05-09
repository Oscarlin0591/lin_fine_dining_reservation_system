import { Router, Request, Response } from 'express';
import { AuthService } from '../services/AuthService';
import { validate } from '../middleware/validate';
import { requireAuth } from '../middleware/authenticate';
import { registerSchema, loginSchema, updateProfileSchema } from '../schemas/authSchemas';

const router = Router();
const authService = new AuthService();

router.post('/register', validate(registerSchema), (req: Request, res: Response) => {
  try {
    const result = authService.register(req.body);
    res.status(201).json(result);
  } catch (err) {
    const msg = (err as Error).message;
    if (msg === 'EMAIL_EXISTS') return res.status(409).json({ error: 'An account with this email already exists' });
    res.status(500).json({ error: 'Registration failed' });
  }
});

router.post('/login', validate(loginSchema), (req: Request, res: Response) => {
  try {
    const result = authService.login(req.body);
    res.json(result);
  } catch (err) {
    const msg = (err as Error).message;
    if (msg === 'INVALID_CREDENTIALS') {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    if (msg.startsWith('ACCOUNT_LOCKED:')) {
      const minutes = msg.split(':')[1];
      return res.status(423).json({
        error: `Account locked. Try again in ${minutes} minutes or reset your password.`,
      });
    }
    res.status(500).json({ error: 'Login failed' });
  }
});

router.get('/me', requireAuth, (req: Request, res: Response) => {
  try {
    const user = authService.getProfile(req.user!.id);
    res.json(user);
  } catch {
    res.status(404).json({ error: 'User not found' });
  }
});

router.put('/me', requireAuth, validate(updateProfileSchema), (req: Request, res: Response) => {
  try {
    const user = authService.updateProfile(req.user!.id, req.body);
    res.json(user);
  } catch (err) {
    const msg = (err as Error).message;
    if (msg === 'NO_CHANGES') return res.status(400).json({ error: 'No changes provided' });
    res.status(500).json({ error: 'Profile update failed' });
  }
});

export default router;
