import mongoose from 'mongoose';

export const SUBSCRIPTION_CATEGORIES = [
  'OTT',
  'Cloud',
  'Software',
  'Fitness',
  'Utilities',
  'Education',
  'Other',
];

export const BILLING_CYCLES = ['weekly', 'monthly', 'quarterly', 'yearly'];
export const SUBSCRIPTION_STATUSES = ['active', 'paused', 'cancelled'];

const subscriptionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 100,
    },
    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },
    billingCycle: {
      type: String,
      enum: BILLING_CYCLES,
      required: true,
      default: 'monthly',
    },
    category: {
      type: String,
      enum: SUBSCRIPTION_CATEGORIES,
      required: true,
      default: 'Other',
    },
    nextRenewalDate: {
      type: Date,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: SUBSCRIPTION_STATUSES,
      default: 'active',
      index: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 400,
      default: '',
    },
  },
  { timestamps: true }
);

subscriptionSchema.index({ userId: 1, status: 1, nextRenewalDate: 1 });

export const Subscription = mongoose.model('Subscription', subscriptionSchema);
