import { Router } from 'express';
import { z } from 'zod';
import { signToken, store, verifyPassword, verifyToken } from '../services/store.js';

export const authRoutes = Router();

const sanitizeUser = (u: ReturnType<typeof store.getUsers>[number]) => ({
  id: u.id,
  email: u.email,
  fullName: u.fullName,
  preferredMode: u.preferredMode,
  alertsEnabled: u.alertsEnabled,
  createdAt: u.createdAt,
});

authRoutes.get('/me', (req, res) => {
  const header = req.headers.authorization;
  const uid = header?.startsWith('Bearer ') ? verifyToken(header.slice(7)) : 'demo-user-01';
  const user = store.getUsers().find((u) => u.id === (uid || 'demo-user-01'));
  if (!user) {
    res.status(401).json({ error: 'Not authenticated' });
    return;
  }
  res.json({ user: sanitizeUser(user), isDemoAccount: user.id === 'demo-user-01' });
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(4),
});

authRoutes.post('/login', (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide a valid email and password.' });
    return;
  }
  const user = store.getUsers().find((u) => u.email === parsed.data.email.toLowerCase().trim());
  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  res.json({ token: signToken(user.id), user: sanitizeUser(user) });
});

const signupSchema = z.object({
  email: z.string().email(),
  fullName: z.string().min(2).max(80),
  password: z.string().min(6).max(120),
});

authRoutes.post('/signup', (req, res) => {
  const parsed = signupSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Name, valid email, and password (min 6 chars) are required.' });
    return;
  }
  if (store.getUsers().some((u) => u.email === parsed.data.email.toLowerCase().trim())) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }
  const user = store.createUser(parsed.data.email, parsed.data.fullName, parsed.data.password);
  res.status(201).json({ token: signToken(user.id), user: sanitizeUser(user) });
});

const profilePatchSchema = z.object({
  fullName: z.string().min(2).max(80).optional(),
  preferredMode: z.enum(['road', 'train', 'both']).optional(),
  alertsEnabled: z.boolean().optional(),
});

authRoutes.patch('/profile', (req, res) => {
  const header = req.headers.authorization;
  const uid = header?.startsWith('Bearer ') ? verifyToken(header.slice(7)) : 'demo-user-01';
  const parsed = profilePatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid profile update.' });
    return;
  }
  const updated = store.updateUser(uid || 'demo-user-01', parsed.data);
  if (!updated) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  res.json({ user: sanitizeUser(updated) });
});
