import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { configureFx, fx, motionReduced } from './fx/fx';
import { FxLayer } from './fx/FxLayer';
import type { CompletionResult } from './game/types';
import { NavCtx, runBackGuard, type Nav, type Route } from './nav';
import { CrateOverlay } from './screens/CrateOverlay';
import { Crates } from './screens/Crates';
import { DutyForm } from './screens/DutyForm';
import { Duties } from './screens/Duties';
import { Hero } from './screens/Hero';
import { Home } from './screens/Home';
import { Inventory } from './screens/Inventory';
import { JobDetail } from './screens/JobDetail';
import { JobForm } from './screens/JobForm';
import { Journal } from './screens/Journal';
import { Onboarding } from './screens/Onboarding';
import { RewardOverlay } from './screens/RewardOverlay';
import { Settings } from './screens/Settings';
import { Partner } from './screens/Partner';
import { Boons } from './screens/Boons';
import { AdventureScreen } from './adventure/AdventureScreen';
import { Workbench } from './screens/Workbench';
import { Bazaar } from './screens/Bazaar';
import { Title } from './screens/Title';
import { replanReminders, useGame, useLoaded, useProfiles } from './store';
import { ensureNotificationPermission, isNative } from './native';
import { ProfilePicker } from './screens/ProfilePicker';
import { UpdateGate } from './screens/UpdateGate';

export default function App() {
  const game = useGame();
  const [started, setStarted] = useState(false);
  const [creating, setCreating] = useState(false);
  const [gatePassed, setGatePassed] = useState(!isNative);
  const { profiles, currentId } = useProfiles();
  const loaded = useLoaded();
  const [stack, setStack] = useState<Route[]>([{ name: 'home' }]);
  const [reward, setReward] = useState<CompletionResult | null>(null);
  const [crateId, setCrateId] = useState<string | null>(null);
  const depth = useRef(0);

  useEffect(() => {
    if (game) configureFx({ sound: game.settings.sound, haptics: game.settings.haptics, reducedMotion: game.settings.reducedMotion });
  }, [game?.settings.sound, game?.settings.haptics, game?.settings.reducedMotion]);

  // Native app: ask for notification permission once a hero exists, then plan the week's reminders.
  const hasGame = !!game;
  useEffect(() => {
    if (!isNative || !hasGame || !started) return;
    ensureNotificationPermission().then(() => replanReminders()).catch(() => undefined);
  }, [hasGame, started]);

  // Switching heroes starts fresh on Home.
  useEffect(() => {
    setCreating(false);
    setStack([{ name: 'home' }]);
    setReward(null);
    setCrateId(null);
  }, [currentId]);

  // Android back button: every push adds a history entry; popstate pops one route (or closes an overlay).
  const overlayRef = useRef({ reward, crateId });
  overlayRef.current = { reward, crateId };
  useEffect(() => {
    const onPop = () => {
      if (runBackGuard()) {
        history.pushState({ guard: 1 }, ''); // stay where we are
        return;
      }
      if (overlayRef.current.crateId) { setCrateId(null); return; }
      if (overlayRef.current.reward) { setReward(null); return; }
      depth.current = Math.max(0, depth.current - 1);
      setStack((s) => (s.length > 1 ? s.slice(0, -1) : s));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const push = useCallback((r: Route) => {
    fx.nav();
    depth.current++;
    history.pushState({ d: depth.current }, '');
    setStack((s) => [...s, r]);
  }, []);
  const back = useCallback(() => {
    if (depth.current > 0) history.back();
  }, []);
  const reset = useCallback((r: Route) => {
    const d = depth.current;
    depth.current = 0;
    if (d > 0) history.go(-d);
    setStack([r]);
  }, []);
  const showReward = useCallback((r: CompletionResult) => {
    history.pushState({ overlay: 1 }, '');
    setReward(r);
  }, []);
  const openCrate = useCallback((id: string) => {
    history.pushState({ overlay: 1 }, '');
    setCrateId(id);
  }, []);
  const swapToCrate = useCallback((id: string) => {
    setReward(null);
    setCrateId(id);
  }, []);
  const closeOverlay = useCallback(() => history.back(), []);

  const route = stack[stack.length - 1];
  const nav: Nav = useMemo(() => ({ route, push, back, reset, showReward, openCrate, swapToCrate }), [route, push, back, reset, showReward, openCrate, swapToCrate]);

  let content;
  if (!started) content = <Title onStart={() => setStarted(true)} />;
  else if (!gatePassed) content = <UpdateGate onPass={() => setGatePassed(true)} />;
  else if (!game && loaded && (profiles.length === 0 || creating))
    content = <Onboarding onCancel={profiles.length ? () => setCreating(false) : undefined} />;
  else if (!game) content = <ProfilePicker onNew={() => setCreating(true)} />;
  else content = <RequireGame>{renderRoute(route)}</RequireGame>;

  const reduced = motionReduced();
  return (
    <NavCtx.Provider value={nav}>
      <div id="app-shell">
        <div className="stars" />
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div key={!started ? 'title' : !gatePassed ? 'gate' : !game ? (creating || !profiles.length ? 'onboard' : 'picker') : `${currentId}-${stack.length}-${route.name}`}
            style={{ position: 'absolute', inset: 0 }}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -10 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}>
            {content}
          </motion.div>
        </AnimatePresence>
        <AnimatePresence>
          {reward && game && <RewardOverlay key="reward" result={reward} onClose={closeOverlay} />}
        </AnimatePresence>
        <AnimatePresence>
          {crateId && game && <CrateOverlay key={crateId} crateId={crateId} onClose={closeOverlay} />}
        </AnimatePresence>
      </div>
      <FxLayer />
    </NavCtx.Provider>
  );
}

/** Screens assume a signed-in hero; while one animates out after signing out, render nothing. */
function RequireGame({ children }: { children: ReactNode }) {
  return useGame() ? <>{children}</> : null;
}

function renderRoute(r: Route) {
  switch (r.name) {
    case 'home': return <Home />;
    case 'duties': return <Duties honey={r.honey} />;
    case 'dutyForm': return <DutyForm id={r.id} honey={r.honey} jobId={r.jobId} focus={r.focus} />;
    case 'jobForm': return <JobForm id={r.id} />;
    case 'hero': return <Hero />;
    case 'job': return <JobDetail id={r.id} />;
    case 'crates': return <Crates />;
    case 'inventory': return <Inventory tab={r.tab} />;
    case 'journal': return <Journal />;
    case 'settings': return <Settings />;
    case 'partner': return <Partner />;
    case 'boons': return <Boons />;
    case 'adventure': return <AdventureScreen />;
    case 'workbench': return <Workbench />;
    case 'bazaar': return <Bazaar tab={r.tab} />;
  }
}
