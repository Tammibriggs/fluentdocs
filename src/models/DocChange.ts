import mongoose, { Schema, Document } from "mongoose";

export interface IDocChange extends Document {
  docFilePath: string;
  originalDoc: string;
  suggestedDoc: string;
  finalDoc?: string;
  diffSummary: string;
  status: "pending" | "edited" | "reviewed" | "ready" | "applied";
  createdAt: Date;
  updatedAt: Date;
}

const docChangeSchema = new Schema<IDocChange>(
  {
    docFilePath: {
      type: String,
      required: true,
    },
    originalDoc: {
      type: String,
      required: true,
    },
    suggestedDoc: {
      type: String,
      required: true,
    },
    finalDoc: {
      type: String,
    },
    diffSummary: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "edited", "reviewed", "ready", "applied"],
      default: "pending",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.models.DocChange ||
  mongoose.model<IDocChange>("DocChange", docChangeSchema);
