import { AzureOpenAI } from "openai";

export const openai = new AzureOpenAI({
  apiKey: process.env.AZURE_OPENAI_API_KEY,
  endpoint: process.env.AZURE_OPENAI_ENDPOINT, // Don't include the path, just the base endpoint
  apiVersion: "2024-08-01-preview",
  deployment: process.env.AZURE_OPENAI_CHAT_DEPLOYMENT,
});