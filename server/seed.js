import bcrypt from 'bcryptjs';
import User from './models/User.js';
import Expense from './models/Expense.js';
import Item from './models/Item.js';
import CalendarEntry from './models/CalendarEntry.js';
import { createSeedData } from '../src/data/diaryData.js';

export const DEMO_PASSWORD = 'Diary@2026';

export async function seedDiaryForUser(userId) {
  const seed = createSeedData();
  await Expense.insertMany(seed.expenses.map(({ id, ...rest }) => ({ ...rest, userId })));
  await Item.insertMany(seed.items.map(({ id, ...rest }) => ({ ...rest, userId })));
  await CalendarEntry.insertMany(seed.entries.map(({ id, ...rest }) => ({ ...rest, userId })));
}

export async function ensureDemoUsers() {
  const demos = [
    {
      name: 'Aarav Sharma',
      email: 'aarav.sharma@dainikdiary.in',
      city: 'Mumbai',
      phone: '9820144510',
      av: 'av-purple',
    },
    {
      name: 'Priya Nair',
      email: 'priya.nair@dainikdiary.in',
      city: 'Bengaluru',
      phone: '9845088211',
      av: 'av-cyan',
    },
  ];

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  for (const demo of demos) {
    let user = await User.findOne({ email: demo.email });
    if (!user) {
      user = await User.create({ ...demo, passwordHash, role: 'Personal Diary' });
      await seedDiaryForUser(user._id);
      console.log(`Seeded demo user + diary data for ${demo.email}`);
    }
  }
}
