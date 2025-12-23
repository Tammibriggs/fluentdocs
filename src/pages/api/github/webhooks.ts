import { NextApiRequest, NextApiResponse } from "next";
import { Webhooks, EmitterWebhookEvent } from "@octokit/webhooks";
import { Client } from "@upstash/qstash";
import dbConnect from "../../../utils/dbConnect";
import Installation from "../../../models/Installation";
import Repository from "@/models/Repository";
import Workspace from "@/models/Workspace";
import ChangeEvent from "@/models/ChangeEvent";
import User from "@/models/User";

// Initialize QStash client
const qstashClient = new Client({
  token: process.env.QSTASH_TOKEN || "",
});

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

/**
 * Tracks file history across commits to determine final state
 * Returns final state of files after processing all commits
 */
function trackFileHistory(
  commitsInfo: Array<{
    sha: string;
    message: string;
    added: string[];
    modified: string[];
    removed: string[];
  }>
) {
  const fileStates = new Map<
    string,
    {
      initialAction: "added" | "modified" | "removed";
      wasRemoved: boolean;
    }
  >();

  // Process commits in order to track file history
  for (const commit of commitsInfo) {
    for (const file of commit.added) {
      if (!fileStates.has(file)) {
        fileStates.set(file, {
          initialAction: "added",
          wasRemoved: false,
        });
      } else {
        // File is being added back after being removed
        const state = fileStates.get(file)!;
        state.wasRemoved = false;
      }
    }

    for (const file of commit.modified) {
      if (!fileStates.has(file)) {
        fileStates.set(file, {
          initialAction: "modified",
          wasRemoved: false,
        });
      }
    }

    for (const file of commit.removed) {
      const state = fileStates.get(file);
      if (state) {
        state.wasRemoved = true;
      } else {
        // File was removed without being added/modified in this push
        fileStates.set(file, {
          initialAction: "removed",
          wasRemoved: true,
        });
      }
    }
  }

  // Determine final state of each file
  const filesAdded: string[] = [];
  const filesModified: string[] = [];
  const filesRemoved: string[] = [];

  for (const [file, state] of fileStates) {
    // Skip files that were added then removed
    if (state.initialAction === "added" && state.wasRemoved) {
      continue;
    }

    if (state.wasRemoved) {
      filesRemoved.push(file);
    } else if (state.initialAction === "added") {
      filesAdded.push(file);
    } else {
      filesModified.push(file);
    }
  }

  return {
    filesAdded,
    filesModified,
    filesRemoved,
  };
}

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
          // Mark all repositories for this installation as deleted
          await Repository.updateMany(
            {
              installationId: (
                await Installation.findOne({
                  githubInstallationId: installation.id,
                })
              )?._id,
            },
            { status: "deleted" }
          );
          // // Then delete the installation
          // await Installation.findOneAndDelete({
          //   githubInstallationId: installation.id,
          // });
          console.log(
            `GitHub App uninstalled. Marked all repositories for installation ${installation.id} as deleted.`
          );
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
        } else if (payload.action === "removed") {
          const { installation, repositories_removed } = payload;
          // Mark removed repositories as deleted
          await Repository.updateMany(
            {
              githubRepoId: {
                $in: repositories_removed.map((repo: any) => repo.id),
              },
            },
            { status: "deleted" }
          );
          // Remove from installation's githubRepoIds
          await Installation.findOneAndUpdate(
            { githubInstallationId: installation.id },
            {
              $pull: {
                githubRepoIds: {
                  $in: repositories_removed.map((repo: any) => repo.id),
                },
              },
            }
          );
          console.log(
            `Repositories removed from GitHub App installation ${installation.id}. Marked as deleted.`
          );
        }
        break;

      case "repository":
        if (payload.action === "deleted") {
          const { repository, sender } = payload;
          const user = await User.findOne({ githubId: sender.id });

          if (user) {
            const repo = await Repository.findOneAndUpdate(
              {
                userId: user._id,
                githubRepoId: repository.id,
              },
              { status: "deleted" }
            );

            if (repo) {
              console.log(
                `Repository ${repository.full_name} deleted on GitHub. Marked as deleted in database.`
              );
            }
          }
        } else if (payload.action === "renamed") {
          const { repository, sender, changes } = payload;
          const user = await User.findOne({ githubId: sender.id });

          if (user) {
            const repo = await Repository.findOneAndUpdate(
              {
                userId: user._id,
                githubRepoId: repository.id,
              },
              {
                name: repository.name,
                githubOwner: repository.owner.login,
              }
            );

            if (repo) {
              console.log(
                `Repository renamed: ${changes.repository.name.from} -> ${repository.name}`
              );
            }
          }
        }
        break;

      case "push":
        const { repository, sender, ref, commits } = payload;
        console.time("webhook");
        const user = await User.findOne({ githubId: sender.id });
        const repo = await Repository.findOne({
          userId: user?._id,
          githubRepoId: repository.id,
        });

        if (user && repo && repo.status === "active") {
          // Extract branch name from ref (e.g., "refs/heads/main" -> "main")
          const pushedBranch = ref?.replace("refs/heads/", "");

          if (pushedBranch === repo.defaultBranch) {
            // Collect commit information with per-commit files
            const commitsInfo: Array<{
              sha: string;
              message: string;
              added: string[];
              modified: string[];
              removed: string[];
            }> = [];

            for (const commit of commits || []) {
              commitsInfo.push({
                sha: commit.id,
                message: commit.message,
                added: commit.added || [],
                modified: commit.modified || [],
                removed: commit.removed || [],
              });
            }

            // Track file history to determine final state
            const { filesAdded, filesModified, filesRemoved } =
              trackFileHistory(commitsInfo);

            // Skip if no files changed after tracking history
            if (
              filesAdded.length === 0 &&
              filesModified.length === 0 &&
              filesRemoved.length === 0
            ) {
              console.log(
                `Push event received for ${repository.full_name} but no net file changes after tracking history. Ignoring.`
              );
              break;
            }

            // Fetch workspace to get automationMode
            const workspace = await Workspace.findById(repo.workspaceId);
            if (!workspace) {
              console.error(
                `Workspace not found for repository ${repository.full_name}`
              );
              break;
            }

            // Determine change event type based on file changes
            const allChangedFiles = [
              ...filesAdded,
              ...filesModified,
              ...filesRemoved,
            ];
            const docFiles = allChangedFiles.filter((file) =>
              repo.docsPath?.some(
                (docPath: string) =>
                  file.startsWith(docPath) || file === docPath
              )
            );
            const codeFiles = allChangedFiles.filter(
              (file) =>
                !repo.docsPath?.some(
                  (docPath: string) =>
                    file.startsWith(docPath) || file === docPath
                )
            );

            let changeEventType: "doc-only" | "code-only" | "mixed";
            if (docFiles.length > 0 && codeFiles.length === 0) {
              changeEventType = "doc-only";
            } else if (codeFiles.length > 0 && docFiles.length === 0) {
              changeEventType = "code-only";
            } else {
              changeEventType = "mixed";
            }

            // Create ChangeEvent document with pending status
            const changeEvent = new ChangeEvent({
              workspaceId: repo.workspaceId,
              repoId: repo._id,
              branch: pushedBranch,
              commits: commitsInfo,
              status: "pending",
              automationMode: workspace.automationMode,
              type: changeEventType,
            });
            await changeEvent.save();

            console.log(
              `Created ChangeEvent ${changeEvent._id} for ${repository.full_name} with net changes: ${filesAdded.length} added, ${filesModified.length} modified, ${filesRemoved.length} removed (type: ${changeEventType})`
            );

            // Push to QStash for processing by the external agent
            try {
              const agentUrl = process.env.FLUENTDOCS_AGENT_URL;
              if (!agentUrl) {
                throw new Error(
                  "FLUENTDOCS_AGENT_URL environment variable is not set"
                );
              }

              await qstashClient.publishJSON({
                url: `${agentUrl}/process-change-event`,
                body: {
                  changeEventId: changeEvent._id.toString(),
                },
                retries: 2,
              });

              console.timeEnd("webhook");

              console.log(
                `Queued ChangeEvent ${changeEvent._id} for processing via QStash`
              );
            } catch (qstashError) {
              console.error(
                `Failed to queue ChangeEvent ${changeEvent._id} to QStash:`,
                qstashError
              );
              // Update status to failed if we couldn't queue it
              await ChangeEvent.findByIdAndUpdate(changeEvent._id, {
                status: "failed",
              });
            }
          } else {
            console.log(
              `Push event received for configured repository: ${repository.full_name} on non-default branch '${pushedBranch}'. Ignoring.`
            );
          }
        } else {
          console.log(
            `Push event received for ${
              repo && repo.status !== "active" ? "a deleted" : "an unconfigured"
            } repository: ${repository.full_name}. Ignoring.`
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
