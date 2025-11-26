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
    workspaceName,
    githubRepoId,
    docsPath,
    automationMode,
    installationId,
  } = req.body;

  // Validate request body using yup
  try {
    await onboardingSchema.validate(
      { workspaceName, githubRepoId, docsPath, automationMode, installationId },
      { abortEarly: false }
    );
  } catch (validationError: any) {
    return res.status(422).json({
      message: "Validation failed",
      errors: validationError.errors,
    });
  }

  const docsPathArray = docsPath
    .split(",")
    .map((p: string) => p.trim())
    .filter(Boolean);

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

    // The `repositoryId` from the form is actually the repository *name*
    // It might be in the format "owner/repo-name", so we split it.
    const repoName = githubRepoId.includes("/")
      ? githubRepoId.split("/")[1]
      : githubRepoId;

    const { data: repoDetails } = await octokit.repos.get({
      owner: installation.githubOwner,
      repo: repoName,
    });

    const defaultBranch = repoDetails.default_branch;

    const nonExistentPaths: string[] = [];
    for (const path of docsPathArray) {
      try {
        await octokit.repos.getContent({
          owner: installation.githubOwner,
          repo: repoName,
          path: path,
        });
      } catch (error: any) {
        if (error.status === 404) {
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
      installationId: installation._id,
    });

    await newWorkspace.save();

    const newRepository = new Repository({
      workspaceId: newWorkspace._id,
      installationId: installation._id,
      githubRepoId: repoDetails.id,
      name: repoDetails.name,
      githubOwner: repoDetails.owner.login,
      ownerType: repoDetails.owner.type.toLowerCase(),
      docsPath: docsPathArray,
      automationMode,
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
