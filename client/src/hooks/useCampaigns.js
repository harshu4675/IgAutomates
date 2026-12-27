import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { campaignService } from "@/services/campaignService";
import { toast } from "@/store/useToastStore";
import { getErrorMessage } from "@/utils/apiError";

const invalidateCampaignQueries = (queryClient) => {
  queryClient.invalidateQueries({ queryKey: ["campaigns"] });
  queryClient.invalidateQueries({ queryKey: ["analytics-overview"] });
  queryClient.invalidateQueries({ queryKey: ["recent-activity"] });
};

export function useCampaigns() {
  return useQuery({
    queryKey: ["campaigns"],
    queryFn: campaignService.getAll,
    select: (data) => data.data || [],
  });
}

export function useCampaign(id) {
  return useQuery({
    queryKey: ["campaign", id],
    queryFn: () => campaignService.getById(id),
    enabled: !!id,
    select: (data) => data.data,
  });
}

export function useCreateCampaign() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: campaignService.create,
    onSuccess: () => {
      invalidateCampaignQueries(queryClient);
      toast.success("Campaign created", "Your automation is live. Comments matching your keyword will trigger a DM.");
    },
    onError: (error) =>
      toast.error("Couldn't create campaign", getErrorMessage(error, "Please review the form and try again.")),
  });
}

export function useUpdateCampaign() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }) => campaignService.update(id, data),
    onSuccess: () => {
      invalidateCampaignQueries(queryClient);
      toast.success("Campaign updated", "Your changes have been saved.");
    },
    onError: (error) =>
      toast.error("Couldn't update campaign", getErrorMessage(error, "Please try again.")),
  });
}

export function useDeleteCampaign() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: campaignService.delete,
    onSuccess: () => {
      invalidateCampaignQueries(queryClient);
      toast.success("Campaign deleted", "The campaign and its history have been removed.");
    },
    onError: (error) =>
      toast.error("Couldn't delete campaign", getErrorMessage(error, "Please try again.")),
  });
}

export function useToggleCampaign() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: campaignService.toggle,
    onSuccess: (data) => {
      invalidateCampaignQueries(queryClient);
      toast.success(
        data.data?.isActive ? "Campaign activated" : "Campaign paused",
        data.message || "",
      );
    },
    onError: (error) =>
      toast.error("Couldn't update campaign", getErrorMessage(error, "Please try again.")),
  });
}

export function useDuplicateCampaign() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: campaignService.duplicate,
    onSuccess: () => {
      invalidateCampaignQueries(queryClient);
      toast.success("Campaign duplicated", "A paused copy was created. Activate it when you're ready.");
    },
    onError: (error) =>
      toast.error("Couldn't duplicate campaign", getErrorMessage(error, "Please try again.")),
  });
}

export function useResetFollowerCache() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: campaignService.resetFollowers,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["campaigns"] });
      toast.success("Follower cache cleared", "Followers will need to verify again on their next comment.");
    },
    onError: (error) =>
      toast.error("Couldn't reset follower cache", getErrorMessage(error, "Please try again.")),
  });
}
