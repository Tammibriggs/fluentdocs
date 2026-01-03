import mongoose, { Schema, Document } from "mongoose";

export interface IDocChange extends Document {
  changeEventId: Schema.Types.ObjectId;
  workspaceId: Schema.Types.ObjectId;
  filePath: string;
  originalContent: string;
  suggestedContent: string;
  finalContent: string;
  diffSummary: string;
  patches: Array<{ search: string; replace: string }>;
  affectedChunks: Array<number>;
  status: "pending" | "edited" | "reviewed";
  hasBeenReviewed: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const docChangeSchema = new Schema<IDocChange>(
  {
    changeEventId: {
      type: Schema.Types.ObjectId,
      ref: "ChangeEvent",
      required: true,
    },
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
    },
    filePath: {
      type: String,
      required: true,
    },
    originalContent: {
      type: String,
      required: true,
    },
    suggestedContent: {
      type: String,
      required: true,
    },
    finalContent: {
      type: String,
    },
    diffSummary: {
      type: String,
      required: true,
      default: "",
    },
    patches: {
      type: [
        {
          search: String,
          replace: String,
        },
      ],
      required: true,
      default: [],
    },
    affectedChunks: {
      type: [Number],
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "edited", "reviewed"],
      default: "pending",
      required: true,
    },
    hasBeenReviewed: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.models.DocChange ||
  mongoose.model<IDocChange>("DocChange", docChangeSchema);
