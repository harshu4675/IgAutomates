import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useForm } from "react-hook-form";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  HiOutlineUser,
  HiOutlineShieldCheck,
  HiOutlineBell,
  HiOutlineExclamationTriangle,
} from "react-icons/hi2";
import AppLayout from "@/components/layout/AppLayout";
import Button from "@/components/common/Button";
import Avatar from "@/components/common/Avatar";
import ConfirmModal from "@/components/common/ConfirmModal";
import { Skeleton } from "@/components/common/Skeleton";
import { ErrorState } from "@/components/common/StateViews";
import useAuthStore from "@/store/useAuthStore";
import { authService } from "@/services/authService";
import { toast } from "@/store/useToastStore";
import { getErrorMessage } from "@/utils/apiError";
import { validators } from "@/utils/validators";
import { formatDate } from "@/utils/formatDate";

const inputClass = (hasError) =>
  `w-full rounded-xl border bg-surface-cream px-4 py-3.5 text-sm font-jakarta text-primary-darkest transition-all focus:border-primary-mid focus:outline-none focus:ring-2 focus:ring-primary-mid/20 ${
    hasError ? "border-red-400" : "border-border-light"
  }`;

const PREF_OPTIONS = [
  {
    key: "emailNotifications",
    label: "Email notifications",
    desc: "General product updates and account activity by email.",
  },
  {
    key: "dmFailureAlerts",
    label: "DM failure alerts",
    desc: "Alert me when an automation fails to send a DM.",
  },
  {
    key: "weeklySummary",
    label: "Weekly summary",
    desc: "A weekly digest of comments, matches and DMs sent.",
  },
];

