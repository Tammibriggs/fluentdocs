// filepath: src/pages/api/diff/activity/[activityId]/create-pr.ts
import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth";
import axios from "axios";
import dbConnect from "@/utils/dbConnect";
import ChangeEvent from "@/models/ChangeEvent";
import DocChange from "@/models/DocChange";
import Repository from "@/models/Repository";
import { authOptions } from "@/pages/api/auth/[...nextauth]";
import { getOctokitApp } from "@/utils/octokitApp";
import * as yup from "yup";

const createPRSchema = yup.object({
  docIds: yup.array().of(yup.string().required()).required().min(1),
});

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

    // Validate request body
    let validatedData;
    try {
      validatedData = await createPRSchema.validate(req.body);
    } catch (validationError) {
      return res.status(422).json({
        message:
          validationError instanceof yup.ValidationError
            ? validationError.message
            : "Validation failed",
      });
    }

    await dbConnect();

    // Fetch the change event
    const changeEvent = await ChangeEvent.findById(activityId);

    if (!changeEvent) {
      return res.status(404).json({ message: "Activity not found" });
    }

    // Fetch all doc changes to update
    const docChanges = await DocChange.find({
      _id: { $in: validatedData.docIds },
    });

    if (!docChanges || docChanges.length === 0) {
      return res
        .status(404)
        .json({ message: "No documentation changes found" });
    }

    // Fetch the repository
    const repository = await Repository.findById(changeEvent.githubRepoId);

    if (!repository) {
      return res.status(404).json({ message: "Repository not found" });
    }

    // Use Octokit to create PR
    const octokit = getOctokitApp().getInstallationOctokit(
      repository.installationId
    );

    // Create a new branch
    const branchName = `docs/ai-suggestions-${Date.now()}`;
    const mainBranchRef = await octokit.git.getRef({
      owner: repository.owner,
      repo: repository.name,
      ref: `heads/${changeEvent.branch || "main"}`,
    });

    await octokit.git.createRef({
      owner: repository.owner,
      repo: repository.name,
      ref: `refs/heads/${branchName}`,
      sha: mainBranchRef.data.object.sha,
    });

    // Create commits for each doc change
    const prFileList: string[] = [];

    for (const docChange of docChanges) {
      const finalContent = docChange.finalContent || docChange.suggestedContent;

      // Create blob
      const blobResponse = await octokit.git.createBlob({
        owner: repository.owner,
        repo: repository.name,
        content: finalContent,
        encoding: "utf-8",
      });

      // Get current tree
      const commitRef = await octokit.repos.getCommit({
        owner: repository.owner,
        repo: repository.name,
        ref: branchName,
      });

      // Create tree
      const treeResponse = await octokit.git.createTree({
        owner: repository.owner,
        repo: repository.name,
        base_tree: commitRef.data.commit.tree.sha,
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
        owner: repository.owner,
        repo: repository.name,
        message: `docs: update ${docChange.filePath} with AI suggestions\n\n${docChange.diffSummary}`,
        tree: treeResponse.data.sha,
        parents: [commitRef.data.commit.sha],
      });

      // Update branch ref
      await octokit.git.updateRef({
        owner: repository.owner,
        repo: repository.name,
        ref: `heads/${branchName}`,
        sha: commitResponse.data.sha,
      });

      prFileList.push(docChange.filePath);

      // Update doc change status
      docChange.status = "applied";
      await docChange.save();
    }

    // Create pull request
    const prResponse = await octokit.pulls.create({
      owner: repository.owner,
      repo: repository.name,
      title: "Documentation updates from AI suggestions",
      body: `## AI-Generated Documentation Updates\n\nThis PR contains documentation updates suggested by our AI system based on recent code changes.\n\n### Files Updated\n${prFileList
        .map((f) => `- ${f}`)
        .join(
          "\n"
        )}\n\nPlease review and merge if the suggestions are appropriate.`,
      head: branchName,
      base: changeEvent.branch || "main",
    });

    // Update change event status
    changeEvent.status = "completed";
    changeEvent.prUrl = prResponse.data.html_url;
    await changeEvent.save();

    res.status(201).json({
      prUrl: prResponse.data.html_url,
      prNumber: prResponse.data.number,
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
