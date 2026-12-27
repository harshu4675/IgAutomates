import { useState, useMemo, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Helmet } from "react-helmet-async";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  HiOutlinePlus,
  HiOutlineRocketLaunch,
  HiOutlineMagnifyingGlass,
  HiOutlineExclamationTriangle,
} from "react-icons/hi2";
import AppLayout from "@/components/layout/AppLayout";
import CampaignCard from "@/components/campaigns/CampaignCard";
import CampaignWizard from "@/components/campaigns/CampaignWizard";
import Button from "@/components/common/Button";
import { CampaignCardSkeleton } from "@/components/common/Skeleton";
import { ErrorState, EmptyState } from "@/components/common/StateViews";
import { useCampaigns } from "@/hooks/useCampaigns";
import { useInstagramAccounts } from "@/hooks/useInstagram";
import { useDebounce } from "@/hooks/useDebounce";
import { getErrorMessage } from "@/utils/apiError";
import { staggerContainer, fadeInUp } from "@/animations/variants";

export default function Campaigns() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardAccountId, setWizardAccountId] = useState(null);
  const [editingCampaign, setEditingCampaign] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const debouncedSearch = useDebounce(searchQuery, 300);
  const wizardOpenedFromParam = useRef(false);

  const {
    data: campaigns,
    isLoading: campaignsLoading,
    isFetching: campaignsFetching,
    error: campaignsError,
    refetch: refetchCampaigns,
  } = useCampaigns();
  const {
    data: accounts,
    isLoading: accountsLoading,
    error: accountsError,
    refetch: refetchAccounts,
  } = useInstagramAccounts();

  // "Create Campaign" from a Dashboard account card passes the account
  // via router state and/or ?accountId=…&create=1. Open the wizard once.
  useEffect(() => {
    if (wizardOpenedFromParam.current) return;
    const accountId =
      location.state?.accountId || searchParams.get("accountId");
    const wantsCreate =
      Boolean(location.state?.accountId) || searchParams.get("create") === "1";

    if (accountId && wantsCreate) {
      wizardOpenedFromParam.current = true;
      setWizardAccountId(accountId);
      setEditingCampaign(null);
      setWizardOpen(true);
      // Clean the URL/state so a refresh doesn't reopen the wizard.
      setSearchParams({}, { replace: true });
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location, searchParams, navigate, setSearchParams]);

  const filteredCampaigns = useMemo(() => {
    if (!campaigns) return [];
    const q = debouncedSearch.toLowerCase().trim();
    return campaigns.filter((c) => {
      const nameMatch = c.name?.toLowerCase().includes(q);
      const singleKeywordMatch = c.keyword?.toLowerCase().includes(q);
      const keywordsMatch =
        Array.isArray(c.keywords) &&
        c.keywords.some((k) => String(k).toLowerCase().includes(q));
      const matchTypeMatch = c.matchType?.toLowerCase().includes(q);

      const matchesSearch =
        !q ||
        nameMatch ||
        singleKeywordMatch ||
        keywordsMatch ||
        matchTypeMatch;

      const matchesFilter =
        filterStatus === "all" ||
        (filterStatus === "active" && c.isActive) ||
        (filterStatus === "paused" && !c.isActive);

      return matchesSearch && matchesFilter;
    });
  }, [campaigns, debouncedSearch, filterStatus]);

  const statusCounts = useMemo(() => {
    if (!campaigns) return { all: 0, active: 0, paused: 0 };
    return {
      all: campaigns.length,
      active: campaigns.filter((c) => c.isActive).length,
      paused: campaigns.filter((c) => !c.isActive).length,
    };
  }, [campaigns]);

  const hasAccounts = !!(accounts && accounts.length > 0);
  const isInitialLoading = campaignsLoading || accountsLoading;

  const openWizard = () => {
    setWizardAccountId(null);
    setEditingCampaign(null);
    setWizardOpen(true);
  };

  const openEditor = (campaign) => {
    setEditingCampaign(campaign);
    setWizardAccountId(null);
    setWizardOpen(true);
  };

  const closeWizard = () => {
    setWizardOpen(false);
    setWizardAccountId(null);
    setEditingCampaign(null);
  };

  const clearFilters = () => {
    setSearchQuery("");
    setFilterStatus("all");
  };

  return (
    <>
      <Helmet>
        <title>Campaigns | IGAutomates</title>
      </Helmet>

      <AppLayout
        title="Campaigns"
        subtitle={
          campaigns ? `${campaigns.length} total campaign${campaigns.length === 1 ? "" : "s"}` : ""
        }
        actionLabel={hasAccounts ? "New Campaign" : null}
        actionIcon={<HiOutlinePlus />}
        onAction={hasAccounts ? openWizard : null}
      >
        {isInitialLoading ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <CampaignCardSkeleton key={i} />
            ))}
          </div>
        ) : campaignsError || accountsError ? (
          <ErrorState
            message={getErrorMessage(
              campaignsError || accountsError,
              "We couldn't load your campaigns. Please try again.",
            )}
            onRetry={() => {
              refetchCampaigns();
              refetchAccounts();
            }}
            isRetrying={campaignsFetching}
          />
        ) : !hasAccounts ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 flex flex-col gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-6 sm:flex-row sm:items-start"
          >
            <HiOutlineExclamationTriangle className="h-6 w-6 shrink-0 text-amber-600" />
            <div className="min-w-0 flex-1">
              <h3 className="mb-1 font-manrope text-sm font-bold text-amber-900">
                Connect Instagram First
              </h3>
              <p className="mb-3 text-xs font-jakarta text-amber-800">
                You need to connect an Instagram Business account before
                creating campaigns.
              </p>
              <Button
                variant="primary"
                size="small"
                className="min-h-11"
                onClick={() => navigate("/dashboard")}
              >
                Go to Dashboard
              </Button>
            </div>
          </motion.div>
        ) : (
          <motion.div variants={staggerContainer} initial="hidden" animate="visible">
            {campaigns && campaigns.length > 0 && (
              <motion.div
                variants={fadeInUp}
                className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between"
              >
                <div className="flex items-center gap-1 self-start overflow-x-auto rounded-xl border border-border-light bg-white p-1">
                  {["all", "active", "paused"].map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setFilterStatus(status)}
                      aria-pressed={filterStatus === status}
                      className={`min-h-11 whitespace-nowrap rounded-lg px-4 py-2 text-xs font-jakarta font-semibold capitalize transition-all sm:min-h-0 sm:py-2 ${
                        filterStatus === status
                          ? "bg-gradient-cta text-white shadow-button"
                          : "text-text-muted hover:bg-surface-cream hover:text-primary-darkest"
                      }`}
                    >
                      {status} ({statusCounts[status]})
                    </button>
                  ))}
                </div>

                <div className="relative w-full md:w-80">
                  <HiOutlineMagnifyingGlass className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by name, keyword or type…"
                    aria-label="Search campaigns"
                    className="min-h-11 w-full rounded-xl border border-border-light bg-white py-2.5 pl-10 pr-4 text-sm font-jakarta text-primary-darkest placeholder:text-text-muted/40 transition-all focus:border-primary-mid focus:outline-none focus:ring-2 focus:ring-primary-mid/20"
                  />
                </div>
              </motion.div>
            )}

            {campaigns && campaigns.length === 0 && (
              <motion.div variants={fadeInUp}>
                <EmptyState
                  icon={HiOutlineRocketLaunch}
                  title="No campaigns yet"
                  message="Create your first automation campaign to start sending DMs when users comment on your posts."
                  actionLabel="Create Campaign"
                  onAction={openWizard}
                />
              </motion.div>
            )}

            {filteredCampaigns.length > 0 && (
              <motion.div
                variants={fadeInUp}
                className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3"
              >
                <AnimatePresence>
                  {filteredCampaigns.map((campaign) => (
                    <CampaignCard
                      key={campaign._id}
                      campaign={campaign}
                      onEdit={openEditor}
                    />
                  ))}
                </AnimatePresence>
              </motion.div>
            )}

            {campaigns &&
              campaigns.length > 0 &&
              filteredCampaigns.length === 0 && (
                <motion.div variants={fadeInUp} className="py-12 text-center">
                  <p className="mb-4 text-sm font-jakarta text-text-muted">
                    No campaigns match your filters
                  </p>
                  <Button variant="secondary" size="small" onClick={clearFilters} className="min-h-11">
                    Clear filters
                  </Button>
                </motion.div>
              )}
          </motion.div>
        )}
      </AppLayout>

      <CampaignWizard
        isOpen={wizardOpen}
        onClose={closeWizard}
        defaultAccountId={wizardAccountId}
        campaignToEdit={editingCampaign}
      />
    </>
  );
}
