import mongoose, { Schema } from 'mongoose';
import type { UserDocument } from '../../types/domain.js';

const UserSchema = new Schema<UserDocument>(
  {
    discordId: { type: String, required: true, unique: true },
    username: { type: String, required: true },
    globalName: String,
    email: String,
    avatarUrl: String,
    locale: String,
  },
  { collection: 'users', timestamps: true }
);

export const UserModel = mongoose.model<UserDocument>('User', UserSchema);
