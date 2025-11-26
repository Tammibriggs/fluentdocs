import mongoose, { Schema, Document } from "mongoose";

export interface IRepository extends Document {
  workspaceId: Schema.Types.ObjectId;
  installationId: Schema.Types.ObjectId;
  githubRepoId: number;
  name: string;
  githubOwner: string;
  ownerType: "user" | "organization";
  docsPath: string[];
  automationMode: "suggest" | "passive";
  defaultBranch: string;
  createdAt: Date;
  updatedAt: Date;
}

const repositorySchema = new Schema<IRepository>(
  {
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
    },
    installationId: {
      type: Schema.Types.ObjectId,
      ref: "Installation",
      required: true,
    },
    githubRepoId: {
      type: Number,
      required: true,
      unique: true,
    },
    name: {
      type: String,
      required: true,
    },
    githubOwner: {
      type: String,
      required: true,
    },
    ownerType: {
      type: String,
      enum: ["user", "organization"],
      required: true,
    },
    docsPath: {
      type: [String],
      required: true,
    },
    automationMode: {
      type: String,
      enum: ["suggest", "passive"],
      required: true,
    },
    defaultBranch: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.models.Repository ||
  mongoose.model<IRepository>("Repository", repositorySchema);
