import axiosInstance from "@/api/axiosInstance";
import { API_ENDPOINTS } from "@/api/endpoints";

/**
 * Client service for the server's webhook test endpoint
 * (POST /api/webhook/test). This file was missing, which broke the
 * Campaigns chunk at build/runtime because CampaignCard imports
 * TestCampaignModal which imports this service.
 */
export const webhookService = {
  testCampaign: async ({ campaignId, username, commentText }) => {
    const response = await axiosInstance.post(
      API_ENDPOINTS.WEBHOOK.TEST,
      { campaignId, username, commentText },
    );
    return response;
  },
};

export default webhookService;
