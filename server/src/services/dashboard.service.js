import mongoose from 'mongoose';
import { Subscription } from '../models/Subscription.js';
import { User } from '../models/User.js';
import { daysUntil, normalizeToMonthly } from '../utils/billing.js';

export async function getDashboardSummary(userId) {
  const user = await User.findById(userId).select('alertWindowDays').lean();
  const alertWindowDays = user?.alertWindowDays ?? 7;

  const objectUserId = new mongoose.Types.ObjectId(userId);

  const [statusCounts, activeSubs] = await Promise.all([
    Subscription.aggregate([
      { $match: { userId: objectUserId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Subscription.find({ userId: objectUserId, status: 'active' })
      .sort({ nextRenewalDate: 1 })
      .lean(),
  ]);

  const counts = { active: 0, paused: 0, cancelled: 0 };
  for (const row of statusCounts) {
    if (row._id in counts) counts[row._id] = row.count;
  }

  let monthlyBurn = 0;
  const categoryTotals = new Map();
  const timeline = [];
  const upcomingRenewals = [];

  for (const sub of activeSubs) {
    const monthly = normalizeToMonthly(sub.amount, sub.billingCycle);
    monthlyBurn += monthly;

    const prevCat = categoryTotals.get(sub.category) || {
      category: sub.category,
      monthlyAmount: 0,
      count: 0,
    };
    prevCat.monthlyAmount = Number((prevCat.monthlyAmount + monthly).toFixed(2));
    prevCat.count += 1;
    categoryTotals.set(sub.category, prevCat);

    const remainingDays = daysUntil(sub.nextRenewalDate);
    const entry = {
      id: sub._id.toString(),
      name: sub.name,
      category: sub.category,
      amount: sub.amount,
      billingCycle: sub.billingCycle,
      monthlyEquivalent: monthly,
      nextRenewalDate: sub.nextRenewalDate,
      daysUntilRenewal: remainingDays,
      isDueSoon: remainingDays >= 0 && remainingDays <= alertWindowDays,
      isOverdue: remainingDays < 0,
    };

    timeline.push(entry);
    if (remainingDays <= alertWindowDays) {
      upcomingRenewals.push(entry);
    }
  }

  monthlyBurn = Number(monthlyBurn.toFixed(2));
  const yearlyProjection = Number((monthlyBurn * 12).toFixed(2));

  const categoryBreakdown = Array.from(categoryTotals.values())
    .map((item) => ({
      ...item,
      percentage:
        monthlyBurn > 0 ? Number(((item.monthlyAmount / monthlyBurn) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.monthlyAmount - a.monthlyAmount);

  return {
    currency: 'INR',
    alertWindowDays,
    kpis: {
      monthlyBurn,
      yearlyProjection,
      activeCount: counts.active,
      pausedCount: counts.paused,
      cancelledCount: counts.cancelled,
      upcomingCount: upcomingRenewals.length,
    },
    categoryBreakdown,
    upcomingRenewals,
    timeline,
  };
}
