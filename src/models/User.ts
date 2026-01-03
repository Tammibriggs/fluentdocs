import mongoose, { Schema, Document } from "mongoose";

export interface IUser extends Document {
  name?: string;
  email?: string;
  image?: string;
  emailVerified?: boolean;
  githubUsername?: string; // Renamed from githubLogin
  githubId?: number;
  tier: "free" | "pro" | "enterprise";
  scanCredits: number;
  llmSettings?: {
    provider: "gemini";
    apiKey?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
    },
    email: {
      type: String,
      lowercase: true,
      unique: true,
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        "Please provide a valid email address",
      ],
    },
    image: {
      type: String,
    },
    emailVerified: {
      type: Boolean,
      default: null,
    },
    githubUsername: {
      type: String,
      unique: true,
      sparse: true,
    },
    githubId: {
      type: Number,
      unique: true,
      sparse: true,
    },
    tier: {
      type: String,
      enum: ["free", "pro", "enterprise"],
      default: "free",
    },
    scanCredits: {
      type: Number,
      default: 100,
    },
    llmSettings: {
      provider: {
        type: String,
        enum: ["gemini"],
        default: "gemini",
      },
      apiKey: {
        type: String,
        select: false, // Do not return by default
      },
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.models.User ||
  mongoose.model<IUser>("User", userSchema);
