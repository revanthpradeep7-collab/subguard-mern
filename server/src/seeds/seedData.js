import { User } from '../models/User.js';
import { Subscription } from '../models/Subscription.js';

function daysFromNow(offsetDays) {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + offsetDays));
}

export const DEMO_USER = {
  name: 'Alex Morgan',
  email: 'demo@subguard.app',
  password: 'Password123!',
  monthlyBudget: 160,
  currency: 'USD',
};

export function buildSampleSubscriptions(userId) {
  return [
    {
      user: userId,
      name: 'GitHub Pro',
      provider: 'GitHub',
      category: 'Cloud & Dev',
      amount: 4,
      billingCycle: 'monthly',
      nextRenewalDate: daysFromNow(4),
      status: 'active',
      reminderDays: 5,
      websiteUrl: 'https://github.com/settings/billing',
      notes: 'Personal developer repositories and Codespaces hours.',
    },
    {
      user: userId,
      name: 'Spotify Duo',
      provider: 'Spotify',
      category: 'Entertainment',
      amount: 16.99,
      billingCycle: 'monthly',
      nextRenewalDate: daysFromNow(9),
      status: 'active',
      reminderDays: 3,
      websiteUrl: 'https://www.spotify.com/account',
      notes: 'Shared music plan.',
    },
    {
      user: userId,
      name: 'Notion Plus',
      provider: 'Notion Labs',
      category: 'Productivity',
      amount: 120,
      billingCycle: 'yearly',
      nextRenewalDate: daysFromNow(22),
      status: 'active',
      reminderDays: 14,
      websiteUrl: 'https://www.notion.so',
      notes: 'Annual billing saves 20% vs monthly.',
    },
    {
      user: userId,
      name: 'Figma Professional',
      provider: 'Figma',
      category: 'Productivity',
      amount: 15,
      billingCycle: 'monthly',
      nextRenewalDate: daysFromNow(2),
      status: 'trial',
      reminderDays: 2,
      websiteUrl: 'https://www.figma.com',
      notes: 'Decide before trial converts to paid seat.',
    },
    {
      user: userId,
      name: 'DigitalOcean Droplet',
      provider: 'DigitalOcean',
      category: 'Cloud & Dev',
      amount: 18,
      billingCycle: 'monthly',
      nextRenewalDate: daysFromNow(15),
      status: 'active',
      reminderDays: 7,
      websiteUrl: 'https://cloud.digitalocean.com',
      notes: 'Staging VPS for side projects.',
    },
    {
      user: userId,
      name: 'City Fitness Club',
      provider: 'City Fitness',
      category: 'Fitness & Health',
      amount: 39,
      billingCycle: 'monthly',
      nextRenewalDate: daysFromNow(11),
      status: 'active',
      reminderDays: 5,
      notes: 'Month-to-month gym membership.',
    },
    {
      user: userId,
      name: 'iCloud+ 200GB',
      provider: 'Apple',
      category: 'Utilities',
      amount: 2.99,
      billingCycle: 'monthly',
      nextRenewalDate: daysFromNow(19),
      status: 'active',
      reminderDays: 3,
      notes: 'Phone backup and photo library.',
    },
    {
      user: userId,
      name: 'Coursera Plus',
      provider: 'Coursera',
      category: 'Education',
      amount: 177,
      billingCycle: 'quarterly',
      nextRenewalDate: daysFromNow(48),
      status: 'paused',
      reminderDays: 10,
      websiteUrl: 'https://www.coursera.org',
      notes: 'Paused until next learning sprint.',
    },
    {
      user: userId,
      name: 'Domain Renewal (dev)',
      provider: 'Cloudflare',
      category: 'Cloud & Dev',
      amount: 14,
      billingCycle: 'yearly',
      nextRenewalDate: daysFromNow(27),
      status: 'active',
      reminderDays: 14,
      websiteUrl: 'https://dash.cloudflare.com',
      notes: 'Portfolio custom domain.',
    },
    {
      user: userId,
      name: 'StreamMax 4K',
      provider: 'StreamMax',
      category: 'Entertainment',
      amount: 19.99,
      billingCycle: 'monthly',
      nextRenewalDate: daysFromNow(-12),
      status: 'cancelled',
      reminderDays: 7,
      notes: 'Cancelled after finishing the season.',
    },
  ];
}

export async function ensureDemoData() {
  let user = await User.findOne({ email: DEMO_USER.email });
  if (!user) {
    user = await User.create(DEMO_USER);
    const items = buildSampleSubscriptions(user._id);
    await Subscription.insertMany(items);
    console.log(`[seed] Created demo user (${DEMO_USER.email}) with ${items.length} subscriptions.`);
    return { created: true, count: items.length };
  }

  const existingCount = await Subscription.countDocuments({ user: user._id });
  if (existingCount === 0) {
    const items = buildSampleSubscriptions(user._id);
    await Subscription.insertMany(items);
    console.log(`[seed] Added ${items.length} sample subscriptions for ${DEMO_USER.email}.`);
    return { created: false, count: items.length };
  }

  console.log(`[seed] Demo user already exists with ${existingCount} subscriptions.`);
  return { created: false, count: existingCount };
}
