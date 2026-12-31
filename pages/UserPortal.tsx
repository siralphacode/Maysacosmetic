import React, { useState, useContext, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useNavigate } from "react-router-dom";
import {
  Package,
  MapPin,
  CreditCard,
  ChevronRight,
  User as UserIcon,
  Bell,
  ShieldCheck,
  Zap,
  Lock,
  Mail,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Camera,
  Plus,
  Check,
  FileText,
  Clock,
  ExternalLink,
  Crown,
  Share2,
  Sparkles,
} from "lucide-react";
import { AuthContext } from "../App";
import {
  getOrdersForUser,
  getPayments,
  loginUser,
  registerUser,
  updateUser,
} from "../lib/maysaStore";
import { api, send, surface, signIn } from "../lib/api";
import Turnstile from "../components/Turnstile";
import AccountTools from "../components/AccountTools";
import {
  queuePasswordResetEmail,
  queueWelcomeEmail,
  resetPasswordWithToken,
} from "../lib/emailService";

const UserPortal: React.FC = () => {
  const { user, login, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const isFarsi = false;
  const [challenge, setChallenge] = useState("");
  const [challengeVersion, setChallengeVersion] = useState(0);
  const [serviceMessage, setServiceMessage] = useState("");
  const [authStoreOrigin, setAuthStoreOrigin] = useState("");
  useEffect(() => {
    if (surface() === "auth")
      void api("/auth/config")
        .then((config) => setAuthStoreOrigin(config.storefrontOrigin))
        .catch((error) => setServiceMessage(error.message));
    const params = new URLSearchParams(location.search),
      token = params.get("token"),
      action = params.get("action");
    if (token && action === "verify") {
      void send("/auth/verify", { token })
        .then(() => {
          setServiceMessage("Email verified. You can return to the shop.");
          login();
        })
        .catch((e) => setServiceMessage(e.message));
      history.replaceState(null, "", "/");
    }
    if (token && action === "reset") {
      setIsForgotPassword(true);
      setResetCode(token);
      history.replaceState(null, "", "/");
    }
  }, []);
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (user && surface() === "auth" && params.get("state"))
      location.href =
        "/api/auth/authorize?state=" +
        encodeURIComponent(params.get("state")!) +
        "&next=" +
        encodeURIComponent(params.get("next") || "/portal");
  }, [user]);
  const [activeTab, setActiveTab] = useState<
    "Overview" | "Orders" | "Addresses" | "Payments" | "Affiliate"
  >("Overview");
  const [loginTab, setLoginTab] = useState<"login" | "register">("login");
  const [showPassword, setShowPassword] = useState<boolean>(false);

  // Login states
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Register states
  const [regUsername, setRegUsername] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");
  const [regFirstName, setRegFirstName] = useState("");
  const [regLastName, setRegLastName] = useState("");
  const [regTerms, setRegTerms] = useState(false);

  // Forgot Password flow states
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotStatus, setForgotStatus] = useState<
    "idle" | "success" | "error"
  >("idle");
  const [resetCode, setResetCode] = useState("");
  const [resetPassword, setResetPassword] = useState("");
  const [resetConfirmPassword, setResetConfirmPassword] = useState("");
  const [resetMessage, setResetMessage] = useState("");

  // Server-backed account form status
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  // Address editing states
  const [shippingRecipient, setShippingRecipient] = useState(
    user?.shippingAddress?.fullName || user?.name || "",
  );
  const [shippingStreet, setShippingStreet] = useState(
    user?.shippingAddress?.line1 || "",
  );
  const [shippingCity, setShippingCity] = useState(
    user?.shippingAddress?.city || "",
  );
  const [shippingCounty, setShippingCounty] = useState(
    user?.shippingAddress?.county || "",
  );
  const [shippingZip, setShippingZip] = useState(
    user?.shippingAddress?.postcode || "",
  );
  const [shippingPhone, setShippingPhone] = useState(
    user?.shippingAddress?.phone || "",
  );
  const [addressSaved, setAddressSaved] = useState(false);

  useEffect(() => {
    setShippingRecipient(user?.shippingAddress?.fullName || user?.name || "");
    setShippingStreet(user?.shippingAddress?.line1 || "");
    setShippingCity(user?.shippingAddress?.city || "");
    setShippingCounty(user?.shippingAddress?.county || "");
    setShippingZip(user?.shippingAddress?.postcode || "");
    setShippingPhone(user?.shippingAddress?.phone || "");
  }, [user?.id, user?.shippingAddress, user?.name]);

  const handleLangToggle = () => {
    // English interface retained.
    setFormError(null);
    setFormSuccess(null);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!loginEmail || !loginPassword) {
      setFormError(isFarsi ? "" : "Please fill in all fields.");
      return;
    }
    if (loginPassword.length < 12) {
      setFormError(isFarsi ? "" : "Password must be at least 12 characters.");
      return;
    }

    if (surface() !== "auth") {
      signIn("/portal");
      return;
    }
    let account;
    try {
      account = await loginUser(loginEmail, loginPassword, challenge);
    } catch (error) {
      setFormError((error as Error).message);
      setChallenge("");
      setChallengeVersion((v) => v + 1);
      return;
    }
    if (!account) {
      setFormError(
        "Username/email or password is incorrect, or the user is not active.",
      );
      return;
    }

    login(account);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (
      !regUsername ||
      !regEmail ||
      !regPassword ||
      !regFirstName ||
      !regLastName
    ) {
      setFormError(isFarsi ? "" : "Please complete all required fields.");
      return;
    }
    if (regUsername.trim().length < 3) {
      setFormError("Username must be at least 3 characters.");
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setFormError(isFarsi ? "" : "Passwords do not match.");
      return;
    }
    if (!regTerms) {
      setFormError(isFarsi ? "" : "Please accept terms and conditions.");
      return;
    }

    if (surface() !== "auth") {
      signIn("/portal");
      return;
    }
    try {
      const result = await registerUser({
        username: regUsername,
        name: `${regFirstName} ${regLastName}`,
        email: regEmail,
        password: regPassword,
        turnstileToken: challenge,
      });

      setServiceMessage(
        result.verificationEmailSent
          ? "Check your inbox to verify your email."
          : "Account created. Email delivery requires configuration; checkout stays locked until verification.",
      );
      login(result.user);
    } catch (error) {
      setFormError((error as Error).message);
      setChallenge("");
      setChallengeVersion((v) => v + 1);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail) return;
    try {
      await queuePasswordResetEmail(forgotEmail, challenge);
      setForgotStatus("success");
    } catch (error) {
      setServiceMessage((error as Error).message);
    } finally {
      setChallenge("");
      setChallengeVersion((v) => v + 1);
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetMessage("");
    if (!resetCode || !resetPassword || !resetConfirmPassword) {
      setResetMessage(
        "Please complete email, reset code and both password fields.",
      );
      return;
    }
    if (resetPassword !== resetConfirmPassword) {
      setResetMessage("New password and confirmation do not match.");
      return;
    }
    if (resetPassword.length < 12) {
      setResetMessage("Password must be at least 12 characters.");
      return;
    }
    let result;
    try {
      result = await resetPasswordWithToken(
        forgotEmail,
        resetCode,
        resetPassword,
      );
    } catch (error) {
      setResetMessage((error as Error).message);
      return;
    }
    setResetMessage(result.message);
    if (result.ok) {
      setServiceMessage(result.message);
      login();
      setForgotStatus("idle");
      setIsForgotPassword(false);
      setLoginTab("login");
      setLoginEmail(forgotEmail);
      setForgotEmail("");
      setResetCode("");
      setResetPassword("");
      setResetConfirmPassword("");
    }
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setAddressSaved(false);
    try {
      if (!user?.id) throw new Error("Sign in before saving an address.");
      const updatedUser = await updateUser(user.id, {
        shippingAddress: {
          fullName: shippingRecipient,
          phone: shippingPhone,
          line1: shippingStreet,
          city: shippingCity,
          county: shippingCounty,
          postcode: shippingZip,
          country: "United Kingdom",
        },
      });
      if (updatedUser) login(updatedUser);
      setAddressSaved(true);
    } catch (error) {
      setFormError((error as Error).message);
    }
  };

  const userOrders = user?.id
    ? getOrdersForUser(user.id).map((order) => ({
        id: order.id,
        date: order.date,
        product: order.productName,
        spec: `${order.paymentMethod} / ${order.shippingMethod} / VAT £${order.vat.toFixed(2)}`,
        price: `£${order.total.toFixed(2)}`,
        status: `${order.orderStatus} / payment ${order.paymentStatus}`,
        tracking: order.trackingCode,
        image: order.productImage,
      }))
    : [];
  const userPayments = user?.id
    ? getPayments()
        .filter((payment) => payment.userId === user.id)
        .map((payment) => ({
          id: payment.id,
          orderId: payment.orderId,
          method: payment.method,
          amount: `£${payment.amount.toFixed(2)}`,
          charge: `£${payment.charge.toFixed(2)}`,
          status: payment.status,
          date: payment.date,
          reference: payment.reference || "Gateway confirmation pending",
        }))
    : [];
  const activityLogs = [
    ...(user?.createdAt
      ? [
          {
            time: new Date(user.createdAt).toLocaleString(),
            desc: "Account created successfully",
          },
        ]
      : []),
    ...userOrders.slice(0, 3).map((order) => ({
      time: order.date,
      desc: `Order ${order.id} saved with tracking ${order.tracking}`,
    })),
  ];

  if (user && surface() === "auth" && !isForgotPassword)
    return (
      <div className="min-h-screen bg-[#0B0B0C] text-white flex items-center justify-center p-8">
        <section className="max-w-md rounded-[36px] bg-[#101012] border border-white/10 p-10 text-center space-y-6">
          <img src="/LOGO.png" alt="MAYSA COSMETIC" className="h-20 mx-auto" />
          <h1 className="font-serif text-3xl">Your secure Maysa account</h1>
          <p className="text-sm text-zinc-400">
            Signed in as {user.email}.{" "}
            {user.emailVerified
              ? "Email verified."
              : "Verify your email before checkout."}
          </p>
          {serviceMessage && (
            <p role="status" className="text-sm text-amber-300">
              {serviceMessage}
            </p>
          )}
          {!user.emailVerified && (
            <button
              className="rounded-full border border-white/20 px-6 py-3 text-sm"
              onClick={() =>
                void send("/auth/resend-verification", {})
                  .then(() => setServiceMessage("Verification email sent."))
                  .catch((error) => setServiceMessage(error.message))
              }
            >
              Resend verification email
            </button>
          )}
          {authStoreOrigin && (
            <a
              className="block rounded-full bg-white text-black px-6 py-3 text-sm"
              href={authStoreOrigin + "/auth/start?next=%2Fportal"}
            >
              Continue to your storefront account
            </a>
          )}
          <p className="text-xs text-zinc-500">
            Profiles, addresses and orders are managed securely in the
            storefront.
          </p>
          <button className="text-sm underline" onClick={logout}>
            Sign out
          </button>
        </section>
      </div>
    );
  if (!user && surface() === "store")
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-8">
        <div className="max-w-md rounded-[36px] bg-[#101012] border border-white/10 p-10 text-center space-y-6">
          <img src="/LOGO.png" className="h-20 mx-auto" alt="MAYSA COSMETIC" />
          <h1 className="font-serif text-3xl">Your Maysa account</h1>
          <p className="text-sm text-zinc-400">
            Sign in or create an account through our secure authentication
            service.
          </p>
          <button
            className="rounded-full bg-white text-black px-8 py-3"
            onClick={() => signIn("/portal")}
          >
            Sign in / Register
          </button>
        </div>
      </div>
    );
  return (
    <div
      className="bg-[#0B0B0C] text-white min-h-screen relative overflow-hidden flex flex-col justify-between"
      id="portal-root"
    >
      <div className="mx-auto max-w-6xl px-6 pt-6 space-y-3">
        {serviceMessage && (
          <p role="status" className="rounded-xl bg-amber-500/10 p-4 text-sm">
            {serviceMessage}
          </p>
        )}
        {!user && surface() === "store" && (
          <button
            className="rounded-full bg-white text-black px-6 py-3"
            onClick={() => signIn("/portal")}
          >
            Continue to secure sign in
          </button>
        )}
        {surface() === "auth" && !user && (
          <Turnstile onToken={setChallenge} resetKey={challengeVersion} />
        )}{" "}
        {user && surface() === "store" && <AccountTools />}
      </div>

      {/* Glow Backdrops */}
      <div className="absolute top-0 right-1/4 w-[600px] h-[600px] bg-white/[0.01] rounded-full blur-[160px] pointer-events-none" />
      <div className="absolute bottom-10 left-1/4 w-[500px] h-[500px] bg-white/[0.01] rounded-full blur-[140px] pointer-events-none" />

      <div className="flex-grow container mx-auto px-6 py-12 max-w-7xl relative z-10">
        <AnimatePresence mode="wait">
          {!user || (surface() === "auth" && isForgotPassword) ? (
            /* ====================================================================== */
            /* ==================== OUT OF LOGGED-IN SESSION VIEW =================== */
            /* ====================================================================== */
            <motion.div
              key="auth-grid"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -30 }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              className="max-w-5xl mx-auto bg-black/40 border border-white/5 rounded-[46px] overflow-hidden shadow-2xl mt-8"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12">
                {/* Left side / Hero representation of Maysa luxury crafting */}
                <div className="lg:col-span-5 bg-gradient-to-b from-[#111112] to-black p-12 flex flex-col justify-between relative border-r border-white/5">
                  <div
                    className="absolute inset-0 bg-cover bg-center mix-blend-luminosity opacity-[0.22] pointer-events-none transition-all hover:opacity-40"
                    style={{
                      backgroundImage:
                        'url("https://maysacosmetic.uk/wp-content/uploads/2026/02/image_2025-06-23_16-50-12-1.png")',
                    }}
                  />

                  <div className="space-y-6 relative z-10">
                    <div className="inline-flex items-center gap-2 bg-white/5 border border-white/10 px-3.5 py-1.5 rounded-full">
                      <Crown className="w-3.5 h-3.5 text-white animate-pulse" />
                      <span className="text-[9px] uppercase tracking-widest text-[#D1D1D4] font-medium font-mono">
                        MAYSA HANDMADE
                      </span>
                    </div>

                    <div className="space-y-3">
                      <h3 className="text-2xl font-medium uppercase tracking-tight font-serif italic">
                        {isFarsi ? "" : "The House of Eastern Velvet"}
                      </h3>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        {isFarsi
                          ? ""
                          : "Discover highly curated cosmetics storage, gold monograms, and certified VIP collection tracks."}
                      </p>
                    </div>
                  </div>

                  {/* Real Bag Detail Frame */}
                  <div className="bg-black/80 backdrop-blur-md rounded-2xl p-5 border border-white/10 relative z-10 space-y-3 mt-12 lg:mt-0">
                    <div className="flex items-center gap-3">
                      <img
                        src="https://maysacosmetic.uk/wp-content/uploads/2026/02/image_2025-06-23_16-50-12-1.png"
                        className="w-12 h-12 rounded-xl object-cover border border-white/10"
                        alt="Cosmetic Bag Specimen"
                      />
                      <div>
                        <p className="text-[9.5px] font-medium uppercase tracking-wider text-white">
                          MAYSAVELVETв„ў
                        </p>
                        <p className="text-[8.5px] uppercase tracking-widest text-slate-400 font-mono">
                          London-Persia Collection
                        </p>
                      </div>
                    </div>
                    <div className="text-[9.5px] font-serif text-slate-300 italic leading-relaxed pt-1.5 border-t border-white/5">
                      {isFarsi
                        ? ""
                        : '"Stitched by master tailors to yield exact dimensional ratios and absolute luxury lifespan."'}
                    </div>
                  </div>
                </div>

                {/* Right side / Fields Container */}
                <div
                  className="lg:col-span-7 p-10 md:p-14 flex flex-col justify-center space-y-8"
                  id="account-forms-block"
                >
                  <AnimatePresence mode="wait">
                    {isForgotPassword ? (
                      /* ====================================================================== */
                      /* ======================== LOST PASSWORD SUB-VIEW ======================= */
                      /* ====================================================================== */
                      <motion.div
                        key="forgot-view"
                        initial={{ opacity: 0, x: -15 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 15 }}
                        className="space-y-6"
                      >
                        <div className="space-y-2">
                          <button
                            onClick={() => setIsForgotPassword(false)}
                            className="text-[10px] uppercase tracking-wider text-muted hover:text-white flex items-center gap-1.5 font-medium"
                          >
                            в†ђ {isFarsi ? "" : "Back to Login"}
                          </button>
                          <h2 className="text-2xl font-medium uppercase tracking-tight font-serif mt-3 text-white">
                            {isFarsi ? "" : "Lost Password Recovery"}
                          </h2>
                          <p className="text-[11px] text-slate-400 leading-normal">
                            {isFarsi
                              ? ""
                              : "Lost your password? Please enter your email address. You will receive a link to create a new password."}
                          </p>
                        </div>

                        {forgotStatus === "success" && (
                          <div className="p-5 bg-white/10 border border-white/30 rounded-2xl flex items-center gap-3 text-white text-[11px] font-normal">
                            <CheckCircle2 className="w-5 h-5 text-white flex-shrink-0" />
                            <span>
                              {isFarsi
                                ? ""
                                : "A reset link has been dispatched to your email address dynamically."}
                            </span>
                          </div>
                        )}

                        <form
                          onSubmit={handleForgotSubmit}
                          className="space-y-4"
                          autoComplete="on"
                        >
                          <div className="space-y-2">
                            <label className="text-[10px] uppercase tracking-widest font-medium text-slate-400 block">
                              {isFarsi ? "" : "Your Email"}
                            </label>
                            <div className="relative">
                              <span className="absolute inset-y-0 left-5 flex items-center text-slate-400">
                                <Mail className="w-4 h-4" />
                              </span>
                              <input
                                type="email"
                                name="email"
                                autoComplete="email"
                                required
                                value={forgotEmail}
                                onChange={(e) => setForgotEmail(e.target.value)}
                                placeholder="elena@domain.com"
                                className="w-full bg-[#0E0E10] border border-white/10 rounded-2xl pl-12 pr-5 py-4 text-xs font-normal tracking-wider text-white focus:border-white outline-none transition-all"
                              />
                            </div>
                          </div>

                          <button
                            type="submit"
                            className="w-full bg-white text-black py-4.5 rounded-full text-[10px] font-medium tracking-[0.2em] uppercase hover:bg-slate-200 transition-all flex items-center justify-center gap-2 shadow-xl"
                          >
                            {isFarsi ? "" : "Email Reset Code"}
                          </button>
                        </form>

                        {forgotStatus === "success" && (
                          <form
                            onSubmit={handleResetPasswordSubmit}
                            className="space-y-4 rounded-3xl border border-white/10 bg-black/30 p-5"
                            autoComplete="on"
                          >
                            <div className="space-y-2">
                              <label className="text-[10px] uppercase tracking-widest font-medium text-slate-400 block">
                                Reset code from email
                              </label>
                              <input
                                name="one-time-code"
                                autoComplete="one-time-code"
                                value={resetCode}
                                onChange={(e) => setResetCode(e.target.value)}
                                className="w-full bg-[#0E0E10] border border-white/10 rounded-2xl px-5 py-4 text-xs font-mono tracking-wider text-white focus:border-white outline-none transition-all"
                              />
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              <input
                                type="password"
                                name="new-password"
                                autoComplete="new-password"
                                value={resetPassword}
                                onChange={(e) =>
                                  setResetPassword(e.target.value)
                                }
                                placeholder="New password"
                                className="w-full bg-[#0E0E10] border border-white/10 rounded-2xl px-5 py-4 text-xs font-mono text-white focus:border-white outline-none"
                              />
                              <input
                                type="password"
                                name="new-password-confirmation"
                                autoComplete="new-password"
                                value={resetConfirmPassword}
                                onChange={(e) =>
                                  setResetConfirmPassword(e.target.value)
                                }
                                placeholder="Confirm new password"
                                className="w-full bg-[#0E0E10] border border-white/10 rounded-2xl px-5 py-4 text-xs font-mono text-white focus:border-white outline-none"
                              />
                            </div>
                            {resetMessage && (
                              <p className="text-[11px] text-slate-300">
                                {resetMessage}
                              </p>
                            )}
                            <button
                              type="submit"
                              className="w-full bg-white text-black py-4 rounded-full text-[10px] font-medium tracking-[0.2em] uppercase hover:bg-slate-200 transition-all"
                            >
                              Confirm New Password
                            </button>
                          </form>
                        )}
                      </motion.div>
                    ) : (
                      /* ====================================================================== */
                      /* ===================== STANDARD LOGIN / SIGN UP ======================= */
                      /* ====================================================================== */
                      <motion.div
                        key="tab-view"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="space-y-8"
                      >
                        {/* Custom Tabs aligned to maysacosmetic.uk architecture */}
                        <div className="border-b border-white/5 flex gap-8">
                          <button
                            onClick={() => {
                              setLoginTab("login");
                              setFormError(null);
                            }}
                            className={`pb-4 text-xs font-medium uppercase tracking-[0.25em] relative transition-all ${
                              loginTab === "login"
                                ? "text-white font-medium"
                                : "text-slate-400 hover:text-slate-200"
                            }`}
                          >
                            {isFarsi ? "" : "Sign In"}
                            {loginTab === "login" && (
                              <motion.div
                                layoutId="auth-tab-decor"
                                className="absolute bottom-0 left-0 right-0 h-0.5 bg-white"
                              />
                            )}
                          </button>

                          <button
                            onClick={() => {
                              setLoginTab("register");
                              setFormError(null);
                            }}
                            className={`pb-4 text-xs font-medium uppercase tracking-[0.25em] relative transition-all ${
                              loginTab === "register"
                                ? "text-white font-medium"
                                : "text-slate-400 hover:text-slate-200"
                            }`}
                          >
                            {isFarsi ? "" : "Register / Create Account"}
                            {loginTab === "register" && (
                              <motion.div
                                layoutId="auth-tab-decor"
                                className="absolute bottom-0 left-0 right-0 h-0.5 bg-white"
                              />
                            )}
                          </button>
                        </div>

                        {formError && (
                          <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-2xl flex items-center gap-3 text-rose-300 text-[10.5px] font-normal animate-pulse">
                            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
                            <span>{formError}</span>
                          </div>
                        )}

                        <AnimatePresence mode="wait">
                          {loginTab === "login" ? (
                            /* ==================== SIGN IN FORM =================== */
                            <motion.form
                              key="login-form"
                              initial={{ opacity: 0, x: -10 }}
                              animate={{ opacity: 1, x: 0 }}
                              exit={{ opacity: 0, x: 10 }}
                              onSubmit={handleLoginSubmit}
                              className="space-y-5"
                              autoComplete="on"
                            >
                              <div className="space-y-2">
                                <label className="text-[9.5px] uppercase tracking-widest font-medium text-[#8A8A90] block">
                                  {isFarsi ? "" : "Username or Email Address *"}
                                </label>
                                <div className="relative">
                                  <span className="absolute inset-y-0 left-5 flex items-center text-slate-400">
                                    <UserIcon className="w-4 h-4" />
                                  </span>
                                  <input
                                    type="text"
                                    name="username"
                                    autoComplete="username"
                                    required
                                    value={loginEmail}
                                    onChange={(e) =>
                                      setLoginEmail(e.target.value)
                                    }
                                    placeholder={
                                      isFarsi ? "" : "info@maysacosmetic.uk"
                                    }
                                    className="w-full bg-[#0E0E10] border border-white/10 rounded-2xl pl-12 pr-5 py-4 text-xs font-normal tracking-wider focus:border-white outline-none transition-all text-white"
                                  />
                                </div>
                              </div>

                              <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                  <label className="text-[9.5px] uppercase tracking-widest font-medium text-[#8A8A90]">
                                    {isFarsi ? "" : "Password *"}
                                  </label>
                                  <button
                                    type="button"
                                    onClick={() => setIsForgotPassword(true)}
                                    className="text-[9.5px] tracking-wide text-white/80 hover:text-white font-normal uppercase transition-colors"
                                  >
                                    {isFarsi ? "" : "Forgot Password?"}
                                  </button>
                                </div>
                                <div className="relative">
                                  <span className="absolute inset-y-0 left-5 flex items-center text-slate-400">
                                    <Lock className="w-4 h-4" />
                                  </span>
                                  <input
                                    type={showPassword ? "text" : "password"}
                                    name="password"
                                    autoComplete="current-password"
                                    required
                                    value={loginPassword}
                                    onChange={(e) =>
                                      setLoginPassword(e.target.value)
                                    }
                                    placeholder=""
                                    className="w-full bg-[#0E0E10] border border-white/10 rounded-2xl pl-12 pr-12 py-4 text-xs font-normal tracking-wider focus:border-white outline-none transition-all text-white font-mono"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setShowPassword(!showPassword)
                                    }
                                    className="absolute inset-y-0 right-5 flex items-center text-slate-400 hover:text-white"
                                  >
                                    {showPassword ? (
                                      <EyeOff className="w-4 h-4" />
                                    ) : (
                                      <Eye className="w-4 h-4" />
                                    )}
                                  </button>
                                </div>
                              </div>

                              <div className="flex items-center justify-between pt-2">
                                <label className="flex items-center gap-2.5 cursor-pointer text-[10px] text-slate-400 font-normal uppercase tracking-wider select-none">
                                  <input
                                    type="checkbox"
                                    name="remember"
                                    autoComplete="off"
                                    className="accent-white cursor-pointer"
                                  />
                                  <span>{isFarsi ? "" : "Remember Me"}</span>
                                </label>
                              </div>

                              <button
                                type="submit"
                                className="w-full bg-white text-black py-4.5 rounded-full text-[10.5px] font-medium tracking-[0.25em] uppercase hover:bg-slate-200 transition-all flex items-center justify-center gap-2 active:scale-95 shadow-xl font-mono"
                              >
                                {isFarsi ? "" : "Sign In Now"}
                              </button>
                            </motion.form>
                          ) : (
                            /* ==================== SIGN UP FORM =================== */
                            <motion.form
                              key="register-form"
                              initial={{ opacity: 0, x: 10 }}
                              animate={{ opacity: 1, x: 0 }}
                              exit={{ opacity: 0, x: -10 }}
                              onSubmit={handleRegisterSubmit}
                              className="space-y-4"
                              autoComplete="on"
                            >
                              <div className="space-y-1.5">
                                <label className="text-[9.5px] uppercase tracking-widest font-medium text-[#8A8A90] block">
                                  Username *
                                </label>
                                <input
                                  type="text"
                                  name="username"
                                  autoComplete="username"
                                  required
                                  value={regUsername}
                                  onChange={(e) =>
                                    setRegUsername(e.target.value)
                                  }
                                  placeholder="e.g. maysa_customer"
                                  className="w-full bg-[#0E0E10] border border-white/10 rounded-2xl px-5 py-3.5 text-xs font-normal focus:border-white outline-none text-white"
                                />
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                  <label className="text-[9.5px] uppercase tracking-widest font-medium text-[#8A8A90] block">
                                    {isFarsi ? "" : "First Name *"}
                                  </label>
                                  <input
                                    type="text"
                                    name="given-name"
                                    autoComplete="given-name"
                                    required
                                    value={regFirstName}
                                    onChange={(e) =>
                                      setRegFirstName(e.target.value)
                                    }
                                    placeholder={isFarsi ? "" : "e.g. Mahya"}
                                    className="w-full bg-[#0E0E10] border border-white/10 rounded-2xl px-5 py-3.5 text-xs font-normal focus:border-white outline-none text-white"
                                  />
                                </div>
                                <div className="space-y-1.5">
                                  <label className="text-[9.5px] uppercase tracking-widest font-medium text-[#8A8A90] block">
                                    {isFarsi ? "" : "Last Name *"}
                                  </label>
                                  <input
                                    type="text"
                                    name="family-name"
                                    autoComplete="family-name"
                                    required
                                    value={regLastName}
                                    onChange={(e) =>
                                      setRegLastName(e.target.value)
                                    }
                                    placeholder={isFarsi ? "" : "e.g. Maysa"}
                                    className="w-full bg-[#0E0E10] border border-white/10 rounded-2xl px-5 py-3.5 text-xs font-normal focus:border-white outline-none text-white"
                                  />
                                </div>
                              </div>

                              <div className="space-y-1.5">
                                <label className="text-[9.5px] uppercase tracking-widest font-medium text-[#8A8A90] block">
                                  {isFarsi ? "" : "Email Address *"}
                                </label>
                                <div className="relative">
                                  <span className="absolute inset-y-0 left-5 flex items-center text-slate-400">
                                    <Mail className="w-4 h-4" />
                                  </span>
                                  <input
                                    type="email"
                                    name="email"
                                    autoComplete="email"
                                    required
                                    value={regEmail}
                                    onChange={(e) =>
                                      setRegEmail(e.target.value)
                                    }
                                    placeholder="your-email@domain.com"
                                    className="w-full bg-[#0E0E10] border border-white/10 rounded-2xl pl-12 pr-5 py-3.5 text-xs font-normal tracking-wider focus:border-white outline-none text-white"
                                  />
                                </div>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                  <label className="text-[9.5px] uppercase tracking-widest font-medium text-[#8A8A90] block">
                                    {isFarsi ? "" : "Create Password *"}
                                  </label>
                                  <input
                                    type="password"
                                    name="new-password"
                                    autoComplete="new-password"
                                    required
                                    value={regPassword}
                                    onChange={(e) =>
                                      setRegPassword(e.target.value)
                                    }
                                    placeholder=""
                                    className="w-full bg-[#0E0E10] border border-white/10 rounded-2xl px-5 py-3.5 text-xs font-normal tracking-wider focus:border-white outline-none text-white font-mono"
                                  />
                                </div>
                                <div className="space-y-1.5">
                                  <label className="text-[9.5px] uppercase tracking-widest font-medium text-[#8A8A90] block">
                                    {isFarsi ? "" : "Confirm Password *"}
                                  </label>
                                  <input
                                    type="password"
                                    name="new-password-confirmation"
                                    autoComplete="new-password"
                                    required
                                    value={regConfirmPassword}
                                    onChange={(e) =>
                                      setRegConfirmPassword(e.target.value)
                                    }
                                    placeholder=""
                                    className="w-full bg-[#0E0E10] border border-white/10 rounded-2xl px-5 py-3.5 text-xs font-normal tracking-wider focus:border-white outline-none text-white font-mono"
                                  />
                                </div>
                              </div>

                              <div className="pt-2">
                                <label className="flex items-start gap-3 cursor-pointer text-[9.5px] text-slate-400 font-normal uppercase tracking-wider select-none leading-relaxed">
                                  <input
                                    type="checkbox"
                                    checked={regTerms}
                                    onChange={(e) =>
                                      setRegTerms(e.target.checked)
                                    }
                                    className="accent-white cursor-pointer mt-1"
                                  />
                                  <span>
                                    {isFarsi
                                      ? ""
                                      : "I accept the general Terms of Service and luxury return policies of Maysa Cosmetic."}
                                  </span>
                                </label>
                              </div>

                              <button
                                type="submit"
                                className="w-full bg-white text-black py-4 rounded-full text-[10.5px] font-medium tracking-[0.25em] uppercase hover:bg-slate-200 transition-all flex items-center justify-center gap-2 active:scale-95 shadow-xl pt-4"
                              >
                                {isFarsi ? "" : "Create Account"}
                              </button>
                            </motion.form>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          ) : (
            /* ====================================================================== */
            /* ======================= LOGGED-IN CUSTOMER PORTAL ==================== */
            /* ====================================================================== */
            <motion.div
              key="portal-main"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-12"
            >
              {/* SIDEBAR NAVIGATION */}
              <aside className="lg:col-span-3 space-y-8">
                {/* User Info Card */}
                <div className="p-8 bg-[#101012] border border-white/5 rounded-[36px] text-center space-y-6 relative overflow-hidden">
                  <div className="absolute top-0 left-0 right-0 h-px bg-white/20" />

                  <div className="pt-2 space-y-4">
                    <div className="space-y-1">
                      <h2 className="text-lg font-normal uppercase tracking-tight text-white font-serif">
                        {user.name}
                      </h2>
                      <p className="text-[10px] text-slate-400 font-normal truncate max-w-[200px] mx-auto">
                        {user.email}
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-white/5">
                    <button
                      onClick={logout}
                      className="text-[9px] font-medium uppercase tracking-widest text-rose-400 hover:text-rose-300 transition-colors bg-white/5 px-6 py-2 rounded-full border border-white/5"
                    >
                      {isFarsi ? "" : "Terminate Secure Session"}
                    </button>
                  </div>
                </div>

                {/* Dashboard Nav Tabs */}
                <nav className="space-y-2.5">
                  {(
                    [
                      "Overview",
                      "Orders",
                      "Addresses",
                      "Payments",
                      "Affiliate",
                    ] as const
                  ).map((tab) => {
                    const icons = {
                      Overview: UserIcon,
                      Orders: Package,
                      Addresses: MapPin,
                      Payments: CreditCard,
                      Affiliate: Share2,
                    };
                    const IconComp = icons[tab];

                    const labelsFa = {
                      Overview: "",
                      Orders: "",
                      Addresses: "",
                      Payments: "",
                      Affiliate: "",
                    };

                    return (
                      <button
                        key={tab}
                        onClick={() =>
                          tab === "Affiliate"
                            ? navigate("/affiliate")
                            : setActiveTab(tab)
                        }
                        className={`flex items-center justify-between w-full px-7 py-4.5 rounded-[22px] text-[10px] font-medium uppercase tracking-[0.2em] transition-all duration-300 ${
                          activeTab === tab
                            ? "bg-white text-black font-medium shadow-xl scale-[1.02]"
                            : "bg-[#101012]/50 text-slate-400 border border-white/5 hover:text-white hover:bg-white/5"
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <IconComp className="w-3.5 h-3.5" />
                          {isFarsi ? labelsFa[tab] : tab}
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-current" />
                      </button>
                    );
                  })}
                </nav>
              </aside>

              {/* MAIN PORTAL AREA */}
              <main className="lg:col-span-9 space-y-10" id="portal-dashboard">
                {/* Dynamic Title Headers */}
                <header className="flex justify-between items-end border-b border-white/5 pb-6">
                  <div className="space-y-1">
                    <p className="text-[9px] uppercase tracking-[0.25em] text-white font-normal">
                      {isFarsi ? "" : "AUTHORIZED MAYSA PROFILE"}
                    </p>
                    <h1 className="text-3xl font-medium uppercase tracking-tight italic font-serif">
                      {isFarsi
                        ? activeTab === "Overview"
                          ? ""
                          : activeTab === "Orders"
                            ? ""
                            : activeTab === "Addresses"
                              ? ""
                              : activeTab === "Affiliate"
                                ? ""
                                : ""
                        : activeTab}
                    </h1>
                  </div>
                  <Zap className="w-5 h-5 text-white animate-pulse" />
                </header>

                {/* TAB RENDERING WITH FADE-IN */}
                <AnimatePresence mode="wait">
                  {activeTab === "Overview" && (
                    /* ====================================================================== */
                    /* ============================ OVERVIEW TAB ============================ */
                    /* ====================================================================== */
                    <motion.div
                      key="overview-tab"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="space-y-8 animate-in fade-in duration-300"
                    >
                      {/* Grid Stats */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="p-8 bg-gradient-to-br from-[#101012] to-black border border-white/5 rounded-3xl space-y-3 relative overflow-hidden">
                          <div className="absolute top-4 right-4 text-white bg-white/10 p-2 rounded-xl border border-white/20">
                            <Crown className="w-4 h-4" />
                          </div>
                          <p className="text-[10px] uppercase tracking-widest font-medium text-slate-400">
                            {isFarsi ? "" : "Email verification"}
                          </p>
                          <p className="text-4xl font-normal tracking-tight text-white">
                            {user.emailVerified ? "Verified" : "Pending"}{" "}
                            <span className="text-xs text-white font-normal font-mono"></span>
                          </p>
                          <p className="text-[9.5px] text-slate-400 font-normal uppercase">
                            {isFarsi ? "" : "Required before checkout"}
                          </p>
                        </div>

                        <div className="p-8 bg-gradient-to-br from-[#101012] to-black border border-white/5 rounded-3xl space-y-3 relative overflow-hidden">
                          <div className="absolute top-4 right-4 text-rose-500 bg-rose-500/10 p-2 rounded-xl border border-rose-500/20">
                            <Package className="w-4 h-4" />
                          </div>
                          <p className="text-[10px] uppercase tracking-widest font-medium text-slate-400">
                            {isFarsi ? "" : "Handcrafted Bags Orders"}
                          </p>
                          <p className="text-4xl font-normal tracking-tight text-white">
                            {userOrders.length}{" "}
                            <span className="text-xs text-white font-normal font-mono">
                              BAGS
                            </span>
                          </p>
                          <p className="text-[9.5px] text-slate-400 font-normal uppercase">
                            {isFarsi ? "" : "Real orders from your account"}
                          </p>
                        </div>

                        <div className="p-8 bg-gradient-to-br from-[#101012] to-black border border-white/5 rounded-3xl space-y-3 relative overflow-hidden">
                          <div className="absolute top-4 right-4 text-white bg-white/10 p-2 rounded-xl border border-white/20">
                            <ShieldCheck className="w-4 h-4" />
                          </div>
                          <p className="text-[10px] uppercase tracking-widest font-medium text-slate-400">
                            {isFarsi ? "" : "Account Status"}
                          </p>
                          <p className="text-2xl font-medium tracking-tight text-white uppercase italic font-serif">
                            {isFarsi ? "" : "Active"}
                          </p>
                          <p className="text-[9.5px] text-slate-400 font-normal uppercase">
                            {isFarsi ? "" : "Registered account // Active"}
                          </p>
                        </div>
                      </div>

                      {/* Welcome message with generous layout */}
                      <div className="p-8 md:p-12 bg-white/[0.01] border border-white/5 rounded-[36px] space-y-4">
                        <div className="flex items-center gap-3">
                          <CheckCircle2 className="w-6 h-6 text-white" />
                          <h3 className="text-lg font-medium uppercase tracking-tight font-serif text-white">
                            {isFarsi
                              ? `ШЇШ±Щ€ШЇШЊ ШіШ±Ъ©Ш§Ш± Ш®Ш§Щ†Щ… ${user.name} Ш®Щ€Шґ ШўЩ…ШЇЫЊШЇ.`
                              : `Welcome Back, ${user.name}`}
                          </h3>
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed max-w-3xl">
                          {isFarsi ? (
                            <>
                              ШґЩ…Ш§ Щ€Ш§Ш±ШЇ **ЩѕЩ€Ш±ШЄШ§Щ„ Ш§Ш®ШЄШµШ§ШµЫЊ Щ€
                              ЩѕЩ†Щ„ Ъ©Ш§Ш±ШЁШ±ЫЊ Ш®Ш±ЫЊШЇШ§Ш±Ш§Щ† Щ…Ш§ЫЊШіШ§**
                              ШґШЇЩ‡вЂЊШ§ЫЊШЇ. Ш§ЫЊЩ†Ш¬Ш§ Щ…ЫЊвЂЊШЄЩ€Ш§Щ†ЫЊШЇ
                              ШўШ®Ш±ЫЊЩ† Щ€Ш¶Ш№ЫЊШЄ ШЇЩ€Ш®ШЄШЊ
                              ЫЊШ±Ш§Щ‚вЂЊШўЩ„Ш§ШЄШЊ ШўШіШЄШ± ШЇЩ€ШІЫЊ Щ€
                              Ш¬Ш§ШЁШ¬Ш§ЫЊЫЊ ШЁЫЊЩ†вЂЊШ§Щ„Щ…Щ„Щ„ЫЊ
                              Ъ©ЫЊЩЃвЂЊЩ‡Ш§ЫЊ Щ…ШіШ§ЩЃШ±ШЄЫЊ Щ€ ШЁЫЊЩ€ШЄЫЊ
                              ШіЩЃШ§Ш±ШґЫЊ Ш®Щ€ШЇ Ш±Ш§ Ш±ШµШЇ Ъ©Щ†ЫЊШЇ. Ш§ШІ
                              Ш·Ш±ЫЊЩ‚ Ъ†ШЄ Ъ©Ш§Щ†ШіЫЊШ¬Ш±ЫЊ ЩЃШ№Ш§Щ„ ШЇШ±
                              ЪЇЩ€ШґЩ‡ ШЄШµЩ€ЫЊШ±ШЊ Щ‡Ш± Щ„Ш­ШёЩ‡
                              Щ…ЫЊвЂЊШЄЩ€Ш§Щ†ЫЊШЇ ШЇШ±Ш®Щ€Ш§ШіШЄ
                              ШґШ®ШµЫЊвЂЊШіШ§ШІЫЊ ЩЃЩ„ШІ ШіШ±ШІЫЊЩѕ ЫЊШ§
                              Ш­Ъ©Ш§Ъ© Щ„ЫЊШІШ±ЫЊ Ш±Ш§ ШЁШ§ Щ‡Щ…Ъ©Ш§Ш±Ш§Щ† Щ…Ш§
                              ШЇШ± Щ„Щ†ШЇЩ† Щ…Ш·Ш±Ш­ ЩЃШ±Щ…Ш§ЫЊЫЊШЇ.
                            </>
                          ) : (
                            <>
                              You are viewing the Maysa profile connected to
                              your signed-in account. Orders, address details,
                              and affiliate settings are saved securely for your
                              account.
                            </>
                          )}
                        </p>
                      </div>

                      {/* Historical Activity Logs */}
                      <div className="space-y-4">
                        <h4 className="text-xs font-medium uppercase tracking-widest text-slate-400">
                          {isFarsi ? "" : "Dynamic Security & Log Handshakes"}
                        </h4>
                        <div className="bg-[#101012] border border-white/5 rounded-3xl overflow-hidden divide-y divide-white/5">
                          {(activityLogs.length
                            ? activityLogs
                            : [
                                {
                                  time: "-",
                                  desc: "No account activity yet",
                                },
                              ]
                          ).map((log, idx) => (
                            <div
                              key={idx}
                              className="p-5 flex justify-between items-center text-[10.5px] font-normal text-slate-400 uppercase tracking-wider"
                            >
                              <span className="flex items-center gap-3">
                                <Clock className="w-3.5 h-3.5 text-white" />
                                <span>{log.desc}</span>
                              </span>
                              <span className="font-mono text-[9px] text-[#555]">
                                {log.time}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {activeTab === "Orders" && (
                    /* ====================================================================== */
                    /* ============================= ORDERS TAB ============================= */
                    /* ====================================================================== */
                    <motion.div
                      key="orders-tab"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="space-y-6"
                    >
                      {userOrders.length === 0 ? (
                        <div className="bg-[#101012] border border-white/5 p-8 rounded-[36px] text-center space-y-3">
                          <Package className="w-8 h-8 text-white mx-auto" />
                          <p className="text-xs text-slate-400 font-normal uppercase tracking-widest">
                            No orders yet. Select a Maysa cosmetic bag and
                            complete the dedicated checkout page.
                          </p>
                        </div>
                      ) : (
                        userOrders.map((order) => (
                          <div
                            key={order.id}
                            className="bg-[#101012] border border-white/5 p-8 rounded-[36px] grid grid-cols-1 md:grid-cols-12 gap-8 items-center hover:border-white/15 transition-all"
                          >
                            <div className="md:col-span-3">
                              <div className="aspect-square bg-black rounded-2xl overflow-hidden border border-white/10 p-1 relative">
                                <img
                                  src={order.image}
                                  className="w-full h-full object-cover rounded-xl filter grayscale contrast-125"
                                  alt="Order product"
                                />
                                <span className="absolute bottom-3 left-3 bg-black/80 px-2.5 py-1 rounded text-[8px] font-mono tracking-widest text-white uppercase border border-white/5">
                                  HANDSTITCHED
                                </span>
                              </div>
                            </div>

                            <div className="md:col-span-6 space-y-3">
                              <span className="text-[10px] bg-white/5 text-slate-400 px-3 py-1 rounded-full border border-white/10 font-mono">
                                ID: {order.id} // {order.date}
                              </span>

                              <h3 className="text-base font-medium uppercase tracking-tight text-white font-serif">
                                {order.product}
                              </h3>
                              <p className="text-[10.5px] text-slate-400 leading-normal">
                                {order.spec}
                              </p>

                              <div className="flex gap-4 pt-1">
                                <div className="text-[10px]">
                                  <span className="text-slate-400 uppercase block font-medium">
                                    {isFarsi ? "" : "Subtotal Value"}
                                  </span>
                                  <span className="font-mono font-medium text-white text-xs">
                                    {order.price}
                                  </span>
                                </div>
                                <div className="text-[10px] border-l border-white/10 pl-4">
                                  <span className="text-slate-400 uppercase block font-medium">
                                    {isFarsi ? "" : "Dispatch Tracking No"}
                                  </span>
                                  <span className="font-mono font-medium text-white text-xs flex items-center gap-1">
                                    {order.tracking}
                                    <ExternalLink className="w-3 h-3 text-white" />
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="md:col-span-3 text-right space-y-2">
                              <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 px-4.5 py-2 rounded-full">
                                <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                                <span className="text-[9.5px] font-medium uppercase tracking-widest text-white">
                                  {order.status}
                                </span>
                              </div>
                              <span className="text-[8.5px] uppercase tracking-widest text-[#555] block font-normal">
                                Updated: Today // 2 Hours Ago
                              </span>
                            </div>
                          </div>
                        ))
                      )}
                    </motion.div>
                  )}

                  {activeTab === "Addresses" && (
                    /* ====================================================================== */
                    /* ============================ DETAILS/ADDRESSES ======================== */
                    /* ====================================================================== */
                    <motion.div
                      key="addresses-tab"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="bg-[#101012] border border-white/5 rounded-[40px] p-8 md:p-12 space-y-8"
                    >
                      <div className="space-y-1">
                        <h3 className="text-lg font-medium uppercase tracking-tight text-white font-serif">
                          {isFarsi
                            ? ""
                            : "Maysa Luxury Dispatch Address Details"}
                        </h3>
                        <p className="text-xs text-slate-400 leading-normal">
                          {isFarsi
                            ? ""
                            : "Modify your core registered country profile and postal courier hub parameters for correct safe delivery."}
                        </p>
                      </div>

                      {formError && (
                        <p role="alert" className="text-sm text-red-300">
                          {formError}
                        </p>
                      )}
                      {addressSaved && (
                        <div className="p-4 bg-white/10 border border-white/30 rounded-2xl flex items-center gap-3 text-white text-[10.5px] font-normal animate-pulse">
                          <CheckCircle2 className="w-4 h-4 text-white flex-shrink-0" />
                          <span>
                            {isFarsi
                              ? ""
                              : "Your delivery address has been saved."}
                          </span>
                        </div>
                      )}

                      <form onSubmit={handleSaveAddress} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-2">
                            <label className="text-[9.5px] uppercase tracking-widest font-medium text-slate-400 block">
                              {isFarsi ? "" : "Recipient Full Name *"}
                            </label>
                            <input
                              type="text"
                              required
                              value={shippingRecipient}
                              onChange={(e) =>
                                setShippingRecipient(e.target.value)
                              }
                              className="w-full bg-[#0B0B0C] border border-white/10 rounded-2xl px-5 py-3.5 text-xs font-normal tracking-wider text-white focus:border-white outline-none transition-all"
                            />
                          </div>

                          <div className="space-y-2">
                            <label className="text-[9.5px] uppercase tracking-widest font-medium text-slate-400 block">
                              {isFarsi
                                ? ""
                                : "Street Line & Monogram Address *"}
                            </label>
                            <input
                              type="text"
                              required
                              value={shippingStreet}
                              onChange={(e) =>
                                setShippingStreet(e.target.value)
                              }
                              className="w-full bg-[#0B0B0C] border border-white/10 rounded-2xl px-5 py-3.5 text-xs font-normal tracking-wider text-white focus:border-white outline-none transition-all"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-2">
                            <label className="text-[9.5px] uppercase tracking-widest font-medium text-slate-400 block">
                              {isFarsi ? "" : "Destined City *"}
                            </label>
                            <input
                              type="text"
                              required
                              value={shippingCity}
                              onChange={(e) => setShippingCity(e.target.value)}
                              className="w-full bg-[#0B0B0C] border border-white/10 rounded-2xl px-5 py-3.5 text-xs font-normal tracking-wider text-white focus:border-white outline-none transition-all"
                            />
                          </div>

                          <div className="space-y-2">
                            <label className="text-[9.5px] uppercase tracking-widest font-medium text-slate-400 block">
                              {isFarsi ? "" : "County / UK Region *"}
                            </label>
                            <input
                              type="text"
                              required
                              value={shippingCounty}
                              onChange={(e) =>
                                setShippingCounty(e.target.value)
                              }
                              className="w-full bg-[#0B0B0C] border border-white/10 rounded-2xl px-5 py-3.5 text-xs font-normal tracking-wider text-white focus:border-white outline-none transition-all"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-2">
                            <label className="text-[9.5px] uppercase tracking-widest font-medium text-slate-400 block">
                              {isFarsi ? "" : "Postal Zip Code *"}
                            </label>
                            <input
                              type="text"
                              required
                              value={shippingZip}
                              onChange={(e) => setShippingZip(e.target.value)}
                              className="w-full bg-[#0B0B0C] border border-white/10 rounded-2xl px-5 py-3.5 text-xs font-normal tracking-wider text-white focus:border-white outline-none transition-all font-mono"
                            />
                          </div>

                          <div className="space-y-2">
                            <label className="text-[9.5px] uppercase tracking-widest font-medium text-slate-400 block">
                              {isFarsi ? "" : "Secure Contact Telephone *"}
                            </label>
                            <input
                              type="text"
                              required
                              value={shippingPhone}
                              onChange={(e) => setShippingPhone(e.target.value)}
                              className="w-full bg-[#0B0B0C] border border-white/10 rounded-2xl px-5 py-3.5 text-xs font-normal tracking-wider text-white focus:border-white outline-none transition-all font-mono"
                            />
                          </div>
                        </div>

                        <button
                          type="submit"
                          className="bg-white text-black px-10 py-4.5 rounded-full text-[10px] font-medium tracking-[0.2em] uppercase hover:bg-slate-200 transition-all flex items-center justify-center gap-2 shadow-xl"
                        >
                          <Check className="w-3.5 h-3.5" />
                          {isFarsi ? "" : "Confirm & Persist Address"}
                        </button>
                      </form>
                    </motion.div>
                  )}

                  {activeTab === "Payments" && (
                    <motion.div
                      key="payments-tab"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-[#101012] border border-white/10 rounded-[35px] p-8 space-y-6"
                    >
                      <h3 className="text-sm uppercase tracking-widest">
                        Payments and transaction history
                      </h3>
                      <p className="text-sm text-slate-400">
                        PayPal manages payment details during checkout. MAYSA
                        does not collect or store card numbers. Only
                        server-recorded transactions appear below.
                      </p>
                      {userPayments.length ? (
                        userPayments.map((payment) => (
                          <div
                            key={payment.id}
                            className="rounded-2xl border border-white/10 p-4 text-sm"
                          >
                            <p>
                              {payment.orderId} | {payment.method} |{" "}
                              {payment.amount}
                            </p>
                            <p>
                              {payment.status} | {payment.date}
                            </p>
                          </div>
                        ))
                      ) : (
                        <p className="text-sm text-slate-400">
                          No payment transactions recorded.
                        </p>
                      )}
                    </motion.div>
                  )}

                  {activeTab === "Affiliate" && (
                    <motion.div
                      key="affiliate-tab"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-[#101012] border border-white/10 rounded-[35px] p-8 space-y-6"
                    >
                      <h3 className="text-sm uppercase tracking-widest">
                        MAYSA affiliate account
                      </h3>
                      <p className="text-sm text-slate-400">
                        Submit your application and view approval status,
                        referral code and verified sales in the affiliate
                        portal.
                      </p>
                      <a
                        href="/affiliate"
                        className="inline-block bg-white text-black rounded-full px-6 py-3 text-sm"
                      >
                        Open affiliate account
                      </a>
                    </motion.div>
                  )}
                </AnimatePresence>
              </main>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default UserPortal;
