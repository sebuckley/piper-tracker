import { useEffect, useState } from "react";
import { HashRouter, Routes, Route, Navigate, Outlet, useNavigate } from "react-router-dom";
import HoldScreen2 from "./components/reusable/HoldScreen2";
// import { FaUserLock } from "react-icons/fa";
// import { FaSpinner } from "react-icons/fa"

import { useAppStore } from "@/store/useAppStore";

import useScreenSize from "./utils/useScreenSize";

import Login from "./components/Login";
import PrivacyPolicy from "./components/PrivacyPolicy";
import TermsOfService from "./components/TermsOfService";
import Support from "./components/Support";
import Landing from "./components/Landing";
import Register from "./components/Register";
import { useFirebaseEmulators } from "./hooks/firebaseConfig";
import Profile from "./components/Profile";
import Header from "./components/Header";
import NavigationTabs from "./components/navigation/Tabs";

import Dashboard from "./components/Dashboard";
import { StarsHome, GiveStar, AllRecognition, RecognitionSummary, SportsRecognition } from "./components/Stars";
import AddBehaviour from "./components/AddBehaviour";
import AddAchievement from "./components/AddAchievement";
import SportsClasses from "./components/SportsClasses";
import Rewards from "./components/Rewards";
import CalendarPage from "./components/Calender";
import CalendarSourcesPage from "./components/CalendarSources";

import Settings from "./components/Settings";
import BehaviourSettings from "./components/settings/BehaviourSettings";
import AchievementSettings from "./components/settings/AchievementSettings";
import RewardsSettings from "./components/settings/RewardSettings";
import DeviceSettings from "./components/settings/DeviceManagement";
import FamilySettings from "./components/settings/FamilySettings";
import FamilyInvitation from "./components/settings/FamilyInvitation";
import ChildManager from "./components/settings/ChildManager";
import TesterInvitations from "./components/settings/TesterInvitations";
import InvitationGenerator from "./components/settings/InvitationGenerator";
import BankAccountSettings from "./components/settings/BankAccountSettings";

import AdminPanel from "./components/settings/AdminPanel"
import DevSettings from "./components/settings/DevSettings";
import AdminApproveSports from "./components/settings/AdminApproveSports";
import AdminApproveClubs from "./components/settings/AdminApproveClubs";
import AdminApproveSkills from "./components/settings/AdminApproveSkills";
import AdminApproveRoutines from "./components/settings/AdminApproveRoutines";
import AdminApproveCategories from "./components/settings/AdminApproveCategories";
import AdminApproveRewards from "./components/settings/AdminApproveRewards";
import AdminTemplatesList from "./components/settings/AdminTemplatesList";
import AdminTemplateEditor from "./components/settings/AdminTemplateEditor"

import AddSport from "./components/sports/AddSport";
import SportsDetails from "./components/sports/SportsDetails";
import SportsManage from "./components/sports/SportsManage/SportsManage";
import SportsCategories from "./components/sports/SportsCategories";
import CategoryManage from "./components/sports/CategoryManage";
import ManageSkillsPage from "./components/sports/skills/SkillsManage";
import RoutineManage from "./components/sports/skills/routines/RoutineManage";
import SessionFeedback from "./components/sports/SessionFeedback";
import SessionHistory from "./components/sports/SessionHistory";

import BankAccounts from "./components/bank/BankAccount";
import BankAccountHistory from "./components/bank/BankAccountHistory";
import SavingsGoals from "./components/bank/SavingGoals";

import Chores from "./components/chores/Chores";

import FooterPublic from "./components/FooterPublic";
import FeedbackWidget from "./components/feedback/FeedbackWidget";
import FeedbackAdmin from "./components/feedback/FeedbackAdmin";
import { isSuperAdminUser } from "./utils/adminAccess";
import useActivityHeartbeat from "./hooks/useActivityHeartbeat";
import AdminUsers from "./components/settings/AdminUsers";

async function logLoginStep(label, action) {
  const start = Date.now();
  console.info(`[Login] ${label}: started`);
  const warning = setTimeout(() => {
    console.warn(`[Login] ${label}: still waiting after 10 seconds`);
  }, 10000);

  try {
    const result = await action();
    if (result === false) {
      console.warn(`[Login] ${label}: did not complete (${Date.now() - start}ms)`);
    } else {
      console.info(`[Login] ${label}: completed in ${Date.now() - start}ms`);
    }
    return result;
  } catch (error) {
    const code = typeof error?.code === "string" && /^[\w/-]+$/.test(error.code)
      ? error.code
      : "unknown";
    console.error(`[Login] ${label}: failed after ${Date.now() - start}ms (code: ${code})`);
    throw error;
  } finally {
    clearTimeout(warning);
  }
}

