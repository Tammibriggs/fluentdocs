import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/pages/api/auth/[...nextauth]";
import dbConnect from "@/utils/dbConnect";
import { trackFileHistory } from "@/utils/trackFileHistory";
import ChangeEvent from "@/models/ChangeEvent";
import Repository from "@/models/Repository";
import Workspace from "@/models/Workspace";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "GET") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    const session = await getServerSession(req, res, authOptions);

    if (!session?.user?.email) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    await dbConnect();

    const { workspaceId } = req.query;

    if (!workspaceId) {
      return res.status(400).json({ message: "workspaceId is required" });
    }

    const workspace = await Workspace.findOne({
      _id: workspaceId,
      userId: session.user.id,
    });

    if (!workspace) {
      return res.status(404).json({ message: "Workspace not found" });
    }

    // Get the active repository for this workspace
    const repository = await Repository.findOne({
      workspaceId: workspace._id,
      status: "active",
    });

    if (!repository) {
      return res.status(404).json({ message: "Repository not found" });
    }

    // Fetch change events for this repository, sorted by creation date (newest first)
    // Filter out 'doc-only' events as per requirements
    const changeEvents = await ChangeEvent.find({
      repoId: repository._id,
      type: { $ne: "doc-only" },
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    // Transform change events to match frontend Activity interface
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const activities = changeEvents.map((event: any) => {
      // Track file history to get final state of all files
      const { filesAdded, filesModified, filesRemoved } = trackFileHistory(
        event.commits || []
      );

      return {
        id: event._id.toString(),
        automationMode: event.automationMode,
        title: `${event.type === "doc-only" ? "Docs:" : ""} ${
          event.type === "code-only"
            ? "Code changes detected"
            : event.type === "mixed"
            ? "Code and doc changes"
            : "Documentation update"
        }`,
        summary:
          event.summary ||
          `Change event ${
            event.status === "pending" ? "queued to be processed" : event.status
          }`,
        timestamp: new Date(event.createdAt).toLocaleDateString(),
        status: event.status,
        details: {
          codeChanges: {
            added: filesAdded,
            modified: filesModified,
            deleted: filesRemoved,
          },
          outdatedDocs: event.outdatedDocs,
          potentiallyOutdatedDocs: event.potentiallyOutdatedDocs,
          issues: [],
          pullRequestUrl: event.pullRequestUrl,
        },
      };
    });

    return res.status(200).json({
      changeEvents: activities,
      repositoryId: repository._id.toString(),
      workspaceId: workspace._id.toString(),
    });
  } catch (error) {
    console.error("Error fetching change events:", error);
    return res.status(500).json({ message: "Failed to fetch change events" });
  }
}
