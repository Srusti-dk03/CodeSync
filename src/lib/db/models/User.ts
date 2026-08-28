import mongoose, { Schema, Document, Model } from "mongoose";

export interface IUserDocument extends Document {
  supabaseUserId?: string;
  clerkId?: string;
  email: string;
  name: string;
  profileImage?: string;
  leetcodeUsername?: string;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema: Schema<IUserDocument> = new Schema(
  {
    supabaseUserId: {
      type: String,
      sparse: true,
      unique: true,
      index: true,
    },
    clerkId: {
      type: String,
      sparse: true,
      index: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      trim: true,
      lowercase: true,
    },
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    profileImage: {
      type: String,
      default: "",
    },
    leetcodeUsername: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

// Prevent model overwrite error in Next.js hot reloading
const User: Model<IUserDocument> =
  mongoose.models.User || mongoose.model<IUserDocument>("User", UserSchema);

export default User;
