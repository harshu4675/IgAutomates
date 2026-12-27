import {
  useQuery,
  useMutation,
  useQueryClient,
  useInfiniteQuery,
} from "@tanstack/react-query";
import { instagramService } from "@/services/instagramService";
import { toast } from "@/store/useToastStore";
import { getErrorMessage } from "@/utils/apiError";

export function useInstagramAccounts() {
  return useQuery({
    queryKey: ["instagram-accounts"],
    queryFn: instagramService.getAccounts,
    select: (data) => data.data || [],
  });
}

export function useConnectInstagram() {
  return useMutation({
    mutationFn: instagramService.getAuthUrl,
    onSuccess: (data) => {
      if (data.data?.url) {
        toast.info("Redirecting to Instagram…", "You'll return here after authorizing.");
        window.location.href = data.data.url;
      } else {
        toast.error("Couldn't start connection", "No authorization URL was returned. Please try again.");
      }
    },
    onError: (error) =>
      toast.error("Couldn't start connection", getErrorMessage(error, "Failed to generate Instagram authorization URL.")),
  });
}

export function useDisconnectInstagram() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: instagramService.disconnect,
    onSuccess: (data) => {
      const deleted = data.data?.deletedCampaigns;
      toast.success(
        "Instagram account disconnected",
        deleted
          ? `Account removed along with ${deleted} campaign${deleted === 1 ? "" : "s"}.`
          : "The account and its campaigns have been removed.",
      );
      queryClient.invalidateQueries({ queryKey: ["instagram-accounts"] });
      queryClient.invalidateQueries({ queryKey: ["campaigns"] });
      queryClient.invalidateQueries({ queryKey: ["analytics-overview"] });
      queryClient.invalidateQueries({ queryKey: ["recent-activity"] });
    },
    onError: (error) =>
      toast.error(
        "Couldn't disconnect account",
        getErrorMessage(error, "Please try again."),
      ),
  });
}

export function useInstagramPosts(accountId) {
  return useInfiniteQuery({
    queryKey: ["instagram-posts", accountId],
    queryFn: ({ pageParam = null }) =>
      instagramService.getPosts(accountId, pageParam),
    getNextPageParam: (lastPage) =>
      lastPage.data?.paging?.cursors?.after || undefined,
    enabled: !!accountId,
    select: (data) => ({
      pages: data.pages,
      pageParams: data.pageParams,
      posts: data.pages.flatMap((page) => page.data?.posts || []),
    }),
  });
}
