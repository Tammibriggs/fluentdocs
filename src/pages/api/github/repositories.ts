import { NextApiRequest, NextApiResponse } from "next";
import { getOctokitApp, getInstallationOctokitRest } from "@/utils/octokitApp";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "GET") {
    return res.status(405).json({ message: "Method not allowed" });
  }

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
    const octokit = await getInstallationOctokitRest(Number(installation_id));

    // Use octokit.paginate to fetch all repositories
    const allRepos = await octokit.paginate(
      octokit.apps.listReposAccessibleToInstallation,
      { per_page: 100 }
    );

    interface GitHubRepo {
      id: number;
      full_name: string;
      created_at: string;
    }

    // Sort repositories from new to old (by created_at desc)
    const sortedRepos = (allRepos as unknown as GitHubRepo[]).sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

    // Return only the five newest repositories
    const repos = sortedRepos.slice(0, 5).map((repo) => ({
      id: repo.id,
      name: repo.full_name,
    }));

    res.status(200).json(repos);
  } catch (error) {
    console.error("Error fetching repositories:", error);
    res.status(500).json({ message: "Failed to fetch repositories" });
  }
}
