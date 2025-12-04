import mongoose, { Schema, Document } from "mongoose";

export interface IWorkspace extends Document {
  name: string;
  userId: Schema.Types.ObjectId;
  automationMode: "pull-request" | "suggest-only";
  createdAt: Date;
  updatedAt: Date;
}

const workspaceSchema = new Schema<IWorkspace>(
  {
    name: {
      type: String,
      required: true,
      unique: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    automationMode: {
      type: String,
      enum: ["pull-request", "suggest-only"],
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.models.Workspace ||
  mongoose.model<IWorkspace>("Workspace", workspaceSchema);
