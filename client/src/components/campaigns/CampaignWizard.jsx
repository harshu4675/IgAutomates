import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  HiOutlineXMark,
  HiOutlineArrowLeft,
  HiOutlineArrowRight,
  HiOutlineCheck,
} from "react-icons/hi2";
import AccountSelector from "./AccountSelector";
import PostSelector from "./PostSelector";
import AutomationSetup from "./AutomationSetup";
import Button from "@/components/common/Button";
import { useInstagramAccounts } from "@/hooks/useInstagram";
import { useCreateCampaign, useUpdateCampaign } from "@/hooks/useCampaigns";
import { getErrorMessage } from "@/utils/apiError";

const steps = [
  { id: 1, label: "Account" },
  { id: 2, label: "Post" },
  { id: 3, label: "Setup" },
];

const FOLLOW_FLOW_DEFAULTS = {
  enabled: false,
  profileUrl: "",
  followerMessage: "Thanks for commenting! Here is your resource:",
  nonFollowerMessage:
    "Hey! Please follow us to get the resource. Tap the button below:",
  followButtonText: "Follow Us",
  afterFollowMessage: "Awesome! Thanks for following. Here is your resource:",
  retryMessage:
    "Still not following? Tap the button and follow us to unlock the resource!",
  maxRetries: 3,
};

const SHARE_TRIGGER_DEFAULTS = {
  enabled: false,
  triggerOnDMShare: true,
  triggerOnStoryMention: true,
  shareMessage: "Thanks for sharing our post! Here is your special resource:",
};

function buildAutomationPayload(formData) {
  const matchType = formData.matchType || "contains";
  const isAny = matchType === "any";

  const keywordsList = Array.isArray(formData.keywords)
    ? formData.keywords
        .map((k) => String(k).toLowerCase().trim())
        .filter(Boolean)
    : [];

  const payload = {
    name: formData.name,
    keywords: isAny ? [] : keywordsList,
    keyword: isAny ? "" : keywordsList[0] || "",
    matchType,
    dmMessage: formData.dmMessage,
    dmLink: formData.dmLink || "",
    linkDeliveryMode: formData.linkDeliveryMode || "no_https",
    dmTemplates: Array.isArray(formData.dmTemplates)
      ? formData.dmTemplates
      : [],
    templateRotation: formData.templateRotation || "random",
    requireFollow: Boolean(formData.requireFollow),
    followMessage: formData.followMessage || undefined,
    publicReply: {
      enabled: Boolean(formData.publicReply?.enabled),
      message: formData.publicReply?.message || "Check your DMs!",
    },
    dmDelay: formData.dmDelay || "short",
  };

  // Always send followFlow/shareTrigger objects when present in the
  // form so edits can explicitly disable them again.
  if (formData.followFlow) {
    payload.followFlow = {
      enabled: Boolean(formData.followFlow.enabled),
      profileUrl: formData.followFlow.profileUrl || "",
      followerMessage:
        formData.followFlow.followerMessage ||
        FOLLOW_FLOW_DEFAULTS.followerMessage,
      nonFollowerMessage:
        formData.followFlow.nonFollowerMessage ||
        FOLLOW_FLOW_DEFAULTS.nonFollowerMessage,
      followButtonText:
        formData.followFlow.followButtonText || FOLLOW_FLOW_DEFAULTS.followButtonText,
      afterFollowMessage:
        formData.followFlow.afterFollowMessage ||
        FOLLOW_FLOW_DEFAULTS.afterFollowMessage,
      retryMessage:
        formData.followFlow.retryMessage || FOLLOW_FLOW_DEFAULTS.retryMessage,
      maxRetries: Number(formData.followFlow.maxRetries) || 3,
    };
  }

  if (formData.shareTrigger) {
    payload.shareTrigger = {
      enabled: Boolean(formData.shareTrigger.enabled),
      triggerOnDMShare:
        formData.shareTrigger.triggerOnDMShare === undefined
          ? true
          : Boolean(formData.shareTrigger.triggerOnDMShare),
      triggerOnStoryMention:
        formData.shareTrigger.triggerOnStoryMention === undefined
          ? true
          : Boolean(formData.shareTrigger.triggerOnStoryMention),
      shareMessage:
        formData.shareTrigger.shareMessage || SHARE_TRIGGER_DEFAULTS.shareMessage,
    };
  }

  if (formData.rateLimits) {
    payload.rateLimits = {
      enabled: Boolean(formData.rateLimits.enabled),
      maxPerHour: Number(formData.rateLimits.maxPerHour) || 40,
      maxPerDay: Number(formData.rateLimits.maxPerDay) || 200,
    };
  }

  if (formData.schedule) {
    payload.schedule = {
      enabled: Boolean(formData.schedule.enabled),
      startDate: formData.schedule.startDate || null,
      endDate: formData.schedule.endDate || null,
      activeHoursStart: formData.schedule.activeHoursStart || "00:00",
      activeHoursEnd: formData.schedule.activeHoursEnd || "23:59",
      activeDays:
        Array.isArray(formData.schedule.activeDays) &&
        formData.schedule.activeDays.length > 0
          ? formData.schedule.activeDays
          : [0, 1, 2, 3, 4, 5, 6],
      timezone: formData.schedule.timezone || "UTC",
    };
  }

  return { payload, keywordsList, isAny };
}

