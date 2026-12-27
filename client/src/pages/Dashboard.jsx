import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Helmet } from "react-helmet-async";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  HiOutlineRocketLaunch,
  HiOutlineChatBubbleLeftRight,
  HiOutlineBolt,
  HiOutlineExclamationCircle,
  HiOutlineCheckCircle,
  HiOutlineArrowRight,
  HiOutlinePaperAirplane,
  HiOutlineXMark,
} from "react-icons/hi2";
import AppLayout from "@/components/layout/AppLayout";
import InstagramConnectCard from "@/components/dashboard/InstagramConnectCard";
import InstagramAccountCard from "@/components/dashboard/InstagramAccountCard";
import StatCard from "@/components/analytics/StatCard";
import ActivityFeed from "@/components/analytics/ActivityFeed";
import Button from "@/components/common/Button";
import {
  AccountCardSkeleton,
  StatCardSkeleton,
} from "@/components/common/Skeleton";
import { ErrorState } from "@/components/common/StateViews";
import useAuthStore from "@/store/useAuthStore";
import { useInstagramAccounts } from "@/hooks/useInstagram";
import { useAnalyticsOverview } from "@/hooks/useAnalytics";
import { useCampaigns } from "@/hooks/useCampaigns";
import { getErrorMessage } from "@/utils/apiError";
import { staggerContainer, fadeInUp } from "@/animations/variants";

const IG_ERROR_MESSAGES = {
  no_business_account:
    "No Instagram Business account found. Convert your account to Business/Creator and link it to a Facebook Page, then try again.",
  no_code: "Authorization was cancelled.",
  no_user: "We couldn't verify your session. Please log in again and reconnect.",
  no_pages:
    "No Facebook Pages were returned. Make sure the Instagram account is linked to a Facebook Page you manage.",
  connection_failed:
    "Something went wrong while connecting. Please try again in a moment.",
};

export default function Dashboard() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  // OAuth redirects land here with ?ig_connected=true / ?ig_error=… in
  // the URL at mount time; capture the banner from that first render,
  // then clean the URL in the effect below.
  const [banner, setBanner] = useState(() => {
    const err = searchParams.get("ig_error");
    if (err) {
      return {
        type: "error",
        title: "Connection failed",
        text: IG_ERROR_MESSAGES[err] || IG_ERROR_MESSAGES.connection_failed,
      };
    }
    if (searchParams.get("ig_connected") === "true") {
      return {
        type: "success",
        text: "Instagram account connected successfully!",
      };
    }
    return null;
  });
  const handledParams = useRef(false);

  const {
    data: accounts,
    isLoading: accountsLoading,
    isFetching: accountsFetching,
    error: accountsError,
    refetch: refetchAccounts,
  } = useInstagramAccounts();
  const { data: campaigns } = useCampaigns();
  const { data: analytics } = useAnalyticsOverview({ days: 7 });

  // Handle the OAuth callback params exactly once, then clean the URL
  // so a refresh doesn't replay the banner/refetch.
  useEffect(() => {
    if (handledParams.current) return;
    if (!searchParams.has("ig_connected") && !searchParams.has("ig_error")) {
      return;
    }
    handledParams.current = true;
    if (searchParams.get("ig_connected") === "true") {
      refetchAccounts();
    }
    setSearchParams({}, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hasAccounts = !!(accounts && accounts.length > 0);
  const hasCampaigns = !!(campaigns && campaigns.length > 0);
  const activeCampaigns = campaigns?.filter((c) => c.isActive).length || 0;

  const stats = [
    {
      icon: HiOutlinePaperAirplane,
      label: "DMs sent (7d)",
      value: analytics?.totalDMs || 0,
      gradient: "from-primary-mid to-primary-dark",
    },
    {
      icon: HiOutlineChatBubbleLeftRight,
      label: "Comments (7d)",
      value: analytics?.totalComments || 0,
      gradient: "from-blue-500 to-blue-600",
    },
    {
      icon: HiOutlineBolt,
      label: "Active campaigns",
      value: activeCampaigns,
      gradient: "from-emerald-500 to-emerald-600",
    },
    {
      icon: HiOutlineRocketLaunch,
      label: "Total campaigns",
      value: campaigns?.length || 0,
      gradient: "from-primary-dark to-primary-darkest",
    },
  ];

  return (
    <>
      <Helmet>
        <title>Dashboard | IGAutomates</title>
      </Helmet>

      <AppLayout
        title={`Welcome, ${user?.name?.split(" ")[0] || "User"}`}
        subtitle={
          hasAccounts
            ? "Your automation overview"
            : "Connect your Instagram to get started"
        }
      >
        {banner && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`mb-6 flex items-start gap-3 rounded-2xl border p-4 ${
              banner.type === "success"
                ? "border-emerald-200 bg-emerald-50"
                : "border-red-200 bg-red-50"
            }`}
            role={banner.type === "error" ? "alert" : "status"}
          >
            {banner.type === "success" ? (
              <HiOutlineCheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            ) : (
              <HiOutlineExclamationCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            )}
            <div className="min-w-0 flex-1">
              {banner.title && (
                <p className="font-jakarta text-sm font-semibold text-red-800">
                  {banner.title}
                </p>
              )}
              <p
                className={`text-sm font-jakarta ${
                  banner.type === "success" ? "text-emerald-800" : "text-red-700"
                }`}
              >
                {banner.text}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setBanner(null)}
              aria-label="Dismiss"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-white/70"
            >
              <HiOutlineXMark className="h-4 w-4" />
            </button>
          </motion.div>
        )}

        {accountsLoading ? (
          <div>
            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <StatCardSkeleton key={i} />
              ))}
            </div>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              <AccountCardSkeleton />
              <AccountCardSkeleton />
              <AccountCardSkeleton />
            </div>
          </div>
        ) : accountsError ? (
          <ErrorState
            title="Couldn't load your accounts"
            message={getErrorMessage(
              accountsError,
              "We couldn't reach the server. Please try again.",
            )}
            onRetry={() => refetchAccounts()}
            isRetrying={accountsFetching}
          />
        ) : !hasAccounts ? (
          <motion.div variants={staggerContainer} initial="hidden" animate="visible">
            <motion.div variants={fadeInUp}>
              <InstagramConnectCard />
            </motion.div>
          </motion.div>
        ) : (
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="space-y-8"
          >
            <motion.div
              variants={fadeInUp}
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
            >
              {stats.map((stat) => (
                <StatCard key={stat.label} {...stat} />
              ))}
            </motion.div>

            <motion.div variants={fadeInUp}>
              <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 className="font-manrope text-lg font-bold text-primary-darkest">
                    Connected Accounts
                  </h2>
                  <p className="text-xs font-jakarta text-text-muted">
                    {accounts.length} account{accounts.length > 1 ? "s" : ""}{" "}
                    connected
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                {accounts.map((account) => (
                  <InstagramAccountCard key={account._id} account={account} />
                ))}
              </div>
            </motion.div>

            {hasCampaigns && (
              <motion.div variants={fadeInUp}>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-manrope text-lg font-bold text-primary-darkest">
                      Live Activity
                    </h2>
                    <p className="text-xs font-jakarta text-text-muted">
                      Real-time events from your automations
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="small"
                    icon={<HiOutlineArrowRight />}
                    onClick={() => navigate("/analytics")}
                  >
                    View All
                  </Button>
                </div>
                <ActivityFeed />
              </motion.div>
            )}

            <motion.div variants={fadeInUp}>
              <InstagramConnectCard compact />
            </motion.div>
          </motion.div>
        )}
      </AppLayout>
    </>
  );
}