function withTimeout(label, action, timeoutMs = 25000) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`${label} timed out. Check your connection and retry.`));
    }, timeoutMs);
  });
  return Promise.race([Promise.resolve().then(action), timeout])
    .finally(() => clearTimeout(timer));
}

function EditableRoutes() {
  const isViewer = useAppStore(s => s.isViewer());
  return isViewer ? <Navigate to="/" replace /> : <Outlet />;
}

function SuperAdminRoutes() {
  const user = useAppStore(s => s.user);
  const adminProfile = useAppStore(s => s.adminProfile);
  return isSuperAdminUser(user, adminProfile)
    ? <Outlet />
    : <Navigate to="/settings" replace />;
}

function LocalRegistration() {
  const navigate = useNavigate();
  if (!useFirebaseEmulators) return <Navigate to="/login" replace />;
  return <Register
    onBack={() => navigate("/login")}
    onRegistered={registeredEmail => navigate("/login", { replace: true, state: { registeredEmail } })}
  />;
}

function InvitedRegistration() {
  const navigate = useNavigate();
  if (import.meta.env.VITE_INVITED_REGISTRATION_ENABLED !== "true") return <Navigate to="/login" replace />;
  return <Register invited
    onBack={() => navigate("/login")}
    onRegistered={registeredEmail => navigate("/login", { replace: true, state: { registeredEmail, invited: true } })}
  />;
}

function PublicPages() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/terms" element={<TermsOfService />} />
        <Route path="/support" element={<Support />} />
        <Route path="/login" element={<Login />} />
        <Route path="/local-registration" element={<LocalRegistration />} />
        <Route path="/invite/register" element={<InvitedRegistration />} />
        <Route path="*" element={<Login />} />
      </Routes>
    </HashRouter>
  );
}