function validateAutomationForm(formData) {
  const matchType = formData.matchType || "contains";
  const keywordsList = Array.isArray(formData.keywords)
    ? formData.keywords.map((k) => String(k).trim()).filter(Boolean)
    : [];
  if (matchType !== "any" && keywordsList.length === 0) {
    return "Please add at least one keyword (or choose “Any comment”).";
  }
  if (formData.followFlow?.enabled && !formData.followFlow?.profileUrl) {
    return "Instagram profile URL is required when Follow Flow is enabled";
  }
  return "";
}

export default function CampaignWizard({
  isOpen,
  onClose,
  defaultAccountId,
  campaignToEdit = null,
}) {
  const isEditing = Boolean(campaignToEdit);
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedAccountId, setSelectedAccountId] = useState(null);
  const [selectedPost, setSelectedPost] = useState(null);
  const [serverError, setServerError] = useState("");

  const { data: accounts } = useInstagramAccounts();
  const createMutation = useCreateCampaign();
  const updateMutation = useUpdateCampaign();
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const wasOpenRef = useRef(false);
  const initializedRef = useRef(false);

  // Initialize exactly once when the wizard opens (false -> true).
  // Previously this effect depended on `accounts`, so any accounts
  // refetch while the wizard was open wiped the user's progress.
  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      initializedRef.current = false;
      setServerError("");

      if (campaignToEdit) {
        const accountId =
          campaignToEdit.instagramAccount?._id ||
          campaignToEdit.instagramAccount;
        setSelectedAccountId(accountId || null);
        setSelectedPost({
          id: campaignToEdit.igPostId,
          caption: campaignToEdit.igPostCaption || "",
          permalink: campaignToEdit.igPostUrl || "",
          thumbnail_url: campaignToEdit.igPostThumbnail || "",
          media_url: campaignToEdit.igPostThumbnail || "",
          media_type: campaignToEdit.igPostType || "IMAGE",
        });
        setCurrentStep(3);
        initializedRef.current = true;
      } else if (defaultAccountId) {
        setSelectedAccountId(defaultAccountId);
        setSelectedPost(null);
        setCurrentStep(2);
        initializedRef.current = true;
      } else {
        setSelectedAccountId(null);
        setSelectedPost(null);
        setCurrentStep(1);
      }
    }

    if (!isOpen && wasOpenRef.current) {
      setCurrentStep(1);
      setSelectedAccountId(null);
      setSelectedPost(null);
      setServerError("");
      initializedRef.current = false;
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, campaignToEdit, defaultAccountId]);

  // Single-account shortcut, applied once accounts have loaded.
  useEffect(() => {
    if (!isOpen || isEditing || initializedRef.current) return;
    if (accounts && accounts.length === 1 && !selectedAccountId) {
      setSelectedAccountId(accounts[0]._id);
      setCurrentStep(2);
      initializedRef.current = true;
    }
  }, [isOpen, isEditing, accounts, selectedAccountId]);

  // Scroll lock + Escape close (disabled while a save is in flight).
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape" && !isSubmitting) onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [isOpen, isSubmitting, onClose]);

  const canGoNext = () => {
    if (currentStep === 1) return !!selectedAccountId;
    if (currentStep === 2) return !!selectedPost;
    return false;
  };

  const handleNext = () => {
    if (canGoNext() && currentStep < 3) setCurrentStep(currentStep + 1);
  };

  const handleBack = () => {
    if (currentStep > 1) setCurrentStep(currentStep - 1);
  };

  const handleCreate = async (formData) => {
    setServerError("");
    const validationError = validateAutomationForm(formData);
    if (validationError) {
      setServerError(validationError);
      return;
    }

    const { payload } = buildAutomationPayload(formData);

    try {
      if (isEditing) {
        await updateMutation.mutateAsync({
          id: campaignToEdit._id,
          data: payload,
        });
      } else {
        await createMutation.mutateAsync({
          ...payload,
          instagramAccount: selectedAccountId,
          igPostId: selectedPost.id,
          igPostUrl: selectedPost.permalink || "",
          igPostThumbnail:
            selectedPost.thumbnail_url || selectedPost.media_url || "",
          igPostCaption: selectedPost.caption || "",
          igPostType: selectedPost.media_type || "IMAGE",
        });
      }
      onClose();
    } catch (error) {
      setServerError(
        getErrorMessage(
          error,
          isEditing ? "Failed to update campaign" : "Failed to create campaign",
        ),
      );
    }
  };

  const editDefaults = campaignToEdit
    ? {
        name: campaignToEdit.name || "",
        matchType: campaignToEdit.matchType || "contains",
        keywords: campaignToEdit.keywords || [],
        keyword: campaignToEdit.keyword || "",
        dmMessage: campaignToEdit.dmMessage || "",
        dmLink: campaignToEdit.dmLink || "",
        linkDeliveryMode: campaignToEdit.linkDeliveryMode || "no_https",
        dmTemplates: campaignToEdit.dmTemplates || [],
        templateRotation: campaignToEdit.templateRotation || "random",
        requireFollow: Boolean(campaignToEdit.requireFollow),
        followMessage: campaignToEdit.followMessage || "",
        followFlow: {
          ...FOLLOW_FLOW_DEFAULTS,
          ...(campaignToEdit.followFlow || {}),
        },
        shareTrigger: {
          ...SHARE_TRIGGER_DEFAULTS,
          ...(campaignToEdit.shareTrigger || {}),
        },
        publicReply: {
          enabled: Boolean(campaignToEdit.publicReply?.enabled),
          message: campaignToEdit.publicReply?.message || "Check your DMs!",
        },
        dmDelay: campaignToEdit.dmDelay || "short",
        rateLimits: {
          enabled: Boolean(campaignToEdit.rateLimits?.enabled),
          maxPerHour: campaignToEdit.rateLimits?.maxPerHour || 40,
          maxPerDay: campaignToEdit.rateLimits?.maxPerDay || 200,
        },
        schedule: {
          enabled: Boolean(campaignToEdit.schedule?.enabled),
          startDate: campaignToEdit.schedule?.startDate
            ? new Date(campaignToEdit.schedule.startDate)
                .toISOString()
                .slice(0, 10)
            : "",
          endDate: campaignToEdit.schedule?.endDate
            ? new Date(campaignToEdit.schedule.endDate)
                .toISOString()
                .slice(0, 10)
            : "",
          activeHoursStart:
            campaignToEdit.schedule?.activeHoursStart || "00:00",
          activeHoursEnd: campaignToEdit.schedule?.activeHoursEnd || "23:59",
          activeDays:
            campaignToEdit.schedule?.activeDays || [0, 1, 2, 3, 4, 5, 6],
          timezone: campaignToEdit.schedule?.timezone || "UTC",
        },
      }
    : undefined;

  if (!isOpen) return null;

  const title = isEditing ? "Edit Campaign" : "Create Campaign";

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] flex items-end justify-center overflow-y-auto bg-primary-darkest/60 backdrop-blur-sm sm:items-start sm:p-4"
        onClick={() => !isSubmitting && onClose()}
        role="presentation"
      >
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.99 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="relative flex h-[100dvh] w-full max-w-5xl flex-col bg-white shadow-glass-xl sm:my-8 sm:h-auto sm:max-h-[calc(100dvh-4rem)] sm:rounded-3xl"
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <div className="shrink-0 rounded-t-3xl border-b border-border-light bg-white px-4 py-4 sm:px-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="truncate font-manrope text-lg font-bold text-primary-darkest sm:text-xl">
                {title}
                {isEditing && campaignToEdit.name && (
                  <span className="ml-2 hidden text-sm font-jakarta font-medium text-text-muted sm:inline">
                    · {campaignToEdit.name}
                  </span>
                )}
              </h2>
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                aria-label="Close"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors hover:bg-surface-cream disabled:opacity-50"
              >
                <HiOutlineXMark className="h-5 w-5 text-text-muted" />
              </button>
            </div>

            {!isEditing && (
              <ol className="flex items-center gap-2" aria-label="Campaign setup steps">
                {steps.map((step, i) => (
                  <li key={step.id} className="flex flex-1 items-center">
                    <span
                      aria-current={currentStep === step.id ? "step" : undefined}
                      className={`flex items-center gap-2 rounded-lg px-3 py-1.5 transition-all ${
                        currentStep === step.id
                          ? "bg-primary-darkest text-white"
                          : currentStep > step.id
                            ? "bg-primary-lightest/50 text-primary-dark"
                            : "bg-surface-cream text-text-muted"
                      }`}
                    >
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-[10px] font-bold">
                        {currentStep > step.id ? (
                          <HiOutlineCheck className="h-3 w-3" />
                        ) : (
                          step.id
                        )}
                      </span>
                      <span className="hidden text-xs font-jakarta font-semibold sm:inline">
                        {step.label}
                      </span>
                    </span>
                    {i < steps.length - 1 && (
                      <span
                        className={`mx-2 h-px flex-1 ${
                          currentStep > step.id
                            ? "bg-primary-dark"
                            : "bg-border-light"
                        }`}
                      />
                    )}
                  </li>
                ))}
              </ol>
            )}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
            {serverError && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4"
                role="alert"
              >
                <p className="text-sm font-jakarta text-red-600">{serverError}</p>
              </motion.div>
            )}

            <AnimatePresence mode="wait">
              <motion.div
                key={isEditing ? "edit" : currentStep}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.25 }}
              >
                {!isEditing && currentStep === 1 && (
                  <AccountSelector
                    accounts={accounts || []}
                    selectedId={selectedAccountId}
                    onSelect={setSelectedAccountId}
                  />
                )}

                {!isEditing && currentStep === 2 && selectedAccountId && (
                  <PostSelector
                    accountId={selectedAccountId}
                    selectedPost={selectedPost}
                    onSelect={setSelectedPost}
                  />
                )}

                {(isEditing || currentStep === 3) && selectedPost && (
                  <AutomationSetup
                    post={selectedPost}
                    onSubmit={handleCreate}
                    isSubmitting={isSubmitting}
                    defaultValues={editDefaults}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="flex shrink-0 items-center justify-between gap-3 rounded-b-none border-t border-border-light bg-white/95 px-4 py-4 backdrop-blur-xl sm:rounded-b-3xl sm:px-6">
            <Button
              variant="secondary"
              size="small"
              onClick={isEditing || currentStep === 1 ? onClose : handleBack}
              disabled={isSubmitting}
              icon={<HiOutlineArrowLeft />}
              iconPosition="left"
              className="min-h-11"
            >
              {isEditing || currentStep === 1 ? "Cancel" : "Back"}
            </Button>

            {isEditing || currentStep === 3 ? (
              <Button
                type="submit"
                form="campaign-form"
                variant="primary"
                size="small"
                loading={isSubmitting}
                icon={<HiOutlineCheck />}
                className="min-h-11"
              >
                {isEditing ? "Save Changes" : "Create Campaign"}
              </Button>
            ) : (
              <Button
                variant="primary"
                size="small"
                onClick={handleNext}
                disabled={!canGoNext()}
                icon={<HiOutlineArrowRight />}
                className="min-h-11"
              >
                Continue
              </Button>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
