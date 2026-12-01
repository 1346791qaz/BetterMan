import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { configureFx, fx, motionReduced } from './fx/fx';
import { FxLayer } from './fx/FxLayer';
import type { CompletionResult } from './game/types';
import { NavCtx, type Nav, type Route } from './nav';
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
import { Boons } from './screens/Boons';
import { Title } from './screens/Title';
import { getGame, useGame } from './store';
import { ensureNotificationPermission, isNative, scheduleReminders } from './native';

export default function App() {
  const game = useGame();
  const [started, setStarted] = useState(false);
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
    ensureNotificationPermission().then(() => { const g = getGame(); if (g) scheduleReminders(g); }).catch(() => undefined);
  }, [hasGame, started]);

  // Android back button: every push adds a history entry; popstate pops one route (or closes an overlay).
  const overlayRef = useRef({ reward, crateId });
  overlayRef.current = { reward, crateId };
  useEffect(() => {
    const onPop = () => {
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
  else if (!game) content = <Onboarding />;
  else content = renderRoute(route);

  const reduced = motionReduced();
  return (
    <NavCtx.Provider value={nav}>
      <div id="app-shell">
        <div className="stars" />
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div key={!started ? 'title' : !game ? 'onboard' : `${stack.length}-${route.name}`}
            style={{ position: 'absolute', inset: 0 }}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 18, filter: 'brightness(1.6)' }}
            animate={{ opacity: 1, y: 0, filter: 'brightness(1)' }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -10 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}>
            {content}
          </motion.div>
        </AnimatePresence>
        <AnimatePresence>
          {reward && <RewardOverlay key="reward" result={reward} onClose={closeOverlay} />}
        </AnimatePresence>
        <AnimatePresence>
          {crateId && <CrateOverlay key={crateId} crateId={crateId} onClose={closeOverlay} />}
        </AnimatePresence>
      </div>
      <FxLayer />
    </NavCtx.Provider>
  );
}

function renderRoute(r: Route) {
  switch (r.name) {
    case 'home': return <Home />;
    case 'duties': return <Duties honey={r.honey} />;
    case 'dutyForm': return <DutyForm id={r.id} honey={r.honey} jobId={r.jobId} />;
    case 'jobForm': return <JobForm id={r.id} />;
    case 'hero': return <Hero />;
    case 'job': return <JobDetail id={r.id} />;
    case 'crates': return <Crates />;
    case 'inventory': return <Inventory tab={r.tab} />;
    case 'journal': return <Journal />;
    case 'settings': return <Settings />;
    case 'boons': return <Boons />;
  }
}
