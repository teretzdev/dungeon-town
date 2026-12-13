import { useEffect, useState } from 'react';
import { buildEncounter, encounterById } from './data/npcs';
import { worldNpc } from './data/world';
import { PREGENS, pregenById } from './data/pregens';
import {
  applyScene,
  campaignUnit,
  clearCampaign,
  loadCampaign,
  loadScene,
  newCampaign,
  pilotMaxHp,
  pilotStressCap,
  saveCampaign,
  saveScene,
  type Campaign,
} from './engine/campaign';
import { newScene, type SceneState } from './engine/scene';
import { buildField } from './engine/terrain';
import { missionPay, standingOf, type Mission } from './engine/missions';
import type { FightRecording } from './engine/recorder';
import Crawler from './ui/Crawler';
import Setup from './ui/Setup';
import Play from './ui/Play';
import Replay from './ui/Replay';
import { World } from './ui/World';
import { walkerVariantFor } from './ui/Walker';
import type { CrawlerView } from './world/crawler';
import { conditionsFor } from './world/conditions';
import { loadQuality } from './world/quality';

export default function App() {
  // One run per browser: the crawler sheet is the save file. An unfinished
  // fight is saved beside it, so reloading resumes the ambush rather than
  // walking away from it.
  const [boot] = useState(() => ({ campaign: loadCampaign(), scene: loadScene() }));
  const [campaign, setCampaign] = useState<Campaign | null>(boot.campaign);
  const [scene, setScene] = useState<SceneState | null>(boot.scene);
  const [resumed, setResumed] = useState(boot.scene !== null);
  // A loaded fight log plays on its own stage; it never touches the run.
  const [replay, setReplay] = useState<FightRecording | null>(null);
  // The room the crew left from, and what they found when they came back.
  const [fightFrom, setFightFrom] = useState<CrawlerView>('exterior');
  const [arrive, setArrive] = useState<{ room: CrawlerView; note: string | null } | null>(null);

  useEffect(() => {
    if (campaign) saveCampaign(campaign);
  }, [campaign]);

  useEffect(() => {
    saveScene(scene);
  }, [scene]);

  const signOn = (pregenId: string) => {
    const pregen = PREGENS.find((p) => p.id === pregenId);
    if (pregen) setCampaign(newCampaign(pregen));
  };

  const deploy = (encounterId: string, seed: number, mission: Mission | undefined, from: CrawlerView = 'exterior') => {
    if (!campaign) return;
    setFightFrom(from);
    const pregen = pregenById(campaign.pilotId);
    if (!pregen) return;
    const encounter = encounterById(encounterId);
    const patron = mission ? worldNpc(mission.patronId) : undefined;
    const pay = mission ? missionPay(mission, standingOf(campaign.standing, mission.patronId)) : null;
    const bonus =
      mission && pay
        ? { tech: pay.tech, amount: pay.amount, source: `${patron?.name ?? 'Contract'}: ${mission.title}` }
        : null;
    setScene(
      newScene(pregen, encounter.name, buildEncounter(encounter.id), seed, {
        unit: campaignUnit(campaign, pregen),
        pilotHp: campaign.pilotHp,
        pilotStress: campaign.pilotStress,
        objective: encounter.objective,
        bonus,
        missionId: mission?.id,
        pilotMaxHp: pilotMaxHp(campaign, pregen),
        pilotStressCap: pilotStressCap(campaign, pregen),
        bonusAp: campaign.bonusAp,
        // Cover and bad ground, laid out from the job and its seed.
        field: buildField(seed, encounter.id),
      }),
    );
    setResumed(false);
  };

  const returnToCrawler = () => {
    let note: string | null = null;
    if (campaign && scene) {
      const pregen = pregenById(campaign.pilotId);
      if (pregen) {
        const next = applyScene(campaign, pregen, scene);
        setCampaign(next);
        // The scene writes the damage home in the log; that is the note the
        // crew reads when they walk back in.
        note = next.log[next.log.length - 1]?.text ?? null;
      }
    }
    setArrive({ room: fightFrom, note });
    setScene(null);
    setResumed(false);
  };

  const resetRun = () => {
    clearCampaign();
    setScene(null);
    setCampaign(null);
  };

  const home = campaign ? pregenById(campaign.pilotId) : null;
  // The week's light and weather, outside and in the field.
  const conditions = conditionsFor(campaign?.week ?? 1);
  const lit = !!campaign && [...campaign.systems, ...campaign.modules].includes('Floodlights');
  // From the bridge, the job runs on the holomap you are standing at.
  const onBridge = !!scene && fightFrom === 'bridge';

  return (
    <div className={`app${campaign && !scene && !replay ? ' app-hub' : ''}`}>
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">SU</span>
          <div>
            <h1>Play Table</h1>
            <p>Crawler, scrap and action scenes for Salvage Union</p>
          </div>
        </div>
        {scene && (
          <button className="ghost" onClick={returnToCrawler}>
            Leave scene
          </button>
        )}
      </header>

      {replay ? (
        <Replay recording={replay} onExit={() => setReplay(null)} />
      ) : scene && onBridge ? (
        <div className="fight-room">
          <World
            mode="crawler"
            className="crawler-bg"
            quality={loadQuality()}
            view="bridge"
            conditions={conditions}
            variant={home ? walkerVariantFor(home.mech.name) : undefined}
            damaged={campaign && home ? campaign.sp < home.mech.maxSp : false}
            gear={campaign ? [...campaign.systems, ...campaign.modules] : []}
          />
          <Play
            inset
            conditions={conditions}
            state={scene}
            setState={(updater) => setScene((prev) => (prev ? updater(prev) : prev))}
            onReturn={returnToCrawler}
            resume={resumed}
          />
        </div>
      ) : scene ? (
        <Play
          state={scene}
          conditions={conditions}
          setState={(updater) => setScene((prev) => (prev ? updater(prev) : prev))}
          onReturn={returnToCrawler}
          resume={resumed}
        />
      ) : campaign ? (
        <Crawler
          campaign={campaign}
          onChange={setCampaign}
          onDeploy={deploy}
          onReset={resetRun}
          onReplay={setReplay}
          startView={arrive?.room}
          arrive={arrive?.note}
        />
      ) : (
        <Setup onSignOn={signOn} />
      )}

      <footer className="legal">
        <p>
          Salvage Union is copyrighted by Leyline Press. Salvage Union and the &ldquo;Powered by Salvage&rdquo; logo are
          used with permission of Leyline Press, under the Salvage Union Open Game Licence 1.0b.
        </p>
        <p className="muted">
          Unofficial play aid, not a first-party product. Rules and stat lines follow the Salvage Union Beta Quickstart v1.5
          (2022) and will differ from the current 2.0 core book.
        </p>
      </footer>
    </div>
  );
}
