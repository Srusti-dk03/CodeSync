import mongoose, { Schema, Document, Model } from "mongoose";

export interface IUserDocument extends Document {
  supabaseUserId?: string;
  clerkId?: string;
  email: string;
  name: string;
  username?: string;
  bio?: string;
  profileVisibility: "PUBLIC" | "PRIVATE";
  githubUrl?: string;
  linkedinUrl?: string;
  websiteUrl?: string;
  profileImage?: string;
  leetcodeUsername?: string;
  role: "USER" | "ADMIN" | "MODERATOR";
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
    username: {
      type: String,
      sparse: true,
      unique: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    bio: {
      type: String,
      default: "",
      trim: true,
      maxlength: [200, "Bio cannot exceed 200 characters"],
    },
    profileVisibility: {
      type: String,
      enum: ["PUBLIC", "PRIVATE"],
      default: "PUBLIC",
      index: true,
    },
    githubUrl: {
      type: String,
      default: "",
      trim: true,
    },
    linkedinUrl: {
      type: String,
      default: "",
      trim: true,
    },
    websiteUrl: {
      type: String,
      default: "",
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
    role: {
      type: String,
      enum: ["USER", "ADMIN", "MODERATOR"],
      default: "USER",
      index: true,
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
