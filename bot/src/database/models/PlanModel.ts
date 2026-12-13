import mongoose, { Schema } from 'mongoose';
import type { PlanDocument } from '../../types/domain.js';

const PlanSchema = new Schema<PlanDocument>(
  {
    slug: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    priceMonthly: { type: Number, required: true },
    badgeColor: { type: String, required: true },
    limits: { type: Schema.Types.Mixed, required: true },
  },
  { collection: 'plans', timestamps: true }
);

export const PlanModel = mongoose.model<PlanDocument>('Plan', PlanSchema);
