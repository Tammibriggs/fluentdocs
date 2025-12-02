import { NextApiRequest, NextApiResponse } from "next";
import { getOctokitApp, getInstallationOctokitRest } from "@/utils/octokitApp";
import { getServerSession } from "next-auth";
import { authOptions } from "@/pages/api/auth/[...nextauth]";
import { Octokit } from "@octokit/rest";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const { installation_id, q, owner } = req.query;

  if (!installation_id) {
    return res.status(400).json({ message: "Missing installation_id" });
  }

  if (!q) {
    return res.status(400).json({ message: "Missing search query 'q'" });
  }

  if (!owner) {
    return res.status(400).json({ message: "Missing owner (user or org)" });
  }

  const session = await getServerSession(req, res, authOptions);
  if (!session || !session.user?.githubAccessToken) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    // 1. User OAuth octokit (for searching)
    const userOctokit = new Octokit({
      auth: session.user.githubAccessToken,
    });

    // 2. GitHub App installation octokit (to validate access)
    const installationOctokit = await getInstallationOctokitRest(
      Number(installation_id)
    );

    // Fetch all accessible repositories using paginate
    const allRepos = await installationOctokit.paginate(
      installationOctokit.apps.listReposAccessibleToInstallation,
      { per_page: 100 }
    );

    // Sort repositories from new to old (by created_at desc)
    const sortedRepos = allRepos.sort(
      (a: any, b: any) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

    // Filter repositories by search query (case-insensitive, in name, owner matches)
    const filteredRepos = sortedRepos.filter((repo: any) => {
      const nameMatch = repo.full_name
        .toLowerCase()
        .includes(String(q).toLowerCase());
      const ownerMatch =
        repo.owner?.login?.toLowerCase() === String(owner).toLowerCase();
      return nameMatch && ownerMatch;
    });

    // Return only the five newest repositories
    const repos = filteredRepos.slice(0, 5).map((repo: any) => ({
      id: repo.id,
      name: repo.full_name,
      ownerId: repo.owner.id,
    }));

    return res.status(200).json(repos);
  } catch (error: any) {
    console.error("Error searching repositories:", error);

    return res.status(error.status || 500).json({
      message: error.message || "Internal Server Error",
    });
  }
}
