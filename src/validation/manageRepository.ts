import * as yup from "yup";

export const manageRepositorySchema = yup.object({
  workspaceId: yup.string().required("Workspace ID is required"),
  name: yup.string().required("Workspace name is required"),
  githubRepoName: yup.string().required("Repository name is required"),
  docsPath: yup
    .string()
    .required("At least one documentation source is required"),
  automationMode: yup
    .string()
    .oneOf(["pull-request", "suggest-only"], "Invalid automation mode")
    .required("Automation mode is required"),
  installationId: yup.string().required("Installation ID is required"),
});
