import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { RenewalLog } from './models/RenewalLog.js';
import { Subscription } from './models/Subscription.js';
import { User } from './models/User.js';

function daysFromNow(days) {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

const DEMO_EMAIL = 'demo@subwatch.app';
const DEMO_PASSWORD = 'Demo@1234';

async function seed() {
  await connectDB(env.MONGODB_URI);

  let user = await User.findOne({ email: DEMO_EMAIL });
  if (!user) {
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);
    user = await User.create({
      name: 'Demo User',
      email: DEMO_EMAIL,
      passwordHash,
      alertWindowDays: 7,
    });
    console.log(`Created demo user: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
  } else {
    console.log(`Demo user already exists: ${DEMO_EMAIL}`);
  }

  await Subscription.deleteMany({ userId: user._id });
  await RenewalLog.deleteMany({ userId: user._id });

  const sampleSubscriptions = [
    {
      name: 'Netflix Standard',
      amount: 499,
      billingCycle: 'monthly',
      category: 'OTT',
      nextRenewalDate: daysFromNow(3),
      status: 'active',
      notes: 'Shared family plan',
    },
    {
      name: 'Cult.fit Elite',
      amount: 4500,
      billingCycle: 'quarterly',
      category: 'Fitness',
      nextRenewalDate: daysFromNow(14),
      status: 'active',
      notes: 'Gym + group classes',
    },
    {
      name: 'Google One 200GB',
      amount: 210,
      billingCycle: 'monthly',
      category: 'Cloud',
      nextRenewalDate: daysFromNow(5),
      status: 'active',
      notes: 'Photos and Drive backup',
    },
    {
      name: 'Spotify Premium',
      amount: 119,
      billingCycle: 'monthly',
      category: 'OTT',
      nextRenewalDate: daysFromNow(11),
      status: 'active',
      notes: 'Individual plan',
    },
    {
      name: 'GitHub Copilot Pro',
      amount: 850,
      billingCycle: 'monthly',
      category: 'Software',
      nextRenewalDate: daysFromNow(2),
      status: 'active',
      notes: 'Coding assistant in VS Code',
    },
    {
      name: 'Coursera Plus',
      amount: 7999,
      billingCycle: 'yearly',
      category: 'Education',
      nextRenewalDate: daysFromNow(45),
      status: 'active',
      notes: 'ML and cloud certifications',
    },
    {
      name: 'Fiber Broadband 100Mbps',
      amount: 899,
      billingCycle: 'monthly',
      category: 'Utilities',
      nextRenewalDate: daysFromNow(20),
      status: 'active',
      notes: 'Home internet connection',
    },
    {
      name: 'Amazon Prime Video',
      amount: 1499,
      billingCycle: 'yearly',
      category: 'OTT',
      nextRenewalDate: daysFromNow(60),
      status: 'paused',
      notes: 'Paused until next season',
    },
  ].map((sub) => ({ ...sub, userId: user._id }));

  const inserted = await Subscription.insertMany(sampleSubscriptions);
  console.log(`Seeded ${inserted.length} subscriptions for ${DEMO_EMAIL}`);

  // Add one sample renewal history entry
  const netflix = inserted.find((s) => s.name === 'Netflix Standard');
  if (netflix) {
    const prev = new Date(netflix.nextRenewalDate);
    prev.setUTCMonth(prev.getUTCMonth() - 1);
    await RenewalLog.create({
      userId: user._id,
      subscriptionId: netflix._id,
      paidAmount: netflix.amount,
      paidAt: prev,
      previousRenewalDate: prev,
      newRenewalDate: netflix.nextRenewalDate,
    });
  }

  await disconnectDB();
  console.log('Seed complete.');
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
