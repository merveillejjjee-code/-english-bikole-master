import bcrypt from 'bcryptjs';
import { getServerSession } from 'next-auth/next';
import prisma from '../../lib/prisma';
import { authOptions } from '../../lib/auth';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Méthode non autorisée' });
  }

  const userCount = await prisma.user.count();
  if (userCount > 0) {
    const session = await getServerSession(req, res, authOptions);
    if (session?.user?.role !== 'ADMIN') {
      return res.status(403).json({ error: "Seul l'administrateur peut créer un compte." });
    }
  }

  const { email, password, name } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
    return res.status(400).json({ error: 'Email et mot de passe requis.' });
  }
  const cleanEmail = email.toLowerCase().trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({ error: 'Adresse email invalide.' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 8 caractères.' });
  }
  if (await prisma.user.findUnique({ where: { email: cleanEmail } })) {
    return res.status(409).json({ error: 'Un compte existe déjà avec cet email.' });
  }

  await prisma.user.create({
    data: {
      email: cleanEmail,
      passwordHash: await bcrypt.hash(password, 10),
      name: (name || '').trim() || null,
      role: userCount === 0 ? 'ADMIN' : 'USER',
      progress: {},
    },
  });

  return res.status(201).json({ ok: true, byAdmin: userCount > 0 });
}
