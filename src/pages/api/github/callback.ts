import { NextApiRequest, NextApiResponse } from "next";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const { installation_id, setup_action } = req.query;

  if (setup_action === "install" || setup_action === "update") {
    if (!installation_id) {
      return res.status(400).json({ message: "Missing installation_id" });
    }
    const onboardingUrl = `/dashboard?installation_id=${installation_id}`;
    return res.redirect(onboardingUrl);
  }

  // Only handle GET requests for redirect logic
  return res.status(404).json({ message: "Not found" });
}
