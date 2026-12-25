import mongoose from 'mongoose';
import { Subscription } from '../models/Subscription.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  advanceRenewalDate,
  daysUntil,
  escapeCsvCell,
  roundCurrency,
  toMonthlyAmount,
} from '../utils/billing.js';

const SORT_MAP = {
  renewal_asc: { nextRenewalDate: 1, name: 1 },
  renewal_desc: { nextRenewalDate: -1, name: 1 },
  amount_desc: { amount: -1, name: 1 },
  amount_asc: { amount: 1, name: 1 },
  name_asc: { name: 1 },
  created_desc: { createdAt: -1 },
};

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export const listSubscriptions = asyncHandler(async (req, res) => {
  const { search, status, category, billingCycle, sort = 'renewal_asc', page = 1, limit = 50 } =
    req.query;

  const filter = { user: req.user._id };

  if (status && status !== 'all') {
    filter.status = status;
  }
  if (category && category !== 'all') {
    filter.category = category;
  }
  if (billingCycle && billingCycle !== 'all') {
    filter.billingCycle = billingCycle;
  }
  if (search) {
    const safePattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: safePattern }, { provider: safePattern }, { notes: safePattern }];
  }

  const skip = (page - 1) * limit;
  const sortOrder = SORT_MAP[sort] || SORT_MAP.renewal_asc;

  const [items, total] = await Promise.all([
    Subscription.find(filter).sort(sortOrder).skip(skip).limit(limit),
    Subscription.countDocuments(filter),
  ]);

  const enriched = items.map((doc) => ({
    ...doc.toJSON(),
    daysUntilRenewal: daysUntil(doc.nextRenewalDate),
  }));

  res.json({
    success: true,
    data: enriched,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

export const getSummary = asyncHandler(async (req, res) => {
  const userId = new mongoose.Types.ObjectId(req.user._id);

  // Use MongoDB aggregation pipelines to compute normalized monthly costs and status counts.
  const [statusBuckets, activeCategoryBuckets, upcomingDocs] = await Promise.all([
    Subscription.aggregate([
      { $match: { user: userId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Subscription.aggregate([
      { $match: { user: userId, status: 'active' } },
      {
        $addFields: {
          normalizedMonthly: {
            $switch: {
              branches: [
                { case: { $eq: ['$billingCycle', 'weekly'] }, then: { $multiply: ['$amount', 52 / 12] } },
                { case: { $eq: ['$billingCycle', 'quarterly'] }, then: { $divide: ['$amount', 3] } },
                { case: { $eq: ['$billingCycle', 'yearly'] }, then: { $divide: ['$amount', 12] } },
              ],
              default: '$amount',
            },
          },
        },
      },
      {
        $group: {
          _id: '$category',
          monthlyAmount: { $sum: '$normalizedMonthly' },
          count: { $sum: 1 },
        },
      },
      { $sort: { monthlyAmount: -1 } },
    ]),
    Subscription.find({
      user: userId,
      status: { $in: ['active', 'trial'] },
    }).sort({ nextRenewalDate: 1 }),
  ]);

  const counts = { total: 0, active: 0, trial: 0, paused: 0, cancelled: 0 };
  for (const bucket of statusBuckets) {
    if (bucket._id in counts) {
      counts[bucket._id] = bucket.count;
      counts.total += bucket.count;
    }
  }

  const monthlySpend = roundCurrency(
    activeCategoryBuckets.reduce((acc, item) => acc + item.monthlyAmount, 0)
  );
  const yearlyProjectedSpend = roundCurrency(monthlySpend * 12);

  const byCategory = activeCategoryBuckets.map((item) => {
    const monthlyAmount = roundCurrency(item.monthlyAmount);
    return {
      category: item._id,
      monthlyAmount,
      count: item.count,
      percentage: monthlySpend > 0 ? roundCurrency((monthlyAmount / monthlySpend) * 100) : 0,
    };
  });

  const now = new Date();
  const upcomingRenewals = [];
  const trialsEndingSoon = [];
  let dueIn30DaysTotal = 0;

  for (const sub of upcomingDocs) {
    const remainingDays = daysUntil(sub.nextRenewalDate, now);
    const entry = {
      id: sub.id,
      name: sub.name,
      provider: sub.provider,
      category: sub.category,
      amount: sub.amount,
      billingCycle: sub.billingCycle,
      nextRenewalDate: sub.nextRenewalDate,
      status: sub.status,
      reminderDays: sub.reminderDays,
      daysUntilRenewal: remainingDays,
    };

    if (remainingDays <= 30) {
      upcomingRenewals.push(entry);
      if (sub.status === 'active') {
        dueIn30DaysTotal += sub.amount;
      }
    }

    if (sub.status === 'trial' && remainingDays <= 14) {
      trialsEndingSoon.push(entry);
    }
  }

  const monthlyBudget = req.user.monthlyBudget;
  const budgetUsedPercent =
    monthlyBudget > 0 ? roundCurrency((monthlySpend / monthlyBudget) * 100) : 0;

  res.json({
    success: true,
    data: {
      currency: req.user.currency,
      monthlySpend,
      yearlyProjectedSpend,
      dueIn30DaysTotal: roundCurrency(dueIn30DaysTotal),
      monthlyBudget,
      budgetUsedPercent,
      isOverBudget: monthlySpend > monthlyBudget,
      counts,
      byCategory,
      upcomingRenewalsCount: upcomingRenewals.length,
      upcomingRenewals: upcomingRenewals.slice(0, 8),
      trialsEndingSoon,
    },
  });
});

export const getSubscription = asyncHandler(async (req, res) => {
  const subscription = await Subscription.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!subscription) {
    throw new AppError('Subscription not found.', 404);
  }

  res.json({
    success: true,
    data: {
      ...subscription.toJSON(),
      daysUntilRenewal: daysUntil(subscription.nextRenewalDate),
    },
  });
});

export const createSubscription = asyncHandler(async (req, res) => {
  const subscription = await Subscription.create({
    ...req.body,
    user: req.user._id,
  });

  res.status(201).json({
    success: true,
    data: {
      ...subscription.toJSON(),
      daysUntilRenewal: daysUntil(subscription.nextRenewalDate),
    },
  });
});

export const updateSubscription = asyncHandler(async (req, res) => {
  const subscription = await Subscription.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { $set: req.body },
    { new: true, runValidators: true }
  );

  if (!subscription) {
    throw new AppError('Subscription not found.', 404);
  }

  res.json({
    success: true,
    data: {
      ...subscription.toJSON(),
      daysUntilRenewal: daysUntil(subscription.nextRenewalDate),
    },
  });
});

export const renewSubscription = asyncHandler(async (req, res) => {
  const subscription = await Subscription.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!subscription) {
    throw new AppError('Subscription not found.', 404);
  }

  if (subscription.status === 'cancelled') {
    throw new AppError('Reactivate this subscription before marking it renewed.', 400);
  }

  const previousRenewalDate = new Date(subscription.nextRenewalDate);
  const nextRenewalDate = advanceRenewalDate(previousRenewalDate, subscription.billingCycle);

  subscription.nextRenewalDate = nextRenewalDate;
  if (subscription.status === 'trial') {
    subscription.status = 'active';
  }
  subscription.renewalHistory.unshift({
    renewedAt: new Date(),
    amount: subscription.amount,
    billingCycle: subscription.billingCycle,
    previousRenewalDate,
    nextRenewalDate,
  });

  if (subscription.renewalHistory.length > 25) {
    subscription.renewalHistory = subscription.renewalHistory.slice(0, 25);
  }

  await subscription.save();

  res.json({
    success: true,
    message: `Renewed ${subscription.name}. Next billing date updated.`,
    data: {
      ...subscription.toJSON(),
      daysUntilRenewal: daysUntil(subscription.nextRenewalDate),
    },
  });
});

export const deleteSubscription = asyncHandler(async (req, res) => {
  const deleted = await Subscription.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!deleted) {
    throw new AppError('Subscription not found.', 404);
  }

  res.json({
    success: true,
    message: `Deleted ${deleted.name}.`,
  });
});

export const exportSubscriptionsCsv = asyncHandler(async (req, res) => {
  const subscriptions = await Subscription.find({ user: req.user._id }).sort({
    nextRenewalDate: 1,
  });

  const headers = [
    'Name',
    'Provider',
    'Category',
    'Status',
    'Amount',
    'Currency',
    'Billing Cycle',
    'Monthly Equivalent',
    'Next Renewal Date',
    'Reminder Days',
    'Website URL',
    'Notes',
  ];

  const rows = subscriptions.map((sub) => [
    sub.name,
    sub.provider,
    sub.category,
    sub.status,
    sub.amount.toFixed(2),
    req.user.currency,
    sub.billingCycle,
    toMonthlyAmount(sub.amount, sub.billingCycle).toFixed(2),
    sub.nextRenewalDate.toISOString().slice(0, 10),
    sub.reminderDays,
    sub.websiteUrl,
    sub.notes,
  ]);

  const csvLines = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(','));
  const csvContent = csvLines.join('\r\n');

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="subguard-subscriptions.csv"');
  res.send(csvContent);
});
