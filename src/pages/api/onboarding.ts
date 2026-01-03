import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth/next";
import { authOptions } from "./auth/[...nextauth]";
import { createAppAuth } from "@octokit/auth-app";
import { Octokit } from "@octokit/rest";
import dbConnect from "../../utils/dbConnect";
import Repository from "../../models/Repository";
import Workspace from "../../models/Workspace";
import User from "../../models/User";
import Installation from "../../models/Installation";
import { onboardingSchema } from "../../validation/onboarding";

function hasParentPathConflict(paths: string[]): string[] {
  const normalized = paths.map((p) => p.replace(/^\/+|\/+$/g, ""));
  const conflicts: string[] = [];
  for (let i = 0; i < normalized.length; i++) {
    for (let j = 0; j < normalized.length; j++) {
      if (i !== j && normalized[j].startsWith(normalized[i] + "/")) {
        conflicts.push(paths[j]);
      }
    }
  }
  return Array.from(new Set(conflicts));
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  const session = await getServerSession(req, res, authOptions);

  if (!session || !session.user?.email) {
    return res.status(401).json({ message: "Not authenticated" });
  }

  await dbConnect();

  const {
    workspaceName = "My Project Doc",
    githubRepoName,
    docsPath,
    automationMode,
    installationId,
  } = req.body;

  // Validate request body using yup
  try {
    await onboardingSchema.validate(
      {
        workspaceName,
        githubRepoName,
        docsPath,
        automationMode,
        installationId,
      },
      { abortEarly: false }
    );
  } catch (validationError: unknown) {
    if (
      validationError &&
      typeof validationError === "object" &&
      "errors" in validationError
    ) {
      return res.status(422).json({
        message: "Validation failed",
        errors: (validationError as { errors: string[] }).errors,
      });
    }
    return res.status(500).json({ message: "Internal server error" });
  }

  const docsPathArray = docsPath
    .split(",")
    .map((p: string) => p.trim())
    .filter(Boolean);

  const duplicatePaths = docsPathArray.filter(
    (item: string, idx: number) => docsPathArray.indexOf(item) !== idx
  );
  if (duplicatePaths.length > 0) {
    return res.status(422).json({
      message: `You have specified the same documentation source more than once: ${Array.from(
        new Set(duplicatePaths)
      ).join(", ")}. Please remove duplicates.`,
    });
  }

  const conflictPaths = hasParentPathConflict(docsPathArray);
  if (conflictPaths.length > 0) {
    return res.status(422).json({
      message: `You have added both a parent folder and its subfolder/file: ${conflictPaths.join(
        ", "
      )}. Please only add the parent folder or its subpaths, not both.`,
    });
  }

  if (!docsPathArray.length) {
    return res
      .status(422)
      .json({ message: "At least one documentation source is required" });
  }

  try {
    const user = await User.findOne({ email: session.user.email });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Check workspace limit for free tier
    if (user.tier === "free") {
      const workspaceCount = await Workspace.countDocuments({
        userId: user._id,
      });
      if (workspaceCount >= 2) {
        return res.status(422).json({
          message:
            "Free tier users are limited to 2 workspaces. Please upgrade to create more.",
        });
      }
    }

    const installation = await Installation.findOne({
      githubInstallationId: installationId,
    });
    if (!installation) {
      return res.status(404).json({ message: "Installation not found" });
    }

    const app = createAppAuth({
      appId: process.env.GITHUB_APP_ID!,
      privateKey: process.env.GITHUB_PRIVATE_KEY!,
    });

    const installationAuth = await app({
      type: "installation",
      installationId: installation.githubInstallationId,
    });

    const octokit = new Octokit({ auth: installationAuth.token });

    // Use githubRepoName directly from request
    const { data: repoDetails } = await octokit.repos.get({
      owner: installation.githubOwner,
      repo: githubRepoName,
    });

    const defaultBranch = repoDetails.default_branch;

    const nonExistentPaths: string[] = [];
    for (const path of docsPathArray) {
      try {
        await octokit.repos.getContent({
          owner: installation.githubOwner,
          repo: githubRepoName,
          path: path,
        });
      } catch (error: unknown) {
        if (
          error &&
          typeof error === "object" &&
          "status" in error &&
          (error as { status: number }).status === 404
        ) {
          nonExistentPaths.push(path);
        } else {
          // Re-throw other errors
          throw error;
        }
      }
    }

    if (nonExistentPaths.length > 0) {
      return res.status(422).json({
        message: `The following documentation sources were not found in the repository: ${nonExistentPaths.join(
          ", "
        )}`,
        errors: nonExistentPaths.map((p) => `Path not found: ${p}`),
      });
    }

    const newWorkspace = new Workspace({
      name: workspaceName,
      userId: user._id,
      automationMode,
    });

    await newWorkspace.save();

    const newRepository = new Repository({
      workspaceId: newWorkspace._id,
      userId: user._id,
      installationId: installation._id,
      githubRepoId: repoDetails.id,
      name: repoDetails.name,
      githubOwner: repoDetails.owner.login,
      ownerType: repoDetails.owner.type.toLowerCase(),
      docsPath: docsPathArray,
      defaultBranch,
    });
    await newRepository.save();

    res.status(201).json({
      message: "Repository created successfully",
      data: { newRepository },
    });
  } catch (error) {
    console.error(error, "Onboarding API error:", error);
    res.status(500).json({ message: "Server error" });
  }
}
