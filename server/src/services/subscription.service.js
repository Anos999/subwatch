import { Subscription } from '../models/Subscription.js';
import { RenewalLog } from '../models/RenewalLog.js';
import { AppError } from '../utils/AppError.js';
import {
  advanceRenewalDate,
  daysUntil,
  escapeCsvCell,
  normalizeToMonthly,
} from '../utils/billing.js';

function formatSubscription(doc) {
  const obj = doc.toObject ? doc.toObject() : doc;
  return {
    id: obj._id.toString(),
    name: obj.name,
    amount: obj.amount,
    billingCycle: obj.billingCycle,
    monthlyEquivalent: normalizeToMonthly(obj.amount, obj.billingCycle),
    category: obj.category,
    nextRenewalDate: obj.nextRenewalDate,
    daysUntilRenewal: daysUntil(obj.nextRenewalDate),
    status: obj.status,
    notes: obj.notes || '',
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
}

export async function listSubscriptions(userId, query) {
  const { status, category, search, sort = 'nextRenewalDate', page = 1, limit = 50 } = query;
  const filter = { userId };

  if (status && status !== 'all') filter.status = status;
  if (category && category !== 'all') filter.category = category;
  if (search) {
    filter.name = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    Subscription.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    Subscription.countDocuments(filter),
  ]);

  return {
    data: items.map(formatSubscription),
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function createSubscription(userId, payload) {
  const subscription = await Subscription.create({
    ...payload,
    nextRenewalDate: new Date(payload.nextRenewalDate),
    userId,
  });
  return formatSubscription(subscription);
}

export async function getSubscriptionById(userId, id) {
  const subscription = await Subscription.findOne({ _id: id, userId });
  if (!subscription) {
    throw new AppError('Subscription not found', 404, 'SUBSCRIPTION_NOT_FOUND');
  }
  return formatSubscription(subscription);
}

export async function updateSubscription(userId, id, payload) {
  const updateData = { ...payload };
  if (updateData.nextRenewalDate) {
    updateData.nextRenewalDate = new Date(updateData.nextRenewalDate);
  }

  const subscription = await Subscription.findOneAndUpdate(
    { _id: id, userId },
    { $set: updateData },
    { new: true, runValidators: true }
  );

  if (!subscription) {
    throw new AppError('Subscription not found', 404, 'SUBSCRIPTION_NOT_FOUND');
  }
  return formatSubscription(subscription);
}

export async function deleteSubscription(userId, id) {
  const subscription = await Subscription.findOneAndDelete({ _id: id, userId });
  if (!subscription) {
    throw new AppError('Subscription not found', 404, 'SUBSCRIPTION_NOT_FOUND');
  }
  await RenewalLog.deleteMany({ userId, subscriptionId: id });
}

export async function markSubscriptionRenewed(userId, id) {
  const subscription = await Subscription.findOne({ _id: id, userId });
  if (!subscription) {
    throw new AppError('Subscription not found', 404, 'SUBSCRIPTION_NOT_FOUND');
  }
  if (subscription.status === 'cancelled') {
    throw new AppError(
      'Cannot renew a cancelled subscription. Reactivate it first.',
      400,
      'SUBSCRIPTION_CANCELLED'
    );
  }

  const previousRenewalDate = new Date(subscription.nextRenewalDate);
  const newRenewalDate = advanceRenewalDate(previousRenewalDate, subscription.billingCycle);

  subscription.nextRenewalDate = newRenewalDate;
  subscription.status = 'active';
  await subscription.save();

  const log = await RenewalLog.create({
    userId,
    subscriptionId: subscription._id,
    paidAmount: subscription.amount,
    paidAt: new Date(),
    previousRenewalDate,
    newRenewalDate,
  });

  return {
    subscription: formatSubscription(subscription),
    renewalLog: {
      id: log._id.toString(),
      paidAmount: log.paidAmount,
      paidAt: log.paidAt,
      previousRenewalDate: log.previousRenewalDate,
      newRenewalDate: log.newRenewalDate,
    },
  };
}

export async function getSubscriptionHistory(userId, id) {
  const exists = await Subscription.exists({ _id: id, userId });
  if (!exists) {
    throw new AppError('Subscription not found', 404, 'SUBSCRIPTION_NOT_FOUND');
  }

  const logs = await RenewalLog.find({ userId, subscriptionId: id })
    .sort({ paidAt: -1 })
    .limit(50)
    .lean();

  return logs.map((log) => ({
    id: log._id.toString(),
    paidAmount: log.paidAmount,
    paidAt: log.paidAt,
    previousRenewalDate: log.previousRenewalDate,
    newRenewalDate: log.newRenewalDate,
  }));
}

export async function exportActiveSubscriptionsCsv(userId) {
  const items = await Subscription.find({ userId, status: 'active' })
    .sort({ nextRenewalDate: 1 })
    .lean();

  const headers = [
    'Name',
    'Category',
    'Amount (INR)',
    'Billing Cycle',
    'Monthly Equivalent (INR)',
    'Next Renewal Date',
    'Status',
    'Notes',
  ];

  const rows = items.map((item) => [
    item.name,
    item.category,
    item.amount.toFixed(2),
    item.billingCycle,
    normalizeToMonthly(item.amount, item.billingCycle).toFixed(2),
    new Date(item.nextRenewalDate).toISOString().slice(0, 10),
    item.status,
    item.notes || '',
  ]);

  return [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\n');
}
