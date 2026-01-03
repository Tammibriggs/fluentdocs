import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/pages/api/auth/[...nextauth]";
import dbConnect from "@/utils/dbConnect";
import { trackFileHistory } from "@/utils/trackFileHistory";
import ChangeEvent, { IChangeEvent } from "@/models/ChangeEvent";
import Repository from "@/models/Repository";
import Workspace from "@/models/Workspace";
import { Activity } from "@/components/ActivityItem";
import axios from "axios";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method === "POST") {
    try {
      const session = await getServerSession(req, res, authOptions);

      if (!session?.user?.email) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      await dbConnect();

      const { id } = req.query;

      if (!id || typeof id !== "string") {
        return res.status(400).json({ message: "Invalid change event ID" });
      }

      // Get user's workspace
      const workspace = await Workspace.findOne({ userId: session.user.id });

      if (!workspace) {
        return res.status(404).json({ message: "Workspace not found" });
      }

      // Fetch the specific change event
      const event = await ChangeEvent.findById(id);

      if (!event) {
        return res.status(404).json({ message: "Change event not found" });
      }

      // Verify the change event belongs to the user's workspace
      if (event.workspaceId.toString() !== workspace._id.toString()) {
        return res.status(403).json({ message: "Forbidden" });
      }

      if (event.status !== "failed") {
        return res
          .status(400)
          .json({ message: "Only failed change events can be retried" });
      }

      // Call the agent to retry
      const agentUrl = process.env.NEXT_PUBLIC_AGENT_URL;
      await axios.post(`${agentUrl}/retry-change-event/${id}`);

      return res.status(200).json({ message: "Retry started" });
    } catch (error) {
      console.error("Error retrying change event:", error);
      return res.status(500).json({ message: "Failed to retry change event" });
    }
  }

  if (req.method !== "GET") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    const session = await getServerSession(req, res, authOptions);

    if (!session?.user?.email) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    await dbConnect();

    const { id } = req.query;

    if (!id || typeof id !== "string") {
      return res.status(400).json({ message: "Invalid change event ID" });
    }

    // Get user's workspace
    const workspace = await Workspace.findOne({ userId: session.user.id });

    if (!workspace) {
      return res.status(404).json({ message: "Workspace not found" });
    }

    // Fetch the specific change event
    const eventData = await ChangeEvent.findById(id).lean();
    const event = eventData as unknown as IChangeEvent;

    if (!event) {
      return res.status(404).json({ message: "Change event not found" });
    }

    // Verify the change event belongs to the user's workspace
    if (event.workspaceId.toString() !== workspace._id.toString()) {
      return res.status(403).json({ message: "Forbidden" });
    }

    // Transform change event to match frontend Activity interface
    const { filesAdded, filesModified, filesRemoved } = trackFileHistory(
      event.commits || []
    );

    const activity: Activity = {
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
      status: event.status as "pending" | "processing" | "completed" | "failed",
      details: {
        codeChanges: {
          added: filesAdded,
          modified: filesModified,
          deleted: filesRemoved,
        },
        outdatedDocs: event.outdatedDocs || [],
        potentiallyOutdatedDocs: event.potentiallyOutdatedDocs || [],
        pullRequestUrl: event.pullRequestUrl,
      },
    };

    return res.status(200).json(activity);
  } catch (error) {
    console.error("Error fetching change event:", error);
    return res.status(500).json({ message: "Failed to fetch change event" });
  }
}
