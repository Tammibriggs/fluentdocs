import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth/next";
import dbConnect from "@/utils/dbConnect";
import Repository from "@/models/Repository";
import Workspace from "@/models/Workspace";
import Installation from "@/models/Installation";
import ChangeEvent from "@/models/ChangeEvent";
import { authOptions } from "@/pages/api/auth/[...nextauth]";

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
    // Find all workspaces for the user
    const workspaces = await Workspace.find({ userId: session.user.id });

    if (!workspaces || workspaces.length === 0) {
      return res.status(200).json([]);
    }

    const workspacesData = await Promise.all(
      workspaces.map(async (workspace) => {
        // Fetch the repository for this workspace
        const repository = await Repository.findOne({
          workspaceId: workspace._id,
        });

        if (!repository) {
          return {
            workspaceId: workspace._id,
            name: workspace.name,
            automationMode: workspace.automationMode,
            repository: null,
          };
        }

        const installation = await Installation.findById(
          repository.installationId
        );

        // Fetch the last change event for this workspace to get the last sync date
        const lastEvent = await ChangeEvent.findOne({
          workspaceId: workspace._id,
        })
          .sort({ createdAt: -1 })
          .select("createdAt");

        const lastCommit = lastEvent
          ? lastEvent.createdAt.toISOString()
          : "Never";

        return {
          workspaceId: workspace._id,
          name: workspace.name,
          automationMode: workspace.automationMode,
          repository: {
            name: repository.name,
            githubOwner: repository.githubOwner,
            defaultBranch: repository.defaultBranch,
            docsPath: repository.docsPath,
            status: repository.status,
            lastCommit,
            installationId: installation
              ? installation.githubInstallationId
              : null,
          },
        };
      })
    );

    return res.status(200).json(workspacesData);
  } catch (error) {
    console.error("Error fetching workspaces:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}
