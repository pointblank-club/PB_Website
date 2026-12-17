import "server-only";

import type { Document, Model } from "mongoose";
import mongoose, { Schema } from "mongoose";

export interface IUser extends Document {
  name: string;
  githubUsername?: string;
  gitlabUsername?: string;
  gitlabId?: number;
  customOrgLinks?: string[];
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true },
    githubUsername: {
      type: String,
      default: null,
      index: true,
      sparse: true,
      unique: true,
    },
    gitlabUsername: {
      type: String,
      default: null,
      index: true,
      sparse: true,
      unique: true,
    },
    gitlabId: { type: Number, default: null },
    customOrgLinks: { type: [String], default: [] },
  },
  { timestamps: true },
);

//UserSchema.index({ githubUsername: 1 }, { unique: true, sparse: true });
//UserSchema.index({ gitlabUsername: 1 }, { unique: true, sparse: true });

const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);

export default User;
