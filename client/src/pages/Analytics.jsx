import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Helmet } from "react-helmet-async";
import {
  HiOutlineChatBubbleLeftRight,
  HiOutlinePaperAirplane,
  HiOutlineRocketLaunch,
  HiOutlineChartBarSquare,
  HiOutlineArrowDownTray,
} from "react-icons/hi2";
import AppLayout from "@/components/layout/AppLayout";
import StatCard from "@/components/analytics/StatCard";
import MultiLineChart from "@/components/analytics/MultiLineChart";
import HourlyChart from "@/components/analytics/HourlyChart";
import ActivityFeed from "@/components/analytics/ActivityFeed";
import TopCampaigns from "@/components/analytics/TopCampaigns";
import DateRangePicker from "@/components/common/DateRangePicker";
import Button from "@/components/common/Button";
import { StatCardSkeleton, Skeleton } from "@/components/common/Skeleton";
import { ErrorState } from "@/components/common/StateViews";
import {
  useAnalyticsOverview,
  useHourlyDistribution,
  useFunnel,
} from "@/hooks/useAnalytics";
import { analyticsService } from "@/services/analyticsService";
import { toast } from "@/store/useToastStore";
import { getErrorMessage } from "@/utils/apiError";
import { staggerContainer, fadeInUp } from "@/animations/variants";

const defaultRange = () => {
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - 30);
  return {
    label: "Last 30 days",
    days: 30,
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString(),
  };
};

const chartSeries = [
  { key: "commentsReceived", label: "Comments", color: "#3B82F6" },
  { key: "keywordsMatched", label: "Matches", color: "#F59E0B" },
  { key: "dmsSent", label: "DMs Sent", color: "#10B981" },
  { key: "publicReplies", label: "Public Replies", color: "#8B5CF6" },
];

