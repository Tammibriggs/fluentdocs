import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/pages/api/auth/[...nextauth]";
import dbConnect from "@/utils/dbConnect";
import User from "@/models/User";
import { encrypt } from "@/utils/encryption";
import { GoogleGenAI } from "@google/genai";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const session = await getServerSession(req, res, authOptions);

  if (!session) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  await dbConnect();

  if (req.method === "GET") {
    try {
      const user = await User.findById(session.user.id).select(
        "+llmSettings.apiKey"
      );
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      return res.status(200).json({
        scanCredits: user.scanCredits,
        llmSettings: {
          provider: user.llmSettings?.provider || "gemini",
          // Don't send the full API key back for security
          hasApiKey: !!user.llmSettings?.apiKey,
        },
      });
    } catch (error) {
      console.error("Error fetching user settings:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  } else if (req.method === "PATCH") {
    try {
      const { provider, apiKey } = req.body;

      if (provider !== "gemini") {
        return res
          .status(422)
          .json({ message: "Only Google Gemini is supported at this time." });
      }

      const updateData: Record<string, any> = {
        "llmSettings.provider": provider,
      };

      // Only update API key if provided (allows updating other settings without re-entering key)
      if (apiKey) {
        // Test the API key before saving
        try {
          const ai = new GoogleGenAI({ apiKey });
          await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: "Hi",
          });
        } catch (error: any) {
          // Check for rate limit (429)
          if (
            error.message?.includes("429") ||
            error.status === 429 ||
            error.message?.includes("503") ||
            error.status === 503
          ) {
            console.warn(
              "API Key validation rate limited or service is overloaded, proceeding with caution."
            );
          } else {
            // Extract message from SDK error if possible
            let errorMessage = error.message || "Invalid API Key";

            // The Google AI SDK often returns a JSON string in the message property
            if (
              typeof errorMessage === "string" &&
              errorMessage.trim().startsWith("{")
            ) {
              try {
                const parsed = JSON.parse(errorMessage);
                errorMessage = parsed.error?.message || errorMessage;
              } catch (e) {
                // If parsing fails, we'll use the original message
              }
            }

            return res.status(422).json({
              message: `API Key validation failed: ${errorMessage}`,
            });
          }
        }

        updateData["llmSettings.apiKey"] = encrypt(apiKey);
      }

      console.log(updateData);
      await User.findByIdAndUpdate(session.user.id, {
        $set: updateData,
      });

      return res.status(200).json({ message: "Settings updated successfully" });
    } catch (error) {
      console.error("Error updating user settings:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  } else {
    return res.status(405).json({ message: "Method not allowed" });
  }
}
