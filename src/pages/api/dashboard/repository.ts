import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth/next";
import dbConnect from "@/utils/dbConnect";
import Repository from "@/models/Repository";
import Workspace from "@/models/Workspace";
import Installation from "@/models/Installation";
import ChangeEvent from "@/models/ChangeEvent";
import { authOptions } from "@/pages/api/auth/[...nextauth]";
import { getInstallationOctokitRest } from "@/utils/octokitApp";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "GET") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  const session = await getServerSession(req, res, authOptions);
  if (!session) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  await dbConnect();

  try {
    // Find the user's workspace
    const workspace = await Workspace.findOne({ userId: session.user.id });
    if (!workspace) {
      return res.status(200).json(null); // Return null instead of 404 to indicate no workspace yet
    }

    // Fetch the repository for this workspace
    const repository = await Repository.findOne({ workspaceId: workspace._id });
    if (!repository) {
      return res.status(200).json(null); // Return null instead of 404
    }

    const installation = await Installation.findById(repository.installationId);
    if (!installation) {
      return res.status(404).json({ message: "Installation not found" });
    }

    // Fetch the last change event for this workspace to get the last sync date
    const lastEvent = await ChangeEvent.findOne({
      workspaceId: workspace._id,
    })
      .sort({ createdAt: -1 })
      .select("createdAt");

    const lastSyncDate = lastEvent
      ? lastEvent.createdAt.toISOString()
      : "Never";

    return res.status(200).json({
      workspaceId: repository.workspaceId,
      name: repository.name,
      githubOwner: repository.githubOwner,
      defaultBranch: repository.defaultBranch,
      docsPath: repository.docsPath,
      lastCommit: lastSyncDate,
      commitsProcessed: 0, // Placeholder, replace with real value
      installationId: installation.githubInstallationId,
      automationMode: workspace.automationMode,
      status: repository.status,
    });
  } catch (e) {
    console.error("Failed to fetch repository data:", e);
    return res.status(500).json({ message: "Failed to fetch repository" });
  }
}
