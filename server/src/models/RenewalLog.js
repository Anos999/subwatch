import mongoose from 'mongoose';

const renewalLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    subscriptionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subscription',
      required: true,
      index: true,
    },
    paidAmount: {
      type: Number,
      required: true,
      min: 0.01,
    },
    paidAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    previousRenewalDate: {
      type: Date,
      required: true,
    },
    newRenewalDate: {
      type: Date,
      required: true,
    },
  },
  { timestamps: true }
);

renewalLogSchema.index({ userId: 1, subscriptionId: 1, paidAt: -1 });

export const RenewalLog = mongoose.model('RenewalLog', renewalLogSchema);
