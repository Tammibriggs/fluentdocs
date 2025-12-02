import { App } from "@octokit/app";
import { Octokit } from "@octokit/rest";
import { createAppAuth } from "@octokit/auth-app";

let octokitApp: App | null = null;

export function getOctokitApp(): App {
  if (!octokitApp) {
    if (!process.env.GITHUB_APP_ID || !process.env.GITHUB_PRIVATE_KEY) {
      throw new Error(
        "GitHub App credentials are not set in environment variables."
      );
    }
    octokitApp = new App({
      appId: process.env.GITHUB_APP_ID,
      privateKey: process.env.GITHUB_PRIVATE_KEY,
    });
  }
  return octokitApp;
}

export async function getInstallationOctokitRest(
  installationId: number
): Promise<Octokit> {
  if (!process.env.GITHUB_APP_ID || !process.env.GITHUB_PRIVATE_KEY) {
    throw new Error(
      "GitHub App credentials are not set in environment variables."
    );
  }

  const octokit = new Octokit({
    authStrategy: createAppAuth,
    auth: {
      appId: process.env.GITHUB_APP_ID,
      privateKey: process.env.GITHUB_PRIVATE_KEY,
      installationId,
    },
  });
  return octokit;
}
