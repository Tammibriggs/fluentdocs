import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/pages/api/auth/[...nextauth]";
import dbConnect from "@/utils/dbConnect";
import Repository from "@/models/Repository";
import Workspace from "@/models/Workspace";
import User from "@/models/User";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "GET") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  const session = await getServerSession(req, res, authOptions);
  if (!session || !session.user?.email) {
    return res.status(401).json({ message: "Not authenticated" });
  }

  await dbConnect();

  try {
    const user = await User.findOne({ email: session.user.email });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const workspace = await Workspace.findOne({ userId: user._id });
    if (!workspace) {
      return res.status(404).json({ message: "Workspace not found" });
    }

    // Find all deleted repositories in the workspace
    const deletedRepositories = await Repository.find({
      workspaceId: workspace._id,
      status: "deleted",
    }).select("_id name githubOwner status createdAt updatedAt");

    res.status(200).json({
      deletedRepositories,
      count: deletedRepositories.length,
    });
  } catch (error) {
    console.error("Error fetching deleted repositories:", error);
    res.status(500).json({ message: "Failed to fetch deleted repositories" });
  }
}
