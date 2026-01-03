import mongoose, { Schema, Document } from "mongoose";

export interface IInstallation extends Document {
  githubInstallationId: number;
  githubId: number;
  githubUsername: string;
  githubOwner: string;
  ownerType: "user" | "organization";
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  permissions: any;
  githubRepoIds: number[];
  createdAt: Date;
  updatedAt: Date;
}

const installationSchema = new Schema<IInstallation>(
  {
    githubInstallationId: {
      type: Number,
      required: true,
      unique: true,
    },
    githubId: {
      type: Number,
      required: true,
    },
    githubUsername: {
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
    permissions: {
      type: Object,
    },
    githubRepoIds: {
      type: [Number],
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.models.Installation ||
  mongoose.model<IInstallation>("Installation", installationSchema);