export default function Analytics() {
  const [dateRange, setDateRange] = useState(defaultRange());
  const [isExporting, setIsExporting] = useState(false);

  const params = useMemo(() => {
    if (dateRange?.startDate && dateRange?.endDate) {
      return {
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
      };
    }
    return { days: dateRange?.days || 30 };
  }, [dateRange]);

  const {
    data: overview,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useAnalyticsOverview(params);
  const { data: hourlyData } = useHourlyDistribution(params);
  const { data: funnelData } = useFunnel(params);

  const handleExport = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const response = await analyticsService.exportCSV(params);
      // axiosInstance passes blob responses through untouched, so
      // response.data is the CSV Blob here.
      const blob =
        response instanceof Blob
          ? response
          : new Blob([response.data], { type: "text/csv;charset=utf-8" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `igautomates-analytics-${new Date()
        .toISOString()
        .split("T")[0]}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success("Export complete", "Your analytics CSV has been downloaded.");
    } catch (err) {
      toast.error(
        "Export failed",
        getErrorMessage(err, "Please try again."),
      );
    } finally {
      setIsExporting(false);
    }
  };

  const stats = [
    {
      icon: HiOutlineChatBubbleLeftRight,
      label: "Comments",
      value: overview?.totalComments || 0,
      gradient: "from-blue-500 to-blue-600",
    },
    {
      icon: HiOutlinePaperAirplane,
      label: "DMs Sent",
      value: overview?.totalDMs || 0,
      gradient: "from-primary-mid to-primary-dark",
    },
    {
      icon: HiOutlineRocketLaunch,
      label: "Active",
      value: overview?.activeCampaigns || 0,
      gradient: "from-primary-light to-primary-mid",
    },
    {
      icon: HiOutlineChartBarSquare,
      label: "Total",
      value: overview?.totalCampaigns || 0,
      gradient: "from-primary-dark to-primary-darkest",
    },
  ];

  const funnelMax = funnelData?.length
    ? Math.max(...funnelData.map((f) => f.value), 1)
    : 1;

  return (
    <>
      <Helmet>
        <title>Analytics | IGAutomates</title>
      </Helmet>

      <AppLayout
        title="Analytics"
        subtitle="Real-time performance of your automations"
      >
        <motion.div variants={staggerContainer} initial="hidden" animate="visible">
          <motion.div
            variants={fadeInUp}
            className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"
          >
            <div>
              <h2 className="font-manrope text-lg font-bold text-primary-darkest">
                Overview
              </h2>
              <p className="text-xs font-jakarta text-text-muted">
                {dateRange?.label || "Custom range"}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <DateRangePicker value={dateRange} onChange={setDateRange} />
              <Button
                variant="secondary"
                size="small"
                onClick={handleExport}
                loading={isExporting}
                disabled={isExporting}
                icon={<HiOutlineArrowDownTray />}
                iconPosition="left"
                className="min-h-11"
              >
                Export CSV
              </Button>
            </div>
          </motion.div>

          {error ? (
            <ErrorState
              message={getErrorMessage(
                error,
                "We couldn't load your analytics. Please try again.",
              )}
              onRetry={() => refetch()}
              isRetrying={isFetching}
            />
          ) : (
            <>
              <motion.div
                variants={fadeInUp}
                className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
              >
                {isLoading
                  ? Array.from({ length: 4 }).map((_, i) => (
                      <StatCardSkeleton key={i} />
                    ))
                  : stats.map((stat) => (
                      <StatCard key={stat.label} {...stat} />
                    ))}
              </motion.div>

              {isLoading ? (
                <div className="mb-6 rounded-2xl border border-border-light bg-white p-5 shadow-card">
                  <Skeleton className="mb-4 h-4 w-40" />
                  <Skeleton className="h-64 w-full" />
                </div>
              ) : (
                <>
                  {funnelData && funnelData.length > 0 && (
                    <motion.div
                      variants={fadeInUp}
                      className="mb-6 rounded-2xl border border-border-light bg-white p-5 shadow-card"
                    >
                      <h3 className="mb-4 font-manrope text-sm font-bold text-primary-darkest">
                        Conversion Funnel
                      </h3>
                      <div className="space-y-3">
                        {funnelData.map((stage, i) => {
                          const width = (stage.value / funnelMax) * 100;
                          const prevValue =
                            i > 0 ? funnelData[i - 1].value : stage.value;
                          const dropoff =
                            prevValue > 0
                              ? Math.round((stage.value / prevValue) * 100)
                              : 0;
                          return (
                            <div key={stage.label}>
                              <div className="mb-1.5 flex items-center justify-between gap-3">
                                <span className="truncate text-xs font-jakarta font-semibold text-primary-darkest">
                                  {stage.label}
                                </span>
                                <div className="flex shrink-0 items-center gap-2">
                                  <span className="font-manrope text-sm font-bold text-primary-darkest">
                                    {stage.value.toLocaleString()}
                                  </span>
                                  {i > 0 && (
                                    <span className="text-[10px] font-jakarta text-text-muted">
                                      ({dropoff}% of prev)
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="h-6 overflow-hidden rounded-lg bg-surface-cream">
                                <motion.div
                                  initial={{ width: 0 }}
                                  animate={{ width: `${width}%` }}
                                  transition={{
                                    duration: 0.8,
                                    delay: i * 0.15,
                                    ease: [0.22, 1, 0.36, 1],
                                  }}
                                  className="h-full rounded-lg"
                                  style={{ backgroundColor: stage.color }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}

                  <motion.div
                    variants={fadeInUp}
                    className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-3"
                  >
                    <div className="rounded-2xl border border-border-light bg-white p-5 shadow-card lg:col-span-2">
                      <div className="mb-4">
                        <h3 className="font-manrope text-sm font-bold text-primary-darkest">
                          Activity Timeline
                        </h3>
                        <p className="text-[10px] font-jakarta text-text-muted">
                          Daily events over the selected period
                        </p>
                      </div>
                      <MultiLineChart
                        data={overview?.dailyStats || []}
                        series={chartSeries}
                        height={280}
                      />
                    </div>

                    <TopCampaigns campaigns={overview?.topCampaigns || []} />
                  </motion.div>

                  {overview?.topKeywords && overview.topKeywords.length > 0 && (
                    <motion.div
                      variants={fadeInUp}
                      className="mb-6 rounded-2xl border border-border-light bg-white p-5 shadow-card"
                    >
                      <h3 className="mb-4 font-manrope text-sm font-bold text-primary-darkest">
                        Top Performing Keywords
                      </h3>
                      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
                        {overview.topKeywords.slice(0, 10).map((kw) => (
                          <div
                            key={kw.keyword}
                            className="rounded-xl border border-border-light bg-surface-cream p-3"
                          >
                            <p className="truncate text-xs font-jakarta font-bold text-primary-darkest">
                              {kw.keyword}
                            </p>
                            <p className="font-manrope text-lg font-bold text-primary-dark">
                              {kw.count}
                            </p>
                            <p className="text-[10px] font-jakarta text-text-muted">
                              matches
                            </p>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}

                  <motion.div
                    variants={fadeInUp}
                    className="grid grid-cols-1 gap-6 lg:grid-cols-3"
                  >
                    <div className="rounded-2xl border border-border-light bg-white p-5 shadow-card lg:col-span-1">
                      <div className="mb-4">
                        <h3 className="font-manrope text-sm font-bold text-primary-darkest">
                          Hourly Distribution
                        </h3>
                        <p className="text-[10px] font-jakarta text-text-muted">
                          When DMs are sent
                        </p>
                      </div>
                      <HourlyChart data={hourlyData || []} />
                    </div>

                    <div className="min-w-0 lg:col-span-2">
                      <ActivityFeed />
                    </div>
                  </motion.div>
                </>
              )}
            </>
          )}
        </motion.div>
      </AppLayout>
    </>
  );
}
