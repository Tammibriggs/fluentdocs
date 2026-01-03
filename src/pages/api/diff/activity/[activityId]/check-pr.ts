import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth";
import dbConnect from "@/utils/dbConnect";
import ChangeEvent from "@/models/ChangeEvent";
import Repository from "@/models/Repository";
import { authOptions } from "@/pages/api/auth/[...nextauth]";
import { getInstallationOctokitRest } from "@/utils/octokitApp";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "GET") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    const session = await getServerSession(req, res, authOptions);

    if (!session || !session.user?.email) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const { activityId } = req.query;

    if (!activityId || typeof activityId !== "string") {
      return res.status(400).json({ message: "Invalid activity ID" });
    }

    await dbConnect();

    const changeEvent = await ChangeEvent.findById(activityId);

    if (!changeEvent) {
      return res.status(404).json({ message: "Activity not found" });
    }

    if (!changeEvent.pullRequestUrl) {
      return res.status(200).json({ exists: false });
    }

    const repository = await Repository.findById(changeEvent.repoId).populate(
      "installationId"
    );

    if (!repository) {
      return res.status(404).json({ message: "Repository not found" });
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const installation = repository.installationId as any;
    if (!installation || !installation.githubInstallationId) {
      return res
        .status(400)
        .json({ message: "Installation not found for this repository" });
    }

    const octokit = await getInstallationOctokitRest(
      installation.githubInstallationId
    );

    // Extract PR number from URL
    const prMatch = changeEvent.pullRequestUrl.match(/\/pull\/(\d+)$/);
    if (!prMatch) {
      return res.status(200).json({ exists: false });
    }

    const prNumber = parseInt(prMatch[1]);

    try {
      const { data: pr } = await octokit.pulls.get({
        owner: repository.githubOwner,
        repo: repository.name,
        pull_number: prNumber,
      });

      return res.status(200).json({
        exists: pr.state === "open",
        prNumber: pr.number,
        prUrl: pr.html_url,
      });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (error: any) {
      if (error.status === 404) {
        return res.status(200).json({ exists: false });
      }
      throw error;
    }
  } catch (error) {
    console.error("Error checking PR status:", error);
    res.status(500).json({ message: "Failed to check PR status" });
  }
}
