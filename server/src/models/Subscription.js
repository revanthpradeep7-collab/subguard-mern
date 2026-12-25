import mongoose from 'mongoose';
import {
  BILLING_CYCLES,
  SUBSCRIPTION_CATEGORIES,
  SUBSCRIPTION_STATUSES,
  toMonthlyAmount,
} from '../utils/billing.js';

const renewalLogSchema = new mongoose.Schema(
  {
    renewedAt: { type: Date, required: true, default: Date.now },
    amount: { type: Number, required: true, min: 0 },
    billingCycle: { type: String, enum: BILLING_CYCLES, required: true },
    previousRenewalDate: { type: Date, required: true },
    nextRenewalDate: { type: Date, required: true },
  },
  { _id: false }
);

const subscriptionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Subscription name is required'],
      trim: true,
      maxlength: [80, 'Name must be at most 80 characters'],
    },
    provider: {
      type: String,
      trim: true,
      maxlength: [80, 'Provider must be at most 80 characters'],
      default: '',
    },
    category: {
      type: String,
      enum: SUBSCRIPTION_CATEGORIES,
      default: 'Other',
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be greater than 0'],
      max: [1000000, 'Amount must be at most 1,000,000'],
    },
    billingCycle: {
      type: String,
      enum: BILLING_CYCLES,
      default: 'monthly',
    },
    nextRenewalDate: {
      type: Date,
      required: [true, 'Next renewal date is required'],
    },
    status: {
      type: String,
      enum: SUBSCRIPTION_STATUSES,
      default: 'active',
    },
    reminderDays: {
      type: Number,
      min: [0, 'Reminder days cannot be negative'],
      max: [90, 'Reminder days cannot exceed 90'],
      default: 7,
    },
    websiteUrl: {
      type: String,
      trim: true,
      maxlength: [300, 'URL must be at most 300 characters'],
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes must be at most 500 characters'],
      default: '',
    },
    renewalHistory: {
      type: [renewalLogSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(_doc, ret) {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

subscriptionSchema.virtual('monthlyEquivalent').get(function getMonthlyEquivalent() {
  return toMonthlyAmount(this.amount, this.billingCycle);
});

subscriptionSchema.index({ user: 1, status: 1, nextRenewalDate: 1 });
subscriptionSchema.index({ user: 1, category: 1 });

export const Subscription = mongoose.model('Subscription', subscriptionSchema);
