// filepath: src/pages/api/diff/activity/[activityId].ts
import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth";
import dbConnect from "@/utils/dbConnect";
import ChangeEvent from "@/models/ChangeEvent";
import DocChange, { IDocChange } from "@/models/DocChange";
import { authOptions } from "@/pages/api/auth/[...nextauth]";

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

    // Fetch the change event
    const changeEvent = await ChangeEvent.findById(activityId);

    if (!changeEvent) {
      return res.status(404).json({ message: "Activity not found" });
    }

    // Fetch all doc changes associated with this activity
    const docChanges = await DocChange.find({
      changeEventId: changeEvent._id,
    });

    if (!docChanges || docChanges.length === 0) {
      return res
        .status(404)
        .json({ message: "No documentation changes found" });
    }

    // Format response
    const formattedDocChanges = docChanges.map((doc) => {
      const docData = doc as unknown as IDocChange;
      return {
        id: docData._id.toString(),
        docPath: docData.filePath || "",
        originalDoc: docData.originalContent || "",
        suggestedDoc: docData.suggestedContent || "",
        finalDoc: docData.finalContent || "",
        diffSummary: docData.diffSummary || "",
        hasBeenReviewed: docData.hasBeenReviewed,
        status: docData.status,
      };
    });

    res.status(200).json({
      docChanges: formattedDocChanges,
      pullRequestUrl: changeEvent.pullRequestUrl,
      repoId: changeEvent.repoId,
    });
  } catch (error) {
    console.error("Error fetching activity:", error);
    res.status(500).json({ message: "Failed to fetch activity data" });
  }
}
