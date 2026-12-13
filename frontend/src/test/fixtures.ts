import type { AppEvent, User } from '../api/types';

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

export const rockNight: AppEvent = {
  id: 1,
  code: 'ROCK-NIGHT',
  name: 'Rock Night',
  venue: 'Arena Mumbai',
  category: 'concert',
  startsAt: '2030-06-01T14:00:00.000Z',
  price: 1499,
  seatsAvailable: 120,
};

export const soldOutMusical: AppEvent = {
  id: 2,
  code: 'MUSICAL',
  name: 'Broadway Musical',
  venue: 'Royal Opera House',
  category: 'theatre',
  startsAt: '2030-07-15T13:30:00.000Z',
  price: 2500.5,
  seatsAvailable: 0,
};
