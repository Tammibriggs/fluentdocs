import mongoose, { Schema, Document } from "mongoose";

export interface IChangeEvent extends Document {
  workspaceId: Schema.Types.ObjectId;
  githubRepoId: Schema.Types.ObjectId;
  branch: string;
  filesAdded: string[];
  filesModified: string[];
  filesRemoved: string[];
  status: "pending" | "processing" | "completed" | "failed";
  automationMode: "pull-request" | "suggest-only";
  createdAt: Date;
  updatedAt: Date;
}

const changeEventSchema = new Schema<IChangeEvent>(
  {
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
    },
    githubRepoId: {
      type: Schema.Types.ObjectId,
      ref: "Repository",
      required: true,
    },
    branch: {
      type: String,
      required: true,
    },
    filesAdded: {
      type: [String],
      default: [],
    },
    filesModified: {
      type: [String],
      default: [],
    },
    filesRemoved: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ["pending", "processing", "completed", "failed"],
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

export default mongoose.models.ChangeEvent ||
  mongoose.model<IChangeEvent>("ChangeEvent", changeEventSchema);
