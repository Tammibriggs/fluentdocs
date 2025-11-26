import { NextApiRequest, NextApiResponse } from "next";
import { App } from "@octokit/app";

// A simple list of common documentation file names and directories
const COMMON_DOC_FILES = [
  "README.md",
  "readme.md",
  "README.rst",
  "README.txt",
  "docs",
  "doc",
  "documentation",
];

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const { installation_id, repo_name } = req.query;

  if (!installation_id || !repo_name) {
    return res
      .status(400)
      .json({ message: "Missing installation_id or repo_name" });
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
      privateKey: process.env.GITHUB_PRIVATE_KEY.replace(/\\n/g, "\n"),
    });

    const octokit = await app.getInstallationOctokit(Number(installation_id));

    const [owner, repo] = (repo_name as string).split("/");

    // Use the REST API directly to avoid type issues
    const response = await octokit.request(
      "GET /repos/{owner}/{repo}/contents",
      {
        owner: owner as string,
        repo: repo as string,
        path: "",
      }
    );
    const rootContent = response.data;

    if (!Array.isArray(rootContent)) {
      return res.status(200).json({ detectedFiles: [] });
    }

    const detectedFiles = (rootContent as Array<{ name: string }>)
      .map((item) => item.name)
      .filter((name) => COMMON_DOC_FILES.includes(name.toLowerCase()));

    res.status(200).json({ detectedFiles });
  } catch (error) {
    console.error("Error fetching repository files:", error);
    res.status(500).json({ message: "Failed to fetch repository files" });
  }
}
