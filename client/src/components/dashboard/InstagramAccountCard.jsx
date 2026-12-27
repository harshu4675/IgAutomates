import { useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  HiOutlineCheckBadge,
  HiOutlineTrash,
  HiOutlineArrowTopRightOnSquare,
} from "react-icons/hi2";
import { useDisconnectInstagram } from "@/hooks/useInstagram";
import { formatNumber } from "@/utils/formatNumber";
import ConfirmModal from "@/components/common/ConfirmModal";

export default function InstagramAccountCard({ account }) {
  const disconnectMutation = useDisconnectInstagram();
  const navigate = useNavigate();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const username = account.igUsername || "account";

  const handleDisconnectConfirm = async () => {
    try {
      await disconnectMutation.mutateAsync(account._id);
      setConfirmOpen(false);
    } catch {
      // Toast already shown by the mutation hook; keep modal open so
      // the user can retry or cancel.
    }
  };

  const handleCreateCampaign = () => {
    // Pass the account both as router state (fast path) and as a query
    // param (survives a reload/remount of /campaigns).
    navigate(`/campaigns?accountId=${account._id}&create=1`, {
      state: { accountId: account._id },
    });
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="overflow-hidden rounded-3xl border border-border-light bg-white shadow-card"
      >
        <div className="relative h-24 bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400">
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/20" />
        </div>

        <div className="relative px-5 pb-5 sm:px-6 sm:pb-6">
          <div className="mb-4 flex items-end justify-between gap-3">
            <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border-4 border-white bg-white shadow-lg -mt-12 relative">
              {account.profilePicture ? (
                <img
                  src={account.profilePicture}
                  alt={`@${username}`}
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary-light to-primary-mid font-manrope text-2xl font-bold text-white">
                  {username.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <span className="mb-2 inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-jakarta font-semibold text-emerald-700">
              <HiOutlineCheckBadge className="h-3.5 w-3.5" />
              Connected
            </span>
          </div>

          <div className="mb-5 min-w-0">
            <h3 className="truncate text-lg font-manrope font-bold text-primary-darkest">
              @{username}
            </h3>
            {account.igName && (
              <p className="truncate text-sm font-jakarta text-text-muted">
                {account.igName}
              </p>
            )}
          </div>

          <div className="mb-5 grid grid-cols-2 gap-3 border-b border-border-light pb-5">
            <div>
              <p className="font-manrope text-xl font-extrabold text-primary-darkest">
                {formatNumber(account.followersCount)}
              </p>
              <p className="text-[10px] font-jakarta uppercase tracking-wider text-text-muted">
                Followers
              </p>
            </div>
            <div>
              <p className="font-manrope text-xl font-extrabold text-primary-darkest">
                {formatNumber(account.mediaCount)}
              </p>
              <p className="text-[10px] font-jakarta uppercase tracking-wider text-text-muted">
                Posts
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCreateCampaign}
              className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-cta px-4 py-3 text-sm font-jakarta font-semibold text-white shadow-button transition-all duration-300 hover:shadow-button-hover"
            >
              <HiOutlineArrowTopRightOnSquare className="h-4 w-4 shrink-0" />
              Create Campaign
            </button>
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              disabled={disconnectMutation.isPending}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-500 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
              aria-label={`Disconnect @${username}`}
              title="Disconnect account"
            >
              {disconnectMutation.isPending ? (
                <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              ) : (
                <HiOutlineTrash className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </motion.div>

      <ConfirmModal
        open={confirmOpen}
        title={`Disconnect @${username}?`}
        message="This removes the account, revokes its stored access tokens, and deletes all campaigns and history for it. This cannot be undone — you'll need to reconnect the account to start again."
        confirmLabel="Disconnect account"
        cancelLabel="Keep connected"
        destructive
        loading={disconnectMutation.isPending}
        onConfirm={handleDisconnectConfirm}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  );
}
