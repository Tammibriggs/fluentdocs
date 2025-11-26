import * as yup from "yup";

export const onboardingSchema = yup.object({
  workspaceName: yup.string().required("Workspace name is required"),
  githubRepoId: yup.string().required("Repository is required"),
  docsPath: yup
    .string()
    .required("At least one documentation source is required"),
  automationMode: yup
    .string()
    .oneOf(["suggest", "passive"], "Invalid automation mode")
    .required("Automation mode is required"),
  installationId: yup.string().required("Installation ID is required"),
});
