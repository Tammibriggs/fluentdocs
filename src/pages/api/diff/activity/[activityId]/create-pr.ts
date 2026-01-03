// filepath: src/pages/api/diff/activity/[activityId]/create-pr.ts
import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth";
import axios from "axios";
import dbConnect from "@/utils/dbConnect";
// Ensure Installation is imported BEFORE Repository to register the schema for population
import Installation, { IInstallation } from "@/models/Installation";
import Repository from "@/models/Repository";
import ChangeEvent from "@/models/ChangeEvent";
import DocChange from "@/models/DocChange";
import { authOptions } from "@/pages/api/auth/[...nextauth]";
import { getInstallationOctokitRest } from "@/utils/octokitApp";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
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

    // Fetch all doc changes to update
    const docChanges = await DocChange.find({
      changeEventId: activityId,
    });

    if (!docChanges || docChanges.length === 0) {
      return res
        .status(404)
        .json({ message: "No documentation changes found" });
    } else if (docChanges.some((change) => change.status !== "reviewed")) {
      return res.status(422).json({
        message:
          "Please review all documentation changes before creating a pull request.",
      });
    }

    // Fetch the repository
    const repository = await Repository.findById(changeEvent.repoId).populate({
      path: "installationId",
      model: Installation,
    });

    if (!repository) {
      return res.status(404).json({ message: "Repository not found" });
    }

    // Use Octokit to create PR
    const installation = repository.installationId as unknown as IInstallation;
    if (!installation || !installation.githubInstallationId) {
      return res
        .status(400)
        .json({ message: "Installation not found for this repository" });
    }

    const octokit = await getInstallationOctokitRest(
      installation.githubInstallationId
    );

    // Check if a PR already exists and is open
    let existingPrNumber: number | null = null;
    let branchName: string | null = null;

    if (changeEvent.pullRequestUrl) {
      const prMatch = changeEvent.pullRequestUrl.match(/\/pull\/(\d+)$/);
      if (prMatch) {
        const prNum = parseInt(prMatch[1]);
        try {
          const { data: pr } = await octokit.pulls.get({
            owner: repository.githubOwner,
            repo: repository.name,
            pull_number: prNum,
          });
          if (pr.state === "open") {
            existingPrNumber = prNum;
            branchName = pr.head.ref;
          }
        } catch (e) {
          console.error("Error fetching existing PR:", e);
        }
      }
    }

    // Create a new branch if one doesn't exist for an open PR
    if (!branchName) {
      const timestamp = new Date()
        .toISOString()
        .replace(/T/, "-")
        .replace(/[:.]/g, "-")
        .slice(0, 19);
      branchName = `docs/ai-suggestions-${timestamp}`;

      const mainBranchRef = await octokit.git.getRef({
        owner: repository.githubOwner,
        repo: repository.name,
        ref: `heads/${repository.defaultBranch || "main"}`,
      });

      await octokit.git.createRef({
        owner: repository.githubOwner,
        repo: repository.name,
        ref: `refs/heads/${branchName}`,
        sha: mainBranchRef.data.object.sha,
      });
    }

    // Get the latest commit on the target branch to use as parent
    const branchRef = await octokit.git.getRef({
      owner: repository.githubOwner,
      repo: repository.name,
      ref: `heads/${branchName}`,
    });
    let currentParentSha = branchRef.data.object.sha;

    const prFileList: string[] = [];

    for (const docChange of docChanges) {
      const finalContent = docChange.finalContent || docChange.suggestedContent;
      const truncatedSummary =
        docChange.diffSummary && docChange.diffSummary.length > 200
          ? docChange.diffSummary.substring(0, 200) + "..."
          : docChange.diffSummary;

      // Create blob
      const blobResponse = await octokit.git.createBlob({
        owner: repository.githubOwner,
        repo: repository.name,
        content: finalContent,
        encoding: "utf-8",
      });

      // Create tree
      const treeResponse = await octokit.git.createTree({
        owner: repository.githubOwner,
        repo: repository.name,
        base_tree: currentParentSha,
        tree: [
          {
            path: docChange.filePath,
            mode: "100644",
            type: "blob",
            sha: blobResponse.data.sha,
          },
        ],
      });

      // Create commit
      const commitResponse = await octokit.git.createCommit({
        owner: repository.githubOwner,
        repo: repository.name,
        message: `docs: update ${docChange.filePath} with AI suggestions\n\n${truncatedSummary}`,
        tree: treeResponse.data.sha,
        parents: [currentParentSha],
      });

      // Update currentParentSha for the next commit in the loop
      currentParentSha = commitResponse.data.sha;

      // Update branch ref to point to the latest commit
      await octokit.git.updateRef({
        owner: repository.githubOwner,
        repo: repository.name,
        ref: `heads/${branchName}`,
        sha: currentParentSha,
      });

      prFileList.push(docChange.filePath);
    }

    // Create or update pull request
    const tableRows = docChanges
      .map((dc) => {
        const summary = dc.diffSummary;
        return `| \`${dc.filePath}\` | ${summary} |`;
      })
      .join("\n");

    const diffEditorUrl = `${
      process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
    }/diff/${activityId}`;

    const prBody = `## AI-Generated Documentation Updates by FluentDocs

This PR contains documentation updates suggested by **FluentDocs** based on recent code changes in the following commits:
${changeEvent.commits
  .map(
    (c: { sha: string; message: string }) =>
      `- [${c.sha.substring(0, 7)}](https://github.com/${
        repository.githubOwner
      }/${repository.name}/commit/${c.sha}): ${c.message}`
  )
  .join("\n")}

### Updated Documentation
| File Path | Summary of Changes |
| :--- | :--- |
${tableRows}

---
### 💡 Review & Edit Suggestions
You can review these suggestions and make manual edits before merging by visiting the [FluentDocs Diff Editor](${diffEditorUrl}).

Please review and merge if the suggestions are appropriate.`;

    let prUrl = changeEvent.pullRequestUrl;
    let prNumber = existingPrNumber;

    if (existingPrNumber) {
      // Update existing PR
      const prResponse = await octokit.pulls.update({
        owner: repository.githubOwner,
        repo: repository.name,
        pull_number: existingPrNumber,
        body: prBody,
      });
      prUrl = prResponse.data.html_url;
    } else {
      // Create new PR
      const prResponse = await octokit.pulls.create({
        owner: repository.githubOwner,
        repo: repository.name,
        title: "Documentation updates from FluentDocs",
        body: prBody,
        head: branchName,
        base: changeEvent.branch || "main",
      });
      prUrl = prResponse.data.html_url;
      prNumber = prResponse.data.number;
    }

    // Update change event status
    changeEvent.status = "completed";
    changeEvent.pullRequestUrl = prUrl;
    await changeEvent.save();

    res.status(200).json({
      prUrl,
      prNumber,
      branchName,
    });
  } catch (error) {
    console.error("Error creating PR:", error);

    if (axios.isAxiosError(error)) {
      return res.status(error.response?.status || 500).json({
        message:
          error.response?.data?.message || "Failed to create pull request",
      });
    }

    res.status(500).json({ message: "Failed to create pull request" });
  }
}