export default function App() {
  const [initialization, setInitialization] = useState({ user: null, error: null, ready: false });
  const [initializationAttempt, setInitializationAttempt] = useState(0);
  const [familyInvitationKey, setFamilyInvitationKey] = useState(() =>
    /^#\/family-invite\/([A-Za-z0-9_-]{43})$/.exec(window.location.hash)?.[1] || null
  );
  // Unified store: auth + user + family + children + devices + KV
  const user = useAppStore(s => s.user);
  const authLoading = useAppStore(s => s.authLoading);
  const initAuth = useAppStore(s => s.initAuth);
  useActivityHeartbeat(Boolean(user));

  useEffect(() => {
    const readInvitation = () => setFamilyInvitationKey(
      /^#\/family-invite\/([A-Za-z0-9_-]{43})$/.exec(window.location.hash)?.[1] || null
    );
    window.addEventListener("hashchange", readInvitation);
    return () => window.removeEventListener("hashchange", readInvitation);
  }, []);


  const activeChild = useAppStore(s => s.activeChild);
  const isViewer = useAppStore(s => s.isViewer());
  const isEditor = useAppStore(s => s.isEditor());
  const isOwner = useAppStore(s => s.isOwner());

  const { isLarge } = useScreenSize();

  // Loaders
  const loadUserIdentity = useAppStore(s => s.loadUserIdentity);
  const loadFamilyGroup = useAppStore(s => s.loadFamilyGroup);
  const loadChildrenFromFamilyGroup = useAppStore(s => s.loadChildrenFromFamilyGroup);
  const loadDevicesFromFamilyGroup = useAppStore(s => s.loadDevicesFromFamilyGroup);
  const refreshDeviceRecord = useAppStore(s => s.refreshDeviceRecord);
  const loadActiveChildOnLogin = useAppStore(s => s.loadActiveChildOnLogin);

  const loadFromKV = useAppStore(s => s.loadFromKV);
  const loadDefaultSports = useAppStore(s => s.loadDefaultSports);
  const loadingData = useAppStore(s => s.loadingData);
  const loadedTrackerChildId = useAppStore(s => s.loadedTrackerChildId);
  const trackerLoadError = useAppStore(s => s.trackerLoadError);
  const trackerSaveError = useAppStore(s => s.trackerSaveError);
  const trackerPendingSaves = useAppStore(s => s.trackerPendingSaves);
  const familyGroupId = useAppStore(s => s.familyGroupId);
  const deviceId = useAppStore(s => s.deviceId);
  const [exportError, setExportError] = useState("");

  useEffect(() => {
    if (!trackerSaveError && !trackerPendingSaves) return;
    const warn = event => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [trackerSaveError, trackerPendingSaves]);

  // Init auth listener
  useEffect(() => {
    console.info("[Login] Initializing device and authentication listener");
    useAppStore.getState().initDevice();
    initAuth();
  }, [initAuth]);

  // Load Firestore + KV after login
  useEffect(() => {
    if (!user || familyInvitationKey) {
      console.info("[Login] Waiting for a signed-in user before loading account data");
      return;
    }

    const uid = user.uid;
    let cancelled = false;
    (async () => {
      setInitialization({ user, error: null, ready: false });
      let step = "account data";
      try {
        step = "identity";
        await logLoginStep("Load user identity", () => withTimeout("Loading your identity", () => loadUserIdentity(uid)));
        if (!useAppStore.getState().userProfile?.uid) {
          throw new Error("User profile was not found.");
        }
        step = "family";
        await logLoginStep("Load family group", () => withTimeout("Loading your family", () => loadFamilyGroup(uid)));
        if (!useAppStore.getState().familyGroupId) {
          throw new Error("No family group is available.");
        }
        step = "family data";
        await Promise.all([
          logLoginStep("Load children", () => withTimeout("Loading children", () => loadChildrenFromFamilyGroup())),
          logLoginStep("Load devices", () => withTimeout("Loading devices", () => loadDevicesFromFamilyGroup())),
          logLoginStep("Load sport templates", () => withTimeout("Loading sport templates", () => loadDefaultSports()))
        ]);
        await logLoginStep("Refresh device record", () => withTimeout("Updating this device", () => refreshDeviceRecord(uid)));
        const selectedChild = await logLoginStep("Select active child", () => loadActiveChildOnLogin());
        if (!cancelled) setInitialization({ user, error: null, ready: true, onboarding: !selectedChild });
      } catch (error) {
        console.error("[Login] Account initialization stopped; see the failed step above");
        if (!cancelled) setInitialization({
          user,
          error: error?.message || (
            step === "family data"
              ? "Could not load your family data. Check your connection and retry."
              : "Could not load your account data. Check your connection and retry."
          ),
          ready: false
        });
      }
    })();
    return () => { cancelled = true; };
  }, [user, familyInvitationKey, initializationAttempt, loadUserIdentity, loadFamilyGroup, loadChildrenFromFamilyGroup,
    loadDevicesFromFamilyGroup, refreshDeviceRecord, loadActiveChildOnLogin, loadDefaultSports]);

  // Reload KV when active child changes
  useEffect(() => {
    if (!activeChild || !user || initialization.user !== user || !initialization.ready || initialization.onboarding) return;
    logLoginStep("Load tracker state after child selection", () =>
      withTimeout("Loading the selected child's tracker", () => loadFromKV(activeChild), 35000)
    )
      .then(loaded => {
        if (loaded === false) console.error("[Login] Selected child's tracker state was not loaded; see KV diagnostics above");
      })
      .catch(() => {
        console.error("[Login] Selected child's tracker state failed to load; see the failed step above");
        useAppStore.setState({
          loadingData: false,
          trackerLoadError: "Loading the selected child's tracker took too long. Check your connection, then retry."
        });
      });
  }, [activeChild, user, initialization, loadFromKV]);

  useEffect(() => {
    if (!user || !familyGroupId || !deviceId) return;
    return useAppStore.getState().watchCurrentDevice();
  }, [user, familyGroupId, deviceId]);

  useEffect(() => {
    if (!user || !familyGroupId || !activeChild) return;
    return useAppStore.getState().watchRewardRequests();
  }, [user, familyGroupId, activeChild]);

  useEffect(() => {
    if (!user || !familyGroupId || !activeChild) return;
    return useAppStore.getState().watchActiveChildSettings();
  }, [user, familyGroupId, activeChild]);

  if (authLoading) return <HoldScreen2
      title="Logging You In"
      subtitle="Please wait a moment while we prepare your personalised planner."
  
    />;

  if (familyInvitationKey) return <FamilyInvitation invitationKey={familyInvitationKey} user={user} onComplete={() => {
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}#/`);
    setInitialization({ user: null, error: null, ready: false });
    setFamilyInvitationKey(null);
  }} />;

  if (!user) return <PublicPages />;

  if (trackerSaveError) return (
    <div className="container mt-5" style={{ maxWidth: "600px" }}>
      <div className="alert alert-danger" role="alert">
        <h2 className="h5">Tracker changes could not be saved</h2>
        <p>{trackerSaveError.message}</p>
        <p>Your changes are still in this browser session. Download an encrypted recovery copy before leaving or discarding them. Recovery has only been tested with synthetic data; contact an administrator for help.</p>
        {exportError && <p role="alert">{exportError}</p>}
        <div className="d-flex gap-2 flex-wrap">
          <button className="btn btn-primary" onClick={async () => {
            try {
              const content = await useAppStore.getState().exportUnsavedTracker();
              const url = URL.createObjectURL(new Blob([content], { type: "application/json" }));
              const link = document.createElement("a");
              link.href = url;
              link.download = "piper-unsaved-trackers.json";
              link.click();
              URL.revokeObjectURL(url);
              setExportError("");
            } catch {
              setExportError("Could not export the unsaved changes. Check that you are signed in as the account that made them, and contact an administrator.");
            }
          }}>Download encrypted recovery copy</button>
          <button className="btn btn-outline-danger" disabled={trackerPendingSaves > 0} onClick={() => {
            if (!window.confirm("Discard all unsaved changes in this session and reload the saved tracker?")) return;
            try {
              useAppStore.getState().discardUnsavedTracker();
              if (activeChild) loadFromKV(activeChild);
              setExportError("");
            } catch (error) {
              setExportError(error.message);
            }
          }}>Discard changes and reload</button>
          <button className="btn btn-outline-secondary" onClick={() => useAppStore.getState().logout()}>Sign out</button>
        </div>
      </div>
    </div>
  );

  if (initialization.user !== user || (!initialization.ready && !initialization.error)) return <HoldScreen2
      title="Loading Your Data"
      subtitle="Preparing your family and tracker."
    />;

  if (initialization.error) return (
    <div className="container mt-5" style={{ maxWidth: "600px" }}>
      <div className="alert alert-danger" role="alert">
        <h2 className="h5">Unable to initialize your account</h2>
        <p>{initialization.error}</p>
        {import.meta.env.DEV && <p>For local development, start the Worker in another terminal with <code>{useFirebaseEmulators ? "npm run worker:dev:emulators" : "npm run worker:dev"}</code>{useFirebaseEmulators ? " so it uses the same Firebase emulators as the app" : ""}.</p>}
        <div className="d-flex gap-2">
          <button className="btn btn-primary" onClick={() => setInitializationAttempt(attempt => attempt + 1)}>Retry</button>
          <button className="btn btn-outline-secondary" onClick={() => useAppStore.getState().logout()}>Sign out</button>
        </div>
      </div>
    </div>
  );

  if (initialization.onboarding || !activeChild) return (
    <HashRouter>
      <div className="container mt-4">
        {isViewer
          ? <div className="alert alert-info">No child has been added yet. Ask a family owner or editor to add one.</div>
          : <ChildManager onboarding onContinue={() => setInitialization(current => ({ ...current, onboarding: false }))} />}
        <InvitationGenerator />
        <button className="btn btn-outline-secondary" onClick={() => useAppStore.getState().logout()}>Sign out</button>
      </div>
    </HashRouter>
  );

  if (trackerLoadError) return (
    <div className="container mt-5" style={{ maxWidth: "600px" }}>
      <div className="alert alert-danger" role="alert">
        <h2 className="h5">Unable to load saved data</h2>
        <p>{trackerLoadError}</p>
        <p>Changes are blocked to protect the saved data. Check the browser console for details.</p>
        <div className="d-flex gap-2">
          <button className="btn btn-primary" onClick={() => loadFromKV(activeChild)}>Retry</button>
          <button className="btn btn-outline-secondary" onClick={() => useAppStore.getState().logout()}>Sign out</button>
        </div>
      </div>
    </div>
  );

  if (loadingData || loadedTrackerChildId !== activeChild) return  <HoldScreen2
      title="Loading Your Data"
      subtitle="Fetching your latest progress, achievements and routines."
    />;

  return (
    <HashRouter>
      <Header />

      <div
        style={{
          minHeight: "100vh",
          backgroundColor: "#ffffff",
          padding: "20px"
        }}
      >
        {isLarge && (
          <NavigationTabs
            isViewer={isViewer}
            isEditor={isEditor}
            isOwner={isOwner}
          />
        )}

        <div
          className="container"
          style={{
            maxWidth: "1200px",
            backgroundColor: "white",
            borderRadius: "16px",
            padding: "24px"
          }}
        >
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/stars" element={<StarsHome />} />
            <Route path="/stars/all" element={<AllRecognition />} />
            <Route path="/stars/summary" element={<RecognitionSummary />} />
            <Route path="/stars/sports/history" element={<SportsRecognition kind="history" />} />
            <Route path="/login" element={<Navigate to="/" replace />} />
            <Route path="/local-registration" element={<Navigate to="/" replace />} />
            <Route path="/invite/register" element={<Navigate to="/" replace />} />
            <Route path="/behaviour" element={<AddBehaviour />} />
            <Route path="/achievement" element={<AddAchievement />} />
            <Route path="/sports" element={<SportsClasses />} />
            <Route path="/rewards" element={<Rewards />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/add-calendar" element={<CalendarSourcesPage />} />

            <Route element={<EditableRoutes />}>
            <Route path="/stars/give" element={<GiveStar />} />
            <Route path="/stars/sports/feedback" element={<SportsRecognition kind="feedback" />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/settings/behaviour" element={<BehaviourSettings />} />
            <Route path="/settings/achievements" element={<AchievementSettings />} />
            <Route path="/settings/rewards" element={<RewardsSettings />} />
            <Route path="/settings/device" element={<DeviceSettings />} />
            <Route path="/settings/family" element={<FamilySettings />} />
            <Route path="/settings/child" element={<ChildManager />} />
            <Route path="/settings/bank" element={<BankAccountSettings />} />
            <Route path="/settings/tester-invitations" element={<TesterInvitations />} />

            <Route element={<SuperAdminRoutes />}>
              <Route path="/settings/admin" element={<AdminPanel />} />
              <Route path="/settings/admin/feedback" element={<FeedbackAdmin />} />
              <Route path="/settings/admin/users" element={<AdminUsers />} />
              <Route path="/settings/admin/approve-sports" element={<AdminApproveSports />} />
              <Route path="/settings/admin/approveskills" element={<AdminApproveSkills />} />
              <Route path="/settings/admin/approveroutines" element={<AdminApproveRoutines />} />
              <Route path="/settings/admin/approvecategories" element={<AdminApproveCategories />} />
              <Route path="/settings/admin/approverewards" element={<AdminApproveRewards />} />
              <Route path="/settings/admin/approveclubs" element={<AdminApproveClubs />} />
              {import.meta.env.DEV && (
              <>
                <Route path="/settings/admin/dev" element={<DevSettings />} />
                <Route path="/settings/admin/templates" element={<AdminTemplatesList />} />
                <Route path="/settings/admin/template/:templateId" element={<AdminTemplateEditor />} />
              </>
              )}
            </Route>

            <Route path="/profile" element={<Profile />} />

            <Route path="/sports/add" element={<AddSport />} />
            <Route path="/sports/:id/manage" element={<SportsManage />} />
            <Route path="/sports/:sportId/categories/:categoryId/skills" element={<RoutineManage />} />
            <Route path="/sports/:sportId/categories/:categoryId/skills/manage" element={<ManageSkillsPage />} />
            <Route path="/sports/:sportId/categories/:categoryId/routines/:routineId" element={<RoutineManage />} />
            <Route path="/sports/:sportId/feedback" element={<SessionFeedback />} />
            </Route>
            <Route path="/sports/:id" element={<SportsDetails />} />

            <Route path="/sports/:id/categories" element={<SportsCategories />} />
            <Route path="/sports/:sportId/categories/:categoryId" element={<CategoryManage />} />
            <Route path="/sports/:sportId/history" element={<SessionHistory />} />


            {/* ⭐ NEW BANK ACCOUNT PAGE ⭐ */}
            <Route path="/bank" element={<BankAccounts />} />
            <Route path="/bank/history/:accountId" element={<BankAccountHistory />} />
            <Route path="/bank/savings-goals/:accountId" element={<SavingsGoals />} />

            <Route path="/chores" element={<Chores />} />

          </Routes>
        </div>
      </div>
      <FooterPublic />
      <FeedbackWidget />
    </HashRouter>
  );
}
