import mongoose from "mongoose";

export interface FeatureFlag extends mongoose.Document{
  key: string;
  enabled: boolean;
  endsAt: Date | null;
  updatedBy: string;
  createdAt: Date;
  updatedAt: Date;
}

const FeatureFlagSchema = new mongoose.Schema<FeatureFlag>(
    {
        key: { type: String, required: true, unique: true },
        enabled: { type: Boolean, default: false },
        endsAt: { type: Date, default: null },
        updatedBy: { type: String, default: "" },
    },
    { timestamps: true },
);

const FeatureFlagModel = mongoose.models.FeatureFlag || mongoose.model<FeatureFlag>("FeatureFlag", FeatureFlagSchema);

export default FeatureFlagModel;

