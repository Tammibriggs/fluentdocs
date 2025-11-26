import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth/next";
import dbConnect from "@/utils/dbConnect";
import Repository from "@/models/Repository";
import Workspace from "@/models/Workspace";
import Installation from "@/models/Installation";
import { authOptions } from "@/pages/api/auth/[...nextauth]";
import { createAppAuth } from "@octokit/auth-app";
import { Octokit } from "@octokit/rest";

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
      return res.status(404).json({ message: "No workspace found for user" });
    }

    // Fetch the repository for this workspace
    const repository = await Repository.findOne({ workspaceId: workspace._id });
    if (!repository) {
      return res
        .status(404)
        .json({ message: "No repository found for workspace" });
    }

    const installation = await Installation.findById(workspace.installationId);
    if (!installation) {
      return res.status(404).json({ message: "Installation not found" });
    }

    const app = createAppAuth({
      appId: process.env.GITHUB_APP_ID!,
      privateKey: process.env.GITHUB_PRIVATE_KEY!,
    });

    const installationAuth = await app({
      type: "installation",
      installationId: installation.githubInstallationId,
    });

    const octokit = new Octokit({ auth: installationAuth.token });

    const { data: branch } = await octokit.repos.getBranch({
      owner: repository.githubOwner,
      repo: repository.name,
      branch: repository.defaultBranch,
    });

    const lastCommit = branch.commit.sha.substring(0, 7);

    return res.status(200).json({
      message: "Repository fetched successfully",
      data: {
        name: repository.name,
        githubOwner: repository.githubOwner,
        defaultBranch: repository.defaultBranch,
        docsPath: repository.docsPath,
        lastCommit: lastCommit,
        commitsProcessed: 0, // Placeholder, replace with real value
      },
    });
  } catch (e) {
    console.error("Failed to fetch repository data:", e);
    return res.status(500).json({ message: "Failed to fetch repository" });
  }
}