function SectionCard({ icon: Icon, title, children, danger = false }) {
  return (
    <section className="rounded-3xl border border-border-light bg-white p-5 shadow-card sm:p-8">
      <div className="mb-6 flex items-center gap-3">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
            danger ? "bg-red-500" : "bg-gradient-cta"
          }`}
        >
          <Icon className="h-5 w-5 text-white" />
        </div>
        <h2 className="font-manrope text-lg font-bold text-primary-darkest">
          {title}
        </h2>
      </div>
      {children}
    </section>
  );
}

export default function Settings() {
  const { user, updateUser, setToken, logout } = useAuthStore();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [prefsOverride, setPrefsOverride] = useState(null);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const {
    data: meUser,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ["auth-me"],
    queryFn: async () => (await authService.getMe()).data?.user,
  });

  const profile = meUser || user;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting: savingProfile },
  } = useForm({ defaultValues: { name: "", email: "" } });

  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    reset: resetPassword,
    formState: { errors: passwordErrors, isSubmitting: savingPassword },
  } = useForm();

  // Prefill the profile form once the profile arrives from the API.
  useEffect(() => {
    if (meUser) {
      reset({ name: meUser.name || "", email: meUser.email || "" });
    }
  }, [meUser, reset]);

  const prefs = {
    emailNotifications: true,
    dmFailureAlerts: true,
    weeklySummary: false,
    ...(profile?.notificationPreferences || {}),
    ...(prefsOverride || {}),
  };

  const onSaveProfile = async (data) => {
    try {
      const res = await authService.updateProfile({
        name: data.name.trim(),
        email: data.email.trim().toLowerCase(),
      });
      if (res.data?.user) {
        updateUser(res.data.user);
        queryClient.invalidateQueries({ queryKey: ["auth-me"] });
      }
      toast.success("Profile saved", "Your account details were updated.");
    } catch (err) {
      toast.error("Couldn't save profile", getErrorMessage(err));
    }
  };

  const onSavePrefs = async () => {
    setSavingPrefs(true);
    try {
      const res = await authService.updateProfile({
        notificationPreferences: prefs,
      });
      if (res.data?.user) updateUser(res.data.user);
      toast.success("Preferences saved", "Notification preferences updated.");
    } catch (err) {
      toast.error(
        "Couldn't save preferences",
        getErrorMessage(err, "Please try again."),
      );
    } finally {
      setSavingPrefs(false);
    }
  };

  const onChangePassword = async (data) => {
    try {
      const res = await authService.changePassword({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });
      if (res.data?.token) setToken(res.data.token);
      resetPassword();
      toast.success("Password changed", "Use your new password next time you sign in.");
    } catch (err) {
      toast.error("Couldn't change password", getErrorMessage(err));
    }
  };

  const onDeleteAccount = async () => {
    setDeleting(true);
    try {
      await authService.deleteAccount();
      logout();
      queryClient.clear();
      toast.success("Account deleted", "Your account and all its data were removed.");
      navigate("/login", { replace: true });
    } catch (err) {
      toast.error(
        "Couldn't delete account",
        getErrorMessage(err, "Please try again."),
      );
    } finally {
      setDeleting(false);
    }
  };

  if (error && !profile) {
    return (
      <>
        <Helmet>
          <title>Settings | IGAutomates</title>
        </Helmet>
        <AppLayout title="Settings" subtitle="Manage your account">
          <ErrorState
            message={getErrorMessage(
              error,
              "We couldn't load your settings. Please try again.",
            )}
            onRetry={() => refetch()}
            isRetrying={isFetching}
          />
        </AppLayout>
      </>
    );
  }

  return (
    <>
      <Helmet>
        <title>Settings | IGAutomates</title>
      </Helmet>

      <AppLayout title="Settings" subtitle="Manage your account">
        <div className="mx-auto w-full max-w-3xl space-y-6">
          {isLoading && !profile ? (
            <div className="space-y-6" aria-label="Loading settings">
              <Skeleton className="h-72 w-full rounded-3xl" />
              <Skeleton className="h-56 w-full rounded-3xl" />
              <Skeleton className="h-56 w-full rounded-3xl" />
            </div>
          ) : (
            <>
              <SectionCard icon={HiOutlineUser} title="Profile Information">
                <div className="mb-8 flex flex-wrap items-center gap-5 border-b border-border-light pb-8">
                  <Avatar name={profile?.name || "User"} size="xl" className="shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-manrope text-sm font-bold text-primary-darkest">
                      {profile?.name}
                    </p>
                    <p className="truncate text-xs font-jakarta text-text-muted">
                      {profile?.email}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <span className="inline-flex items-center rounded-lg bg-primary-lightest/50 px-2.5 py-1 text-[10px] font-jakarta font-bold uppercase tracking-wider text-primary-dark">
                        {(profile?.plan || "free").toString()} plan
                      </span>
                      {profile?.createdAt && (
                        <span className="inline-flex items-center rounded-lg bg-surface-cream px-2.5 py-1 text-[10px] font-jakarta font-semibold text-text-muted">
                          Member since {formatDate(profile.createdAt)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <form onSubmit={handleSubmit(onSaveProfile)} className="max-w-lg space-y-5" noValidate>
                  <div>
                    <label
                      htmlFor="settings-name"
                      className="mb-2 block text-xs font-jakarta font-semibold uppercase tracking-wider text-primary-darkest"
                    >
                      Full Name
                    </label>
                    <input
                      id="settings-name"
                      className={inputClass(Boolean(errors.name))}
                      {...register("name", { validate: validators.required })}
                    />
                    {errors.name && (
                      <p className="mt-1.5 text-xs font-jakarta text-red-500">
                        {errors.name.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="settings-email"
                      className="mb-2 block text-xs font-jakarta font-semibold uppercase tracking-wider text-primary-darkest"
                    >
                      Email Address
                    </label>
                    <input
                      id="settings-email"
                      type="email"
                      className={inputClass(Boolean(errors.email))}
                      {...register("email", { validate: validators.email })}
                    />
                    {errors.email && (
                      <p className="mt-1.5 text-xs font-jakarta text-red-500">
                        {errors.email.message}
                      </p>
                    )}
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    loading={savingProfile}
                    disabled={savingProfile}
                    className="min-h-11"
                  >
                    Save Changes
                  </Button>
                </form>
              </SectionCard>

              <SectionCard icon={HiOutlineBell} title="Notifications">
                <div className="space-y-3">
                  {PREF_OPTIONS.map((option) => (
                    <label
                      key={option.key}
                      className="flex cursor-pointer items-start gap-3 rounded-xl border border-border-light bg-surface-cream p-4 transition-colors hover:border-primary-mid"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(prefs[option.key])}
                        onChange={(e) =>
                          setPrefsOverride((prev) => ({
                            ...(prev || {}),
                            [option.key]: e.target.checked,
                          }))
                        }
                        className="mt-0.5 h-4 w-4 shrink-0 rounded border-border-light text-primary-dark focus:ring-2 focus:ring-primary-mid/20"
                      />
                      <span>
                        <span className="block text-sm font-jakarta font-semibold text-primary-darkest">
                          {option.label}
                        </span>
                        <span className="mt-0.5 block text-xs font-jakarta text-text-muted">
                          {option.desc}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
                <Button
                  variant="primary"
                  onClick={onSavePrefs}
                  loading={savingPrefs}
                  disabled={savingPrefs}
                  className="mt-5 min-h-11"
                >
                  Save Preferences
                </Button>
              </SectionCard>

              <SectionCard icon={HiOutlineShieldCheck} title="Security">
                <form
                  onSubmit={handlePasswordSubmit(onChangePassword)}
                  className="max-w-lg space-y-5"
                  noValidate
                >
                  <div>
                    <label
                      htmlFor="settings-current-password"
                      className="mb-2 block text-xs font-jakarta font-semibold uppercase tracking-wider text-primary-darkest"
                    >
                      Current Password
                    </label>
                    <input
                      id="settings-current-password"
                      type="password"
                      autoComplete="current-password"
                      className={inputClass(Boolean(passwordErrors.currentPassword))}
                      {...registerPassword("currentPassword", {
                        validate: validators.required,
                      })}
                    />
                    {passwordErrors.currentPassword && (
                      <p className="mt-1.5 text-xs font-jakarta text-red-500">
                        {passwordErrors.currentPassword.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="settings-new-password"
                      className="mb-2 block text-xs font-jakarta font-semibold uppercase tracking-wider text-primary-darkest"
                    >
                      New Password
                    </label>
                    <input
                      id="settings-new-password"
                      type="password"
                      autoComplete="new-password"
                      className={inputClass(Boolean(passwordErrors.newPassword))}
                      placeholder="At least 8 characters"
                      {...registerPassword("newPassword", {
                        validate: validators.password,
                      })}
                    />
                    {passwordErrors.newPassword && (
                      <p className="mt-1.5 text-xs font-jakarta text-red-500">
                        {passwordErrors.newPassword.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="settings-confirm-password"
                      className="mb-2 block text-xs font-jakarta font-semibold uppercase tracking-wider text-primary-darkest"
                    >
                      Confirm New Password
                    </label>
                    <input
                      id="settings-confirm-password"
                      type="password"
                      autoComplete="new-password"
                      className={inputClass(Boolean(passwordErrors.confirmPassword))}
                      {...registerPassword("confirmPassword", {
                        validate: (value, formValues) =>
                          value === formValues.newPassword ||
                          "Passwords do not match",
                      })}
                    />
                    {passwordErrors.confirmPassword && (
                      <p className="mt-1.5 text-xs font-jakarta text-red-500">
                        {passwordErrors.confirmPassword.message}
                      </p>
                    )}
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    loading={savingPassword}
                    disabled={savingPassword}
                    className="min-h-11"
                  >
                    Change Password
                  </Button>
                </form>
              </SectionCard>

              <section className="rounded-3xl border border-red-200 bg-red-50/50 p-5 shadow-card sm:p-8">
                <div className="mb-3 flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-500">
                    <HiOutlineExclamationTriangle className="h-5 w-5 text-white" />
                  </div>
                  <h2 className="font-manrope text-lg font-bold text-primary-darkest">
                    Danger Zone
                  </h2>
                </div>
                <p className="mb-5 max-w-lg text-sm font-jakarta text-text-muted">
                  Deleting your account permanently removes your profile,
                  connected Instagram accounts, campaigns and all history.
                  This cannot be undone.
                </p>
                <Button
                  variant="secondary"
                  onClick={() => setDeleteOpen(true)}
                  className="!border-red-300 min-h-11 text-red-600 hover:!border-red-400"
                >
                  Delete my account
                </Button>
              </section>
            </>
          )}
        </div>
      </AppLayout>

      <ConfirmModal
        open={deleteOpen}
        title="Delete your IGAutomates account?"
        message="This permanently deletes your account, connected Instagram accounts, campaigns and analytics history. This cannot be undone."
        confirmLabel="Delete my account"
        cancelLabel="Keep my account"
        destructive
        loading={deleting}
        onConfirm={onDeleteAccount}
        onCancel={() => setDeleteOpen(false)}
      />
    </>
  );
}
