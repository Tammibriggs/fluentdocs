import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/pages/api/auth/[...nextauth]";
import dbConnect from "@/utils/dbConnect";
import Repository from "@/models/Repository";
import Workspace from "@/models/Workspace";
import User from "@/models/User";
import Installation from "@/models/Installation";
import { manageRepositorySchema } from "@/validation/manageRepository";
import { getInstallationOctokitRest } from "@/utils/octokitApp";
import DocEmbedding from "@/models/DocEmbedding";
import ChangeEvent from "@/models/ChangeEvent";
import DocChange from "@/models/DocChange";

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
  if (req.method !== "PUT") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  const session = await getServerSession(req, res, authOptions);
  if (!session || !session.user?.email) {
    return res.status(401).json({ message: "Not authenticated" });
  }

  await dbConnect();

  const {
    workspaceId,
    name,
    githubRepoName,
    docsPath,
    automationMode,
    installationId,
  } = req.body;

  // Validate request body using yup
  try {
    await manageRepositorySchema.validate(
      {
        workspaceId,
        name,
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
    return res.status(422).json({
      message: "At least one documentation source is required",
      errors: ["No documentation source provided"],
    });
  }

  try {
    const user = await User.findOne({ email: session.user.email });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const installation = await Installation.findOne({
      githubInstallationId: installationId,
      githubId: session.user.githubId,
    });
    if (!installation) {
      return res.status(404).json({ message: "Installation not found" });
    }

    const workspace = await Workspace.findOne({
      _id: workspaceId,
      userId: session.user.id,
    });

    if (!workspace) {
      return res.status(404).json({ message: "Workspace not found" });
    }

    const octokit = await getInstallationOctokitRest(
      installation.githubInstallationId
    );

    let repoDetails;
    try {
      const repoRes = await octokit.repos.get({
        owner: installation.githubOwner,
        repo: githubRepoName,
      });
      repoDetails = repoRes.data;
    } catch (err: unknown) {
      if (
        err &&
        typeof err === "object" &&
        "status" in err &&
        (err as { status: number }).status === 404
      ) {
        return res.status(404).json({
          message:
            "Repository not found or not accessible by this installation.",
        });
      } else {
        throw err;
      }
    }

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

    const repository = await Repository.findOne({
      workspaceId,
      githubRepoId: repoDetails.id,
    });
    if (!repository) {
      await Repository.deleteMany({ workspaceId: workspace._id });
      await ChangeEvent.deleteMany({ workspaceId: workspace._id });
      await DocEmbedding.deleteMany({ workspaceId: workspace._id });
      await DocChange.deleteMany({ workspaceId: workspace._id });

      workspace.name = name;
      workspace.automationMode = automationMode;
      await workspace.save();
      const newRepository = new Repository({
        workspaceId: workspace._id,
        userId: user._id,
        installationId: installation._id,
        githubRepoId: repoDetails.id,
        name: repoDetails.name,
        githubOwner: repoDetails.owner.login,
        ownerType: repoDetails.owner.type.toLowerCase(),
        docsPath: docsPathArray,
        defaultBranch: repoDetails.default_branch,
      });
      await newRepository.save();
      return res.status(201).json({
        message: "Workspace reset and repository created",
        data: { newRepository },
      });
    }

    workspace.name = name;
    workspace.automationMode = automationMode;
    await workspace.save();

    repository.name = repoDetails.name;
    repository.githubOwner = repoDetails.owner.login;
    repository.ownerType = repoDetails.owner.type.toLowerCase();
    repository.docsPath = docsPathArray;
    repository.defaultBranch = defaultBranch;
    repository.githubRepoId = repoDetails.id;
    repository.installationId = installation._id;

    await repository.save();

    return res.status(200).json({ message: "Repository updated successfully" });
  } catch (error) {
    console.error("Manage Repository API error:", error);
    return res.status(500).json({ message: "Server error" });
  }
}
