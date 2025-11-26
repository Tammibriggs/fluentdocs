import { getServerSession } from "next-auth";
import { authOptions } from "@/pages/api/auth/[...nextauth]";
import dbConnect from "@/utils/dbConnect";
import Installation from "@/models/Installation";
import User from "@/models/User";
import Workspace from "@/models/Workspace";
import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  await dbConnect();
  const session = await getServerSession(req, res, authOptions);

  if (!session || !session.user?.email) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const user = await User.findOne({ email: session.user.email });
  if (!user || !user.githubId) {
    return res
      .status(404)
      .json({ message: "User not found or missing GitHub ID" });
  }

  const installation = await Installation.findOne({
    githubId: user.githubId,
  });

  if (installation) {
    const workspace = await Workspace.findOne({ userId: user._id });
    if (workspace) {
      return res.status(200).json({
        message: "Setup complete",
        data: {
          installationId: installation.githubInstallationId,
          workspaceId: workspace._id,
        },
      });
    }
    return res.status(200).json({
      message: "Installation found",
      data: { installationId: installation.githubInstallationId },
    });
  } else {
    return res.status(200).json({ message: "Installation not found" });
  }
}
