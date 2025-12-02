import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]";
import dbConnect from "../../../utils/dbConnect";
import Installation from "../../../models/Installation";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const session = await getServerSession(req, res, authOptions);

  if (!session || !session.user || !session.user.githubId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    await dbConnect();

    const installations = await Installation.find({
      githubId: session.user.githubId,
    });

    const formattedInstallations = installations.map((inst) => ({
      id: inst.githubInstallationId,
      account: {
        login: inst.githubOwner,
        avatar_url: "", // Not available in the DB model, and not used in frontend
      },
    }));

    res.status(200).json(formattedInstallations);
  } catch (error) {
    console.error("Failed to fetch installations from DB:", error);
    res.status(500).json({ message: "Failed to fetch installations" });
  }
}
