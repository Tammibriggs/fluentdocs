import mongoose, { Schema, Document } from "mongoose";

export interface ICommitInfo extends Document {
  sha: string;
  message: string;
  added: string[];
  modified: string[];
  removed: string[];
}

export interface IChangeEvent extends Document {
  workspaceId: Schema.Types.ObjectId;
  repoId: Schema.Types.ObjectId;
  branch: string;
  commits: ICommitInfo[];
  potentiallyOutdatedDocs: Array<string>;
  outdatedDocs: Array<string>;
  summary: string;
  status: "pending" | "processing" | "completed" | "failed";
  automationMode: "pull-request" | "suggest-only";
  type: "doc-only" | "code-only" | "mixed";
  pullRequestUrl?: string;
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
    repoId: {
      type: Schema.Types.ObjectId,
      ref: "Repository",
      required: true,
    },
    branch: {
      type: String,
      required: true,
    },
    commits: {
      // Stores commits as is without tracking file history.
      type: [
        {
          sha: {
            type: String,
            required: true,
          },
          message: {
            type: String,
            required: true,
          },
          added: {
            type: [String],
            default: [],
          },
          modified: {
            type: [String],
            default: [],
          },
          removed: {
            type: [String],
            default: [],
          },
        },
      ],
      default: [],
    },
    outdatedDocs: {
      type: [String],
      default: [],
    },
    potentiallyOutdatedDocs: {
      type: [String],
      default: [],
    },
    summary: {
      type: String,
    },
    status: {
      type: String,
      enum: ["pending", "processing", "skipped", "completed", "failed"],
      default: "pending",
      required: true,
    },
    automationMode: {
      type: String,
      enum: ["pull-request", "suggest-only"],
      required: true,
    },
    type: {
      type: String,
      enum: ["doc-only", "code-only", "mixed"],
      required: true,
    },
    pullRequestUrl: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.models.ChangeEvent ||
  mongoose.model<IChangeEvent>("ChangeEvent", changeEventSchema);
