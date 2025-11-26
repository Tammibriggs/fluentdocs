import { NextApiRequest, NextApiResponse } from "next";
import { Webhooks, EmitterWebhookEvent } from "@octokit/webhooks";
import dbConnect from "../../../utils/dbConnect";
import Installation from "../../../models/Installation";
import Repository from "../../../models/Repository";
import Email from "next-auth/providers/email";

const webhooks = new Webhooks({
  secret: process.env.GITHUB_WEBHOOK_SECRET || "",
});

// Disable body parsing to verify the raw body for webhook signature
export const config = {
  api: {
    bodyParser: false,
  },
};

// Helper function to get the raw body from the request
const getRawBody = (req: NextApiRequest): Promise<Buffer> => {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).end("Method Not Allowed");
  }

  const rawBody = await getRawBody(req);
  const signature = req.headers["x-hub-signature-256"] as string;

  if (!signature) {
    return res.status(401).send("Missing signature");
  }

  const isValid = await webhooks.verify(rawBody.toString(), signature);
  if (!isValid) {
    console.error("Invalid webhook signature");
    return res.status(401).send("Invalid signature");
  }

  const event = req.headers["x-github-event"] as EmitterWebhookEvent["name"];
  const payload = JSON.parse(rawBody.toString());

  await dbConnect();

  try {
    switch (event) {
      case "installation":
        if (payload.action === "created") {
          const { installation, sender } = payload;
          const newInstallation = new Installation({
            githubInstallationId: installation.id,
            githubId: sender.id,
            githubUsername: sender.login,
            githubOwner: installation.account.login,
            ownerType: installation.account.type.toLowerCase(),
            permissions: installation.permissions,
            githubRepoIds: [],
          });
          await newInstallation.save();
        } else if (payload.action === "deleted") {
          const { installation } = payload;
          await Installation.findOneAndDelete({
            githubInstallationId: installation.id,
          });
        }
        break;

      case "installation_repositories":
        if (payload.action === "added") {
          const { installation, repositories_added } = payload;
          await Installation.findOneAndUpdate(
            { githubInstallationId: installation.id },
            {
              $addToSet: {
                githubRepoIds: {
                  $each: repositories_added.map((repo: any) => repo.id),
                },
              },
            }
          );
        }
        break;

      case "push":
        const { repository } = payload;
        const repo = await Repository.findOne({ githubRepoId: repository.id });

        if (repo) {
          console.log(
            `Push event received for configured repository: ${repository.full_name}. Triggering documentation analysis.`
          );
          // In a real application, you would trigger a job here.
          // For example: await triggerAnalysis(repo._id);
        } else {
          console.log(
            `Push event received for an unconfigured repository: ${repository.full_name}. Ignoring.`
          );
        }
        break;

      default:
        console.log(`Unhandled event: ${event}`);
        break;
    }

    res.status(200).json({ message: "Webhook received and processed" });
  } catch (error) {
    console.error("Error processing webhook:", error);
    res.status(500).json({ message: "Failed to process webhook" });
  }
}
