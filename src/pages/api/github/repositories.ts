import { NextApiRequest, NextApiResponse } from "next";
import { App } from "@octokit/app";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const { installation_id } = req.query;

  if (!installation_id) {
    return res.status(400).json({ message: "Missing installation_id" });
  }

  if (!process.env.GITHUB_APP_ID || !process.env.GITHUB_PRIVATE_KEY) {
    console.error(
      "GitHub App credentials are not set in environment variables."
    );
    return res.status(500).json({ message: "Server configuration error." });
  }

  try {
    const app = new App({
      appId: process.env.GITHUB_APP_ID,
      privateKey: process.env.GITHUB_PRIVATE_KEY,
    });

    const octokit = await app.getInstallationOctokit(Number(installation_id));

    const { data } = await octokit.request("GET /installation/repositories");

    const repositories = data.repositories.map((repo: any) => ({
      id: repo.id,
      name: repo.full_name,
    }));

    res.status(200).json(repositories);
  } catch (error) {
    console.error("Error fetching repositories:", error);
    res.status(500).json({ message: "Failed to fetch repositories" });
  }
}
