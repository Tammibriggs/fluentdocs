import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth/next";
import * as yup from "yup";
import { authOptions } from "@/pages/api/auth/[...nextauth]";
import dbConnect from "@/utils/dbConnect";
import DocChange from "@/models/DocChange";

const updateSchema = yup.object({
  finalContent: yup.string().required("Content is required"),
  status: yup.string().oneOf(["pending", "edited", "reviewed"]),
  hasBeenReviewed: yup.boolean(),
});

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const session = await getServerSession(req, res, authOptions);
  if (!session) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const { id } = req.query;
  await dbConnect();

  if (req.method === "PATCH") {
    try {
      const validatedData = await updateSchema.validate(req.body);

      const updatedDoc = await DocChange.findByIdAndUpdate(
        id,
        {
          $set: {
            finalContent: validatedData.finalContent,
            status: validatedData.status || "edited",
            hasBeenReviewed: validatedData.hasBeenReviewed,
          },
        },
        { new: true }
      );

      if (!updatedDoc) {
        return res.status(404).json({ message: "Document change not found" });
      }

      return res.status(200).json(updatedDoc);
    } catch (error: unknown) {
      if (
        error &&
        typeof error === "object" &&
        "name" in error &&
        (error as { name: string }).name === "ValidationError" &&
        "message" in error
      ) {
        return res
          .status(422)
          .json({ message: (error as { message: string }).message });
      }
      const errorMessage =
        error instanceof Error ? error.message : "An unknown error occurred";
      return res.status(500).json({ message: errorMessage });
    }
  }

  res.setHeader("Allow", ["PATCH"]);
  res.status(405).json({ message: `Method ${req.method} Not Allowed` });
}
