import type { User } from '../api/types';

export const regularUser: User = {
  id: 2,
  name: 'Test User',
  email: 'test.user@example.com',
  role: 'user',
};

export const adminUser: User = {
  id: 1,
  name: 'Site Admin',
  email: 'admin@example.com',
  role: 'admin',
};
