import mongoose, { Schema, Document } from "mongoose";

// sentence-transformers/all-MiniLM-L6-v2 produces 384-dimensional embeddings
export const EMBEDDING_DIMENSIONS = 384;

export interface IDocEmbedding extends Document {
  workspaceId: Schema.Types.ObjectId;
  filePath: string;
  chunkContent: string;
  embedding: number[];
  // Chunk metadata for reconstruction
  header: string | null;
  headerLevel: number | null;
  chunkIndex: number;
  createdAt: Date;
  updatedAt: Date;
}

const docEmbeddingSchema = new Schema<IDocEmbedding>(
  {
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
    },
    filePath: {
      type: String,
      required: true,
    },
    chunkContent: {
      type: String,
      required: true,
    },
    embedding: {
      type: [Number],
      required: true,
    },
    header: {
      type: String,
      default: null,
    },
    headerLevel: {
      type: Number,
      default: null,
    },
    chunkIndex: {
      type: Number,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Create a compound index on workspaceId and filePath for efficient queries
docEmbeddingSchema.index({ workspaceId: 1, filePath: 1 });

/**
 * IMPORTANT: You must create a MongoDB Atlas Vector Search index on this collection
 * Run this in MongoDB Atlas or via the MongoDB driver:
 *
 * Index Name: "doc_embedding_vector_index"
 * Index Definition:
 * {
 *   "fields": [
 *     {
 *       "type": "vector",
 *       "path": "embedding",
 *       "similarity": "cosine",
 *       "numDimensions": 384
 *     },
 *     {
 *       "type": "filter",
 *       "path": "workspaceId"
 *     },
 *     {
 *       "type": "filter",
 *       "path": "filePath"
 *     }
 *   ]
 * }
 */

export default mongoose.models.DocEmbedding ||
  mongoose.model<IDocEmbedding>("DocEmbedding", docEmbeddingSchema);
