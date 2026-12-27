import { motion } from "framer-motion";
import {
  HiOutlinePlusCircle,
  HiOutlineExclamationTriangle,
} from "react-icons/hi2";
import Button from "@/components/common/Button";
import { useConnectInstagram } from "@/hooks/useInstagram";

export default function InstagramConnectCard({ compact = false }) {
  const connectMutation = useConnectInstagram();

  const handleConnect = () => {
    if (connectMutation.isPending) return;
    connectMutation.mutate();
  };

  if (compact) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-start gap-4 rounded-3xl border border-dashed border-primary-mid/40 bg-white p-6 shadow-card sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <h3 className="font-manrope text-base font-bold text-primary-darkest">
            Connect another Instagram account
          </h3>
          <p className="mt-1 text-sm font-jakarta text-text-muted">
            Link an additional Business account to automate it too.
          </p>
        </div>
        <Button
          variant="secondary"
          onClick={handleConnect}
          loading={connectMutation.isPending}
          icon={<HiOutlinePlusCircle />}
          iconPosition="left"
          className="min-h-11 shrink-0"
        >
          Connect Instagram
        </Button>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-3xl border border-border-light shadow-card p-8 md:p-12"
    >
      <div className="max-w-2xl mx-auto text-center">
        <motion.div
          initial={{ scale: 0.9 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: "spring" }}
          className="relative inline-block mb-6"
        >
          <div className="w-20 h-20 md:w-24 md:h-24 rounded-3xl bg-gradient-to-br from-purple-500 via-pink-500 to-orange-400 flex items-center justify-center mx-auto shadow-glass-lg">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="white">
              <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
            </svg>
          </div>
          <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-white shadow-card flex items-center justify-center">
            <HiOutlinePlusCircle className="w-6 h-6 text-primary-dark" />
          </div>
        </motion.div>

        <h2 className="text-2xl md:text-3xl font-manrope font-bold text-primary-darkest mb-3">
          Connect Instagram Account
        </h2>
        <p className="text-sm md:text-base text-text-muted font-jakarta leading-relaxed mb-8 max-w-lg mx-auto">
          Link your Instagram Business account to start automating DMs. You will
          be redirected to Facebook to authorize IGAutomates.
        </p>

        <Button
          variant="primary"
          size="large"
          onClick={handleConnect}
          loading={connectMutation.isPending}
        >
          Connect Instagram
        </Button>

        <div className="mt-8 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-left max-w-lg mx-auto">
          <div className="flex gap-3">
            <HiOutlineExclamationTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-jakarta font-bold text-amber-900 mb-1">
                Requirements
              </p>
              <ul className="text-xs text-amber-800 font-jakarta space-y-1 list-disc list-inside">
                <li>Instagram Business or Creator account</li>
                <li>Instagram account linked to a Facebook Page</li>
                <li>Admin access to that Facebook Page</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
