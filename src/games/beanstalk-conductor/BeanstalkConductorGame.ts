import { manualHandoffHint, solveManualHandoff } from './manualHandoff';
import { createGameplaySystem } from './physics/gameplayInitialState';
import { AutomaticCargo, slideProgress } from './automaticCargo';
import { handoffQuality, LaunchWindowAssist } from './launchGuidance';
import { LaunchGuidanceView, type GuidanceReading } from './launchGuidanceView';
import type { PlanningRequest, PlanningResponse } from './autoplay.worker';
import { flowLine } from './flow';
import { acceptableAutoplaySolution, transferKey, type AutoPlan } from './autoplay';
import { RunLedger, transferReadout } from './runLedger';
import { CommittedInterceptError, advanceTraffic, makeFlight, type Flight } from './traffic';
import { WorldForecast, PHYSICS_STEP, transferHorizon } from './physics/forecast';
import { propagateKepler, orbitalPeriod } from './physics/kepler';
import { createSurfaceLauncherState, getFleetCentralState } from './physics/initialState';
import admiralVossAlarmedUrl from './assets/generated/admiral-voss-alarmed.png';
import admiralVossApprovalUrl from './assets/generated/admiral-voss-approval.png';
import admiralVossConcernUrl from './assets/generated/admiral-voss-concern.png';
import admiralVossPanicUrl from './assets/generated/admiral-voss-panic.png';
import admiralVossUrl from './assets/generated/admiral-voss.png';
import civicPrimeUrl from './assets/generated/civic-prime.png';
import fleetCentralUrl from './assets/generated/fleet-central.png';
import {
  type BeanstalkSystemState,
  type Vec2,
  length,
  getEndpointState,
} from './physics/model';

import { solveTransferCorrection, getTransferSourceState, createPayloadFromSourceState, type TransferSolveResult } from './physics/transferSolver';
import {
  createTransferLaunch,
  quoteTransferCost,
  detectInfrastructureCollision,
  getTransferAvailabilityIssue,
  TransferSolveFailure,
  type TransferOpportunity,
} from './gameLogic';
import type { BeanstalkAchievementId } from './achievements';

type BeanstalkGameOptions = {
  container: HTMLElement;
  statsDisplay: HTMLElement | null;
  selectionDisplay: HTMLElement | null;
  timingDisplay: HTMLElement | null;
  slowAssistButton: HTMLButtonElement | null;
  slowAssistStatus: HTMLElement | null;
  admiralDisplay: HTMLElement | null;
  admiralPortraitDisplay: HTMLImageElement | null;
  transferBannerDisplay: HTMLElement | null;
  resetButton: HTMLButtonElement | null;
  giveUpButton: HTMLButtonElement | null;
  giveUpDialog: HTMLElement | null;
  confirmGiveUpButton: HTMLButtonElement | null;
  cancelGiveUpButton: HTMLButtonElement | null;
  speedButtons: HTMLButtonElement[];
  transferControls: HTMLElement | null;
  releaseButton: HTMLButtonElement | null;
  autoplayButton: HTMLButtonElement | null;
  autoplayStatus: HTMLElement | null;
  flowDisplay: HTMLElement | null;
  endRunButton: HTMLButtonElement | null;
  lastTransferDisplay: HTMLElement | null;
  scoreboard: HTMLElement | null;
  achievementNotifier?: (message: string) => void;
  achievementUnlocker?: (id: BeanstalkAchievementId) => void;
};

const NORMAL_TIME_SCALE = 2;
const VIEW_WORLD_DIAMETER = 860;
const CIVIC_PRIME_SOURCE_ID = 'civic-prime-space-gun';

export class BeanstalkConductorGame {
  private readonly canvas: HTMLCanvasElement;
  private readonly context: CanvasRenderingContext2D;
  private readonly civicPrimeImage = new Image();
  private readonly fleetCentralImage = new Image();
  private readonly statsDisplay: HTMLElement | null;
  private readonly selectionDisplay: HTMLElement | null;
  private readonly guidanceView: LaunchGuidanceView | null;
  private readonly slowAssistButton: HTMLButtonElement | null;
  private readonly slowAssistStatus: HTMLElement | null;
  private readonly launchAssist = new LaunchWindowAssist();
  private slowAssistEnabled = true;
  private effectiveSpeed = 1;
  private readonly impactSpeeds = new WeakMap<TransferSolveResult, number>();
  private readonly admiralDisplay: HTMLElement | null;
  private readonly admiralPortraitDisplay: HTMLImageElement | null;
  private readonly transferBannerDisplay: HTMLElement | null;
  private readonly resetButton: HTMLButtonElement | null;
  private readonly giveUpButton: HTMLButtonElement | null;
  private readonly giveUpDialog: HTMLElement | null;
  private readonly confirmGiveUpButton: HTMLButtonElement | null;
  private readonly cancelGiveUpButton: HTMLButtonElement | null;
  private readonly speedButtons: HTMLButtonElement[];
  private readonly transferControls: HTMLElement | null;
  private readonly releaseButton: HTMLButtonElement | null;
  private readonly autoplayButton: HTMLButtonElement | null;
  private readonly autoplayStatus: HTMLElement | null;
  private readonly flowDisplay: HTMLElement | null;
  private readonly endRunButton: HTMLButtonElement | null;
  private readonly lastTransferDisplay: HTMLElement | null;
  private readonly scoreboard: HTMLElement | null;
  private readonly achievementNotifier?: (message: string) => void;
  private readonly achievementUnlocker?: (id: BeanstalkAchievementId) => void;
  private state: BeanstalkSystemState = createGameplaySystem();
  private moneyVBucks = 5000;
  private selectedIndex = 0;
  private selectedTransferKey: string | null = null;
  private animationFrame: number | null = null;
  private lastTimestamp = 0;
  private flights: Flight[] = [];
  private readonly automaticCargo = new AutomaticCargo();
  private nextPayloadId = 1;
  private forecast: WorldForecast | null = null;
  private forecastKey = '';
  private accumulator = 0;
  private prediction: TransferSolveResult | null = null;
  private predictionKey = '';
  private displayState = this.state;
  private speedMultiplier = 1;
  private hasAwardedFirstLaunch = false;
  private gameOver = false;
  private autoplay = false;
  private autoPlan: AutoPlan | null = null;
  private autoRetryAt = 0;
  private autoWorker: Worker | null = null;
  private autoPlanning = false;
  private physicsRevision = 0;
  private orbitPaths = new WeakMap<object, { full: Vec2[]; flight: Vec2[]; catchPoint: Vec2 }>();
  private preferredSource: 'upmass' | 'downmass' = 'upmass';
  private ledger = new RunLedger();
  private stickyRecordId: string | null = null;
  private stickyCatchRecordId: string | null = null;
  private message = 'Admiral Voss: Public Beanstalk Works is cleared for first transfer.';

  constructor(options: BeanstalkGameOptions) {
    this.canvas = document.createElement('canvas');
    const context = this.canvas.getContext('2d');
    if (!context) {
      throw new Error('Beanstalk Conductor needs a 2D canvas context.');
    }
    this.context = context;
    this.civicPrimeImage.src = civicPrimeUrl;
    this.fleetCentralImage.src = fleetCentralUrl;
    this.statsDisplay = options.statsDisplay;
    this.selectionDisplay = options.selectionDisplay;
    this.guidanceView = options.timingDisplay ? new LaunchGuidanceView(options.timingDisplay) : null;
    this.slowAssistButton = options.slowAssistButton;
    this.slowAssistStatus = options.slowAssistStatus;
    this.slowAssistButton?.addEventListener('click', this.handleSlowAssistToggle);
    this.admiralDisplay = options.admiralDisplay;
    this.admiralPortraitDisplay = options.admiralPortraitDisplay;
    this.transferBannerDisplay = options.transferBannerDisplay;
    this.resetButton = options.resetButton;
    this.giveUpButton = options.giveUpButton;
    this.giveUpDialog = options.giveUpDialog;
    this.confirmGiveUpButton = options.confirmGiveUpButton;
    this.cancelGiveUpButton = options.cancelGiveUpButton;
    this.speedButtons = options.speedButtons;
    this.transferControls = options.transferControls;
    this.releaseButton = options.releaseButton;
    this.autoplayButton = options.autoplayButton;
    this.autoplayStatus = options.autoplayStatus;
    this.flowDisplay = options.flowDisplay;
    this.endRunButton = options.endRunButton;
    this.lastTransferDisplay = options.lastTransferDisplay;
    this.scoreboard = options.scoreboard;
    this.autoplayButton?.addEventListener('click', this.handleAutoplayToggle);
    this.endRunButton?.addEventListener('click', this.handleEndRun);
    document.addEventListener('pointermove', this.handlePointerMove);
    this.transferControls?.addEventListener('click', this.handleTransferControl);
    this.releaseButton?.addEventListener('click', this.handleReleaseClick);
    this.achievementNotifier = options.achievementNotifier;
    this.achievementUnlocker = options.achievementUnlocker;
    options.container.replaceChildren(this.canvas);
    document.addEventListener('keydown', this.handleKeyDown);
    this.canvas.addEventListener('click', this.handleCanvasClick);
    this.resetButton?.addEventListener('click', this.handleResetClick);
    this.giveUpButton?.addEventListener('click', this.showGiveUpDialog);
    this.confirmGiveUpButton?.addEventListener('click', this.handleConfirmGiveUp);
    this.cancelGiveUpButton?.addEventListener('click', this.hideGiveUpDialog);
    this.speedButtons.forEach(button => {
      button.addEventListener('click', this.handleSpeedButtonClick);
    });
    this.updateSpeedButtons();
    this.resize();
    window.addEventListener('resize', this.resize);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
  }

  start(): void {
    this.lastTimestamp = performance.now();
    this.animationFrame = window.requestAnimationFrame(this.tick);
  }

  stop(): void {
    this.slowAssistButton?.removeEventListener('click', this.handleSlowAssistToggle);
    this.autoWorker?.terminate();
    this.autoWorker = null;
    this.autoPlanning = false;
    if (this.animationFrame !== null) {
      window.cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }
    this.autoplayButton?.removeEventListener('click', this.handleAutoplayToggle);
    this.endRunButton?.removeEventListener('click', this.handleEndRun);
    document.removeEventListener('pointermove', this.handlePointerMove);
    this.transferControls?.removeEventListener('click', this.handleTransferControl);
    this.releaseButton?.removeEventListener('click', this.handleReleaseClick);
    window.removeEventListener('resize', this.resize);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    document.removeEventListener('keydown', this.handleKeyDown);
    this.canvas.removeEventListener('click', this.handleCanvasClick);
    this.resetButton?.removeEventListener('click', this.handleResetClick);
    this.giveUpButton?.removeEventListener('click', this.showGiveUpDialog);
    this.confirmGiveUpButton?.removeEventListener('click', this.handleConfirmGiveUp);
    this.cancelGiveUpButton?.removeEventListener('click', this.hideGiveUpDialog);
    this.speedButtons.forEach(button => {
      button.removeEventListener('click', this.handleSpeedButtonClick);
    });
  }

  private readonly handleSpeedButtonClick = (event: MouseEvent): void => {
    const button = event.currentTarget as HTMLButtonElement | null;
    const speed = Number(button?.dataset.beanstalkSpeed);
    if (![1, 2, 4, 8, 16, 32].includes(speed)) {
      return;
    }
    this.speedMultiplier = speed;
    this.updateSpeedButtons();
  };

  private readonly handleSlowAssistToggle = (): void => {
    this.slowAssistEnabled = !this.slowAssistEnabled;
    this.launchAssist.reset();
    this.effectiveSpeed = this.speedMultiplier;
    this.updateDisplays();
  };

  private readonly handleResetClick = (): void => {
    this.launchAssist.reset();
    this.effectiveSpeed = this.speedMultiplier;
    this.state = createGameplaySystem();
    this.moneyVBucks = 5000;
    this.selectedIndex = 0;
    this.selectedTransferKey = null;
    this.flights = [];
    this.automaticCargo.reset();
    this.nextPayloadId = 1;
    this.forecast = null;
    this.prediction = null;
    this.forecastKey = '';
    this.accumulator = 0;
    this.hasAwardedFirstLaunch = false;
    this.gameOver = false;
    this.autoplay = false;
    this.invalidateAutoSearch();
    this.autoRetryAt = 0;
    this.preferredSource = 'upmass';
    this.ledger = new RunLedger();
    this.stickyRecordId = null;
    this.stickyCatchRecordId = null;
    if (this.scoreboard) { this.scoreboard.hidden = true; this.scoreboard.replaceChildren(); }
    this.message = 'Admiral Voss: Public Beanstalk Works is cleared for first transfer.';
    this.hideGiveUpDialog();
    this.updateDisplays();
  };

  private readonly showGiveUpDialog = (): void => {
    if (!this.giveUpDialog) {
      window.location.hash = '#beanstalk-conductor';
      return;
    }
    this.giveUpDialog.hidden = false;
    this.confirmGiveUpButton?.focus();
  };

  private readonly hideGiveUpDialog = (): void => {
    if (this.giveUpDialog) {
      this.giveUpDialog.hidden = true;
    }
  };

  private readonly handleConfirmGiveUp = (): void => {
    window.location.hash = '#beanstalk-conductor';
  };

  private readonly resize = (): void => {
    const parent = this.canvas.parentElement;
    if (!parent) {
      return;
    }
    const width = Math.max(640, parent.clientWidth);
    const height = Math.max(420, parent.clientHeight);
    const scale = window.devicePixelRatio || 1;
    this.canvas.width = Math.round(width * scale);
    this.canvas.height = Math.round(height * scale);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.context.setTransform(scale, 0, 0, scale, 0, 0);
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') {
      event.preventDefault();
      if (this.giveUpDialog && !this.giveUpDialog.hidden) {
        this.hideGiveUpDialog();
      } else {
        this.showGiveUpDialog();
      }
      return;
    }
    if (this.giveUpDialog && !this.giveUpDialog.hidden) {
      return;
    }
    if (event.key.toLowerCase() === 'w') {
      event.preventDefault();
      this.adjustSpeed(1);
      return;
    }
    if (event.key.toLowerCase() === 's') {
      event.preventDefault();
      this.adjustSpeed(-1);
      return;
    }
    const transfers = this.availableDepartures();
    this.reconcileSelectedTransfer(transfers);
    if (this.gameOver) {
      return;
    }
    if (/^Digit[1-5]$/.test(event.code)) {
      event.preventDefault();
      const location = Number(event.code.slice(-1));
      this.selectLocation(location, event.shiftKey || location === 5 ? 'downmass' : 'upmass');
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      this.takeManualControl();
      event.preventDefault();
      this.selectedIndex = transfers.length > 0 ? (this.selectedIndex + 1) % transfers.length : 0;
      this.storeSelectedTransfer(transfers);
      this.refreshPrediction();
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      this.takeManualControl();
      event.preventDefault();
      this.selectedIndex = transfers.length > 0
        ? (this.selectedIndex - 1 + transfers.length) % transfers.length
        : 0;
      this.storeSelectedTransfer(transfers);
      this.refreshPrediction();
    } else if (event.key === 'Enter' || event.key === ' ') {
      if (event.target instanceof HTMLButtonElement && !event.target.matches('button[data-location]')) return;
      this.takeManualControl();
      event.preventDefault();
      this.launchSelectedTransfer(transfers);
    }
  };

  private readonly handleCanvasClick = (event: MouseEvent): void => {
    event.preventDefault();
    this.stickyRecordId = null;
    this.stickyCatchRecordId = null;
    this.canvas.parentElement?.focus();
  };

  private locationNumber(id: string): number {
    if (id === CIVIC_PRIME_SOURCE_ID) return 1;
    if (id === 'fleet-central-downmass-source') return 5;
    const index = this.state.barbells.findIndex(b => b.id === id);
    return 2 + index;
  }

  private selectLocation(location: number, kind: 'upmass' | 'downmass'): void {
    this.takeManualControl();
    const transfers = this.availableDepartures();
    const index = transfers.findIndex(t => this.locationNumber(t.sourceBarbellId) === location && t.kind === kind);
    if (index < 0 || this.gameOver) return;
    this.selectedIndex = index;
    this.storeSelectedTransfer(transfers);
    this.refreshPrediction();
    this.updateDisplays();
  }

  private readonly handleTransferControl = (event: MouseEvent): void => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-location]');
    if (button) this.selectLocation(Number(button.dataset.location), button.dataset.kind as 'upmass' | 'downmass');
  };
  private readonly handleReleaseClick = (): void => {
    this.takeManualControl();
    if (!this.gameOver) this.launchSelectedTransfer(this.availableDepartures());
    this.updateDisplays();
  };

  private launchSelectedTransfer(transfers: TransferOpportunity[]): void {
    this.reconcileSelectedTransfer(transfers);
    const target = transfers[this.selectedIndex];
    if (!target) {
      this.message = 'Admiral Voss: There is no legal transfer queued.';
      return;
    }
    const issue = getTransferAvailabilityIssue(this.state, target);
    if (issue) {
      this.message = issue.message;
      return;
    }
    this.invalidateAutoSearch();
    const releaseStarted = performance.now();
    let launch;
    try {
      this.refreshPrediction();
      launch = createTransferLaunch(this.state, target, this.prediction ?? undefined, `payload-${this.nextPayloadId++}`);
    } catch (error) {
      if (error instanceof TransferSolveFailure) {
        this.message = 'Admiral Voss: No usable release window within one orbit. Wait for another alignment.';
        return;
      }
      throw error;
    }
    this.awardFirstLaunch();
    this.state = launch.state;
    this.flights.push(makeFlight(launch, this.prediction?.relativeCatchSpeed ?? 0));
    const record = this.ledger.recordLaunch(launch, target, this.prediction!.scalarCorrection, this.autoplay ? 'auto' : 'manual');
    this.stickyRecordId = record.id;
    if (target.mode === 'source-load') this.preferredSource = target.kind === 'upmass' ? 'downmass' : 'upmass';
    this.forecast = launch.forecast;
    this.forecastKey = '';
    this.prediction = null;
    this.canvas.dataset.releaseMilliseconds = (performance.now() - releaseStarted).toFixed(2);
    this.refreshPrediction();

    this.message = `Admiral Voss: ${target.label}. Release Δv ${record.releaseDeltaV.toFixed(2)} m/s; orbital speed ${launch.releaseSpeed.toFixed(2)} m/s.`;
  }

  private takeManualControl(): void {
    this.autoplay = false;
    this.invalidateAutoSearch();
    this.stickyRecordId = null;
    this.stickyCatchRecordId = null;
  }

  private readonly handlePointerMove = (event: PointerEvent): void => {
    if (event.movementX !== 0 || event.movementY !== 0) { this.stickyRecordId = null; this.stickyCatchRecordId = null; }
  };

  private readonly handleAutoplayToggle = (): void => {
    if (this.gameOver) return;
    this.autoplay = !this.autoplay;
    this.invalidateAutoSearch();
    this.autoRetryAt = this.state.timeSeconds;
    this.prediction = null;
    if (!this.autoplay) this.refreshPrediction();
    this.updateDisplays();
  };

  private invalidateAutoSearch(): void {
    this.physicsRevision++;
    this.autoPlan = null;
  }

  private requestAutoPlan(transfers: TransferOpportunity[]): void {
    if (!this.autoWorker) {
      this.autoWorker = new Worker(new URL('./autoplay.worker.ts', import.meta.url), { type: 'module' });
      this.autoWorker.onmessage = (event: MessageEvent<PlanningResponse>) => {
        this.autoPlanning = false;
        const result = event.data;
        if (result.revision !== this.physicsRevision || !this.autoplay || this.gameOver) return;
        this.canvas.dataset.autoplayPlanningMilliseconds = result.milliseconds.toFixed(2);
        if (result.error) {
          this.autoplay = false;
          this.message = `Auto-play planning stopped: ${result.error}`;
          return;
        }
        this.autoPlan = result.plan;
        this.autoRetryAt = this.state.timeSeconds + (result.plan ? 0 : 2);
      };
      this.autoWorker.onerror = () => {
        this.autoPlanning = false;
        this.autoplay = false;
        this.autoWorker?.terminate();
        this.autoWorker = null;
        this.message = 'Auto-play planning failed. Toggle auto-play to retry.';
      };
    }
    this.autoPlanning = true;
    this.autoWorker.postMessage({ revision: this.physicsRevision, state: this.state,
      available: transfers, preferred: this.preferredSource,
      netAdmittedTons: this.ledger.flow().netAdmittedTons } satisfies PlanningRequest);
  }

  private advanceAutoplay(): void {
    const transfers = this.availableDepartures();
    if (this.autoPlan && !transfers.some(t => transferKey(t) === transferKey(this.autoPlan!.target))) this.autoPlan = null;
    if (!this.autoPlan && !this.autoPlanning && this.state.timeSeconds >= this.autoRetryAt) {
      this.requestAutoPlan(transfers);
    }
    const plan = this.autoPlan;
    if (!plan) return;
    const index = transfers.findIndex(t => transferKey(t) === transferKey(plan.target));
    if (index < 0) { this.autoPlan = null; return; }
    this.selectedIndex = index;
    this.storeSelectedTransfer(transfers);
    if (this.state.timeSeconds + 1e-7 < plan.releaseTime) return;
    this.ensureForecast();
    if (!this.forecast || this.gameOver) return;
    // Revalidate at the real grid tick. No historical launch or future state is committed.
    this.prediction = solveTransferCorrection(this.state, plan.target, { forecast: this.forecast, seed: plan.solution, continuationOnly: true });
    this.predictionKey = `${plan.target.sourceBarbellId}:${plan.target.sourceEndpoint}:${plan.target.targetBarbellId}:${plan.target.targetEndpoint}:${plan.target.kind}`;
    // A missed window changes no masses: retain the worker's rolling forecast and other solved windows.
    if (!acceptableAutoplaySolution(this.state, plan.target, this.prediction)) { this.autoPlan = null; this.autoRetryAt = this.state.timeSeconds + 1; return; }
    this.launchSelectedTransfer(transfers);
    this.autoPlan = null;
    this.autoRetryAt = this.state.timeSeconds + PHYSICS_STEP;
  }

  private readonly handleEndRun = (): void => { this.finishRun('Ended by operator.'); };

  private finishRun(reason: string): void {
    if (this.gameOver) return;
    this.gameOver = true;
    this.autoplay = false;
    this.invalidateAutoSearch();
    this.message = `Admiral Voss: ${reason}`;
    this.hideGiveUpDialog();
    if (this.scoreboard) {
      const summary = this.ledger.summary();
      const flow = this.ledger.flow();
      this.scoreboard.replaceChildren();
      const title = document.createElement('h2');
      title.textContent = 'Run scoreboard';
      const description = document.createElement('p');
      description.textContent = `${reason} Stopped at t=${this.state.timeSeconds.toFixed(1)} s. In-flight cargo is unfinished, not counted as delivered.`;
      const stats = document.createElement('p');
      stats.className = 'beanstalk-score-summary';
      stats.textContent = `${summary.completed} / ${summary.launched} transfers completed · ${summary.inFlight} in flight at stop
${flowLine('Admitted', flow.admittedUpTons, flow.admittedDownTons)}
${flowLine('Completed journeys', flow.completedUpTons, flow.completedDownTons)}
Balance: ${this.moneyVBucks} vBucks · Net: ${summary.netVBucks >= 0 ? '+' : ''}${summary.netVBucks} vBucks
All launches mean |Δv|: ${summary.meanDeltaV?.toFixed(2) ?? '—'} m/s · Mean catch: ${summary.meanCatchSpeed?.toFixed(2) ?? '—'} m/s
Tether releases |Δv|: best ${summary.bestTetherDeltaV?.toFixed(4) ?? '—'} m/s · mean ${summary.meanTetherDeltaV?.toFixed(4) ?? '—'} m/s`;
      const note = document.createElement('p');
      note.textContent = '0 m/s added Δv means a passive release, not a stationary payload. Catch speeds are relative to the receiver; impact speeds are relative to the planet. Auto-play uses fixed release ticks.';
      const restart = document.createElement('button');
      restart.type = 'button'; restart.className = 'beanstalk-run-button'; restart.textContent = 'New run';
      restart.addEventListener('click', () => { this.handleResetClick(); this.canvas.parentElement?.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
      this.scoreboard.append(title,description,stats,note,restart);
      if (!this.ledger.records.length) {
        const empty = document.createElement('p'); empty.textContent = 'No launches in this run.'; this.scoreboard.append(empty);
      } else {
        const table = document.createElement('table');
        const header = table.createTHead().insertRow();
        for (const label of ['# / mode','Transfer','Released at','Release Δv (m/s)','Orbital speed (m/s)','Catch / impact (m/s)','Result','vBucks']) {
          const th = document.createElement('th'); th.scope = 'col'; th.textContent = label; header.append(th);
        }
        const body = table.createTBody();
        this.ledger.records.forEach((record,index) => {
          const row = body.insertRow();
          const arrival = record.arrivedAt === undefined ? 'In flight at stop' : `${record.destinationKind === 'planet-disposal' ? 'Impact' : 'Caught'} at ${record.arrivedAt.toFixed(1)} s`;
          for (const text of [`${index+1} / ${record.controller}`,record.label,`${record.releasedAt.toFixed(2)} s`,record.releaseDeltaV.toFixed(4),record.releaseSpeed.toFixed(2),record.catchSpeed?.toFixed(2) ?? '—',arrival,record.costVBucks === undefined ? '—' : String(-record.costVBucks)]) row.insertCell().textContent = text;
        });
        const scroll = document.createElement('div'); scroll.className = 'beanstalk-score-table'; scroll.append(table); this.scoreboard.append(scroll);
      }
      this.scoreboard.hidden = false;
      this.scoreboard.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    this.updateDisplays();
  }

  private readonly handleVisibilityChange = (): void => {
    this.lastTimestamp = performance.now();
  };

  private readonly tick = (timestamp: number): void => {
    // Keep foreground elapsed time, including calculation time. Do not catch up a hidden tab.
    const dt = document.hidden ? 0 : Math.max(0, (timestamp - this.lastTimestamp) / 1000);
    this.lastTimestamp = timestamp;
    try {
      this.update(dt);
    } catch (error) {
      if (!(error instanceof CommittedInterceptError)) throw error;
      console.error(error);
      this.forecast = null;
      this.prediction = null;
      this.finishRun('A committed transfer failed positional validation. Reset to retry.');
    }
    this.render();
    this.animationFrame = window.requestAnimationFrame(this.tick);
  };

  private availableDepartures(): TransferOpportunity[] {
    return this.automaticCargo.departures(this.state, this.flights);
  }

  private startAutomaticCargo(): void {
    const result = this.automaticCargo.startReady(this.state, this.flights);
    if (!result.started.length) return;
    this.state = result.state;
    this.forecast = null;
    this.prediction = null;
    this.invalidateAutoSearch();
    this.autoRetryAt = this.state.timeSeconds;
    this.ensureForecast();
  }

  private update(dt: number): void {
    if (this.gameOver || (this.giveUpDialog && !this.giveUpDialog.hidden)) return;
    if (this.automaticCargo.advance(dt)) {
      this.invalidateAutoSearch();
      this.autoRetryAt = this.state.timeSeconds;
    }
    this.startAutomaticCargo();
    const selected = this.availableDepartures().find(t => transferKey(t) === this.selectedTransferKey);
    const manualHandoff = !this.autoplay && selected?.mode === 'transfer' && selected.destinationKind !== 'planet-disposal' && this.prediction?.converged;
    this.effectiveSpeed = this.launchAssist.advance(dt, {
      enabled: this.slowAssistEnabled && !this.autoplay,
      key: selected ? transferKey(selected) : '', speed: this.speedMultiplier,
      release: manualHandoff ? this.prediction!.scalarCorrection : undefined,
      catchSpeed: manualHandoff ? this.prediction!.relativeCatchSpeed : undefined,
    });
    this.accumulator += dt * NORMAL_TIME_SCALE * this.effectiveSpeed;
    // Slowdown intentionally changes wall-clock playback. Don't spend an old
    // fast-forward backlog after entering the newly highlighted window.
    if (this.launchAssist.active) this.accumulator = Math.min(this.accumulator, PHYSICS_STEP / 4);
    const updateStarted = performance.now();
    while (!this.gameOver && performance.now() - updateStarted < 8) {
      const current = this.availableDepartures().find(t => transferKey(t) === this.selectedTransferKey);
      const step = !this.autoplay ? manualHandoffHint(this.state, current)?.step ?? PHYSICS_STEP : PHYSICS_STEP;
      if (this.accumulator < step) break;
      this.accumulator -= step;
      if (this.autoplay) this.advanceAutoplay();
      this.ensureForecast();
      if (this.gameOver) break;
      if (!this.forecast) break;
      const result = advanceTraffic(this.state, this.forecast, this.flights, step);
      this.state = result.state;
      this.forecast = result.forecast;
      this.flights = result.flights;
      this.moneyVBucks -= result.costVBucks;
      for (const completion of result.completions) {
        this.ledger.recordCatch(completion);
        this.stickyCatchRecordId = completion.payloadId;
      }
      if (result.messages.length) {
        this.invalidateAutoSearch();
        this.autoRetryAt = this.state.timeSeconds;
        this.message = `Admiral Voss: ${result.messages.join(' ')}`;
        this.prediction = null;
      }
      this.checkInfrastructureCollision();
      if (this.gameOver) break;
      this.startAutomaticCargo();
      this.checkInfrastructureCollision();
      if (!this.autoplay && step < PHYSICS_STEP) {
        this.refreshPrediction();
        if (this.isSoftHandoff(current)) break;
      }
    }
    if (!this.gameOver) this.refreshPrediction();
  }

  private ensureForecast(): void {
    const transfers = this.availableDepartures();
    this.reconcileSelectedTransfer(transfers);
    const selected = transfers[this.selectedIndex];
    if (!selected) {
      if (!this.forecast) this.forecast = new WorldForecast(this.state, this.flights[0]?.launch.forecast.horizon ?? 30);
      return;
    }
    const key = `${selected.sourceBarbellId}:${selected.targetBarbellId}`;
    if (!this.forecast || key !== this.forecastKey) {
      const horizon = transferHorizon(this.state, selected);
      if (!Number.isFinite(horizon)) {
        this.message = 'Admiral Voss: A tether has escaped its bound orbit. Abandon ship.';
        this.finishRun('A tether escaped its bound orbit.');
        return;
      }
      this.forecast = new WorldForecast(this.state, horizon);
      this.forecastKey = key;
      this.prediction = null;
    }
  }

  private refreshPrediction(): void {
    // Auto-play solves its chosen plan at launch; hidden manual previews need no solve.
    // Preserve that launch-time solution for launchSelectedTransfer to consume.
    if (this.autoplay) return;
    this.ensureForecast();
    const transfers = this.availableDepartures();
    this.reconcileSelectedTransfer(transfers);
    const selected = transfers[this.selectedIndex];
    if (!selected || !this.forecast || this.gameOver) { this.prediction = null; return; }
    const key = `${selected.sourceBarbellId}:${selected.sourceEndpoint}:${selected.targetBarbellId}:${selected.targetEndpoint}:${selected.kind}`;
    if (key === this.predictionKey && this.prediction?.releaseTimeSeconds === this.state.timeSeconds) return;
    const seed = key === this.predictionKey ? this.prediction ?? undefined : undefined;
    this.prediction = solveManualHandoff(this.state, selected, this.forecast, seed);
    this.predictionKey = key;
  }

  private drawOrbitPreview(ctx: CanvasRenderingContext2D, center: Vec2, scale: number): void {
    if (this.autoplay || this.gameOver) return;
    const selected = this.availableDepartures()[this.selectedIndex];
    const solution = this.prediction;
    const previews = this.flights.map(({ launch }) => ({ payload: launch.initialPayload, flight: launch.catchElapsedSeconds,
      release: launch.releaseTimeSeconds, target: launch.target, forecast: launch.forecast, active: true }));
    if (!this.autoplay && selected && solution?.converged && this.forecast) previews.push({
      payload: createPayloadFromSourceState('preview', selected, getTransferSourceState(this.state, selected), solution.deltaVelocity),
      flight: solution.catchElapsedSeconds!, release: this.state.timeSeconds, target: selected, forecast: this.forecast, active: false,
    });
    for (const preview of previews) {
      const { payload, flight, release, target, forecast, active } = preview;
      const arrival = release + flight;
      const remaining = Math.max(0, arrival - this.state.timeSeconds);
      const mu = this.state.gravitationalParameter;
      const pathKey = active ? payload : solution!;
      let paths = this.orbitPaths.get(pathKey);
      if (!paths) {
        const period = orbitalPeriod(payload, mu);
        const points = (duration: number) => Array.from({ length: 161 }, (_, i) =>
          propagateKepler(payload, mu, duration * i / 160).position);
        paths = { full: points(Number.isFinite(period) ? period : flight), flight: points(flight),
          catchPoint: propagateKepler(payload, mu, flight).position };
        this.orbitPaths.set(pathKey, paths);
      }
      ctx.save();
      ctx.lineCap = 'round';
      ctx.globalAlpha = active ? 0.45 : 1;
      const drawArc = (points: Vec2[], color: string, width: number) => {
        ctx.beginPath(); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash([1, 7]);
        points.forEach((position, i) => {
          const point = worldToCanvas(position, center, scale);
          if (i === 0) ctx.moveTo(point.x, point.y); else ctx.lineTo(point.x, point.y);
        });
        ctx.stroke();
      };
      drawArc(paths.full, '#ffffff25', 1);
      drawArc(paths.flight, payload.kind === 'upmass' ? '#7dd3fc' : '#f59e0b', 2.5);
      if (!active && target.destinationKind !== 'planet-disposal') {
        ctx.strokeStyle = '#eac460'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 6]); ctx.beginPath();
        for (let i = 0; i <= 80; i++) {
          const future = forecast.sample(this.state.timeSeconds + remaining * i / 80);
          const position = target.destinationKind === 'fleet-central' ? getFleetCentralState(future).position
            : future.barbells.find(b => b.id === target.targetBarbellId)!.center;
          const point = worldToCanvas(position, center, scale);
          if (i === 0) ctx.moveTo(point.x, point.y); else ctx.lineTo(point.x, point.y);
        }
        ctx.stroke();
        const future = forecast.sample(arrival);
        const barbell = future.barbells.find(b => b.id === target.targetBarbellId);
        if (barbell) {
          const a = worldToCanvas(getEndpointState(barbell, 'inner').position, center, scale);
          const b = worldToCanvas(getEndpointState(barbell, 'outer').position, center, scale);
          ctx.setLineDash([3, 3]); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.stroke();
          ctx.setLineDash([]);
          for (const point of [a,b]) { ctx.beginPath(); ctx.arc(point.x,point.y,6,0,Math.PI*2); ctx.stroke(); }
        }
      }
      const catchPoint = worldToCanvas(paths.catchPoint,center,scale);
      ctx.setLineDash([]); ctx.strokeStyle = '#eac460'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(catchPoint.x,catchPoint.y,10,0,Math.PI*2); ctx.stroke();
      if (!active) {
        const label = `${target.destinationKind === 'planet-disposal' ? 'Impact' : 'Meet here'} in ${remaining.toFixed(1)} s`;
        ctx.font = '12px system-ui'; ctx.lineWidth = 4; ctx.strokeStyle = '#050709';
        ctx.strokeText(label,catchPoint.x+14,catchPoint.y-12); ctx.fillStyle = '#eac460'; ctx.fillText(label,catchPoint.x+14,catchPoint.y-12);
      }
      ctx.restore();
    }
  }

  private render(): void {
    this.displayState = this.state;
    if (!this.gameOver && this.forecast) {
      const nextCatch = Math.min(...this.flights.map(f => f.launch.releaseTimeSeconds + f.launch.catchElapsedSeconds));
      const time = Math.min(this.state.timeSeconds + Math.max(0, Math.min(this.accumulator, PHYSICS_STEP)), nextCatch);
      this.displayState = this.forecast.sample(time);
      this.displayState.payloads = this.flights.map(({ launch }) => ({ ...launch.initialPayload,
        ...propagateKepler(launch.initialPayload, this.state.gravitationalParameter, time - launch.releaseTimeSeconds) }));
    }
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    const ctx = this.context;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#050709';
    ctx.fillRect(0, 0, width, height);

    const scale = Math.min(width, height) / VIEW_WORLD_DIAMETER;
    const center = { x: width / 2, y: height / 2 };
    this.drawPlanet(ctx, center, scale);
    this.drawFleetCentral(ctx, center, scale);
    this.drawSourceMasses(ctx, center, scale);
    this.drawOrbitPreview(ctx, center, scale);
    this.drawBarbells(ctx, center, scale);
    this.drawPayloads(ctx, center, scale);
    if (this.gameOver) {
      this.drawGameOver(ctx, width, height);
    }
    this.updateDisplays();
  }

  private checkInfrastructureCollision(): void {
    const collision = detectInfrastructureCollision(this.state);
    if (!collision) {
      return;
    }
    this.finishRun(`${collision.barbellId} collided with ${collision.kind === 'planet' ? 'Civic Prime' : 'Fleet Central'}.`);
    if (collision.kind === 'planet') {
      this.message = `Admiral Voss: ${collision.barbellId} has intersected Civic Prime. Run ended.`;
      this.achievementUnlocker?.('tether-hit-civic-prime');
      this.achievementNotifier?.('Beanstalk Conductor: make the beanstalk a surface feature');
      return;
    }
    this.message = `Admiral Voss: ${collision.barbellId} has intersected Fleet Central. Run ended.`;
    this.achievementUnlocker?.('tether-hit-fleet-central');
    this.achievementNotifier?.('Beanstalk Conductor: introduce Fleet Central to the tether directly');
  }

  private drawPlanet(ctx: CanvasRenderingContext2D, center: Vec2, scale: number): void {
    const radius = this.displayState.planetRadius * scale;
    ctx.save();
    ctx.translate(center.x, center.y);
    if (this.civicPrimeImage.complete && this.civicPrimeImage.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(this.civicPrimeImage, -radius, -radius, radius * 2, radius * 2);
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fillStyle = '#356faa';
      ctx.fill();
    }
    this.drawSurfaceCannon(ctx, scale);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 12px system-ui'; ctx.fillText('1', radius+10, 18);
    ctx.restore();
  }

  private drawSurfaceCannon(ctx: CanvasRenderingContext2D, scale: number): void {
    const radius = this.displayState.planetRadius * scale;
    ctx.save();
    ctx.rotate(-75 * (Math.PI / 180));
    ctx.translate(radius - 5 * scale, 0);
    ctx.fillStyle = '#eac460';
    ctx.fillRect(-5 * scale, -4 * scale, 13 * scale, 8 * scale);
    ctx.fillStyle = '#d7e1de';
    ctx.fillRect(3 * scale, -2 * scale, 18 * scale, 4 * scale);
    ctx.restore();
  }

  private drawFleetCentral(ctx: CanvasRenderingContext2D, center: Vec2, scale: number): void {
    const station = getFleetCentralState({
      timeSeconds: this.displayState.timeSeconds,
      gravitationalParameter: this.displayState.gravitationalParameter,
    });
    const point = worldToCanvas(station.position, center, scale);
    const angle = Math.atan2(station.position.y, station.position.x);
    ctx.save();
    ctx.translate(point.x, point.y);
    ctx.rotate(-angle);
    if (imageIsReady(this.fleetCentralImage)) {
      const size = 38 * scale;
      ctx.drawImage(this.fleetCentralImage, -size * 0.5, -size * 0.5, size, size);
    } else {
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#93c5fd';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.rect(-13, -8, 26, 16);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.lineTo(-13, 0);
      ctx.moveTo(13, 0);
      ctx.lineTo(22, 0);
      ctx.stroke();
    }
    ctx.fillStyle = '#dbeafe';
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('5 · Fleet Central', 0, -14);
    ctx.restore();
  }

  private drawBarbells(ctx: CanvasRenderingContext2D, center: Vec2, scale: number): void {
    const transfers = this.availableDepartures();
    this.reconcileSelectedTransfer(transfers);
    const selected = transfers[this.selectedIndex];
    for (const barbell of this.displayState.barbells) {
      const inner = getEndpointState(barbell, 'inner');
      const outer = getEndpointState(barbell, 'outer');
      const innerPoint = worldToCanvas(inner.position, center, scale);
      const outerPoint = worldToCanvas(outer.position, center, scale);
      ctx.strokeStyle = '#d7e1de';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(innerPoint.x, innerPoint.y);
      ctx.lineTo(outerPoint.x, outerPoint.y);
      ctx.stroke();
      const slides = this.automaticCargo.slides.filter(slide => slide.barbellId === barbell.id);
      const visible = (endpoint: 'inner' | 'outer', kind: 'upmass' | 'downmass', amount: number) =>
        amount - slides.filter(slide => slide.to === endpoint && slide.kind === kind).reduce((sum, slide) => sum + slide.massTons, 0);
      this.drawEndpoint(ctx, innerPoint, visible('inner', 'upmass', inner.fill.upmassTons), visible('inner', 'downmass', inner.fill.downmassTons));
      this.drawEndpoint(ctx, outerPoint, visible('outer', 'upmass', outer.fill.upmassTons), visible('outer', 'downmass', outer.fill.downmassTons));
      for (const slide of slides) {
        const from = slide.from === 'inner' ? innerPoint : outerPoint;
        const to = slide.to === 'inner' ? innerPoint : outerPoint;
        const progress = slideProgress(slide);
        // Match the stationary cargo offsets so the dot never pops at either end.
        const offset = slide.kind === 'upmass' ? -7 : 7;
        const x = from.x + (to.x - from.x) * progress + offset;
        const y = from.y + (to.y - from.y) * progress + offset;
        ctx.save(); ctx.strokeStyle = slide.kind === 'upmass' ? '#7dd3fc' : '#f59e0b';
        ctx.lineWidth = 2; ctx.setLineDash([3, 4]);
        ctx.beginPath(); ctx.moveTo(from.x + offset, from.y + offset); ctx.lineTo(to.x + offset, to.y + offset); ctx.stroke();
        ctx.setLineDash([]); ctx.fillStyle = ctx.strokeStyle;
        ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.restore();
      }
      ctx.font = 'bold 12px system-ui'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#050709'; ctx.lineWidth = 3;
      const midpoint = { x: (innerPoint.x + outerPoint.x) / 2, y: (innerPoint.y + outerPoint.y) / 2 };
      const label = `${this.locationNumber(barbell.id)} · Stage ${this.locationNumber(barbell.id) - 1}${slides.length ? ' · moving cargo' : ''}`;
      ctx.strokeText(label, midpoint.x + 12, midpoint.y - 13); ctx.fillText(label, midpoint.x + 12, midpoint.y - 13);
      this.drawSelectionMarker(ctx, selected, barbell.id, 'inner', innerPoint, inner.fill.upmassTons, inner.fill.downmassTons);
      this.drawSelectionMarker(ctx, selected, barbell.id, 'outer', outerPoint, outer.fill.upmassTons, outer.fill.downmassTons);
    }
    this.drawSourceSelection(ctx, selected, center, scale);
  }

  private drawEndpoint(
    ctx: CanvasRenderingContext2D,
    point: Vec2,
    upmassTons: number,
    downmassTons: number,
  ): void {
    ctx.beginPath();
    ctx.arc(point.x, point.y, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#eef4f8';
    ctx.fill();
    if (upmassTons > 0) {
      ctx.beginPath();
      ctx.arc(point.x - 7, point.y - 7, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#7dd3fc';
      ctx.fill();
    }
    if (downmassTons > 0) {
      ctx.beginPath();
      ctx.arc(point.x + 7, point.y + 7, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#f59e0b';
      ctx.fill();
    }
  }

  private drawPayloads(ctx: CanvasRenderingContext2D, center: Vec2, scale: number): void {
    for (const payload of this.displayState.payloads) {
      const point = worldToCanvas(payload.position, center, scale);
      ctx.beginPath();
      ctx.arc(point.x, point.y, 6, 0, Math.PI * 2);
      ctx.fillStyle = payload.kind === 'upmass' ? '#7dd3fc' : '#f59e0b';
      ctx.fill();
    }
  }

  private drawSourceMasses(ctx: CanvasRenderingContext2D, center: Vec2, scale: number): void {
    const launcher = this.sourceMarkerPoint(CIVIC_PRIME_SOURCE_ID, center, scale);
    if (!this.isActiveSourceLaunch(CIVIC_PRIME_SOURCE_ID, 'upmass')) {
      ctx.beginPath();
      ctx.arc(launcher.x, launcher.y, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#7dd3fc';
      ctx.fill();
    }

    const fleet = this.sourceMarkerPoint('fleet-central-downmass-source', center, scale);
    if (!this.isActiveSourceLaunch('fleet-central-downmass-source', 'downmass')) {
      ctx.beginPath();
      ctx.arc(fleet.x, fleet.y, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#f59e0b';
      ctx.fill();
    }
  }

  private isActiveSourceLaunch(sourceBarbellId: string, kind: 'upmass' | 'downmass'): boolean {
    return this.flights.some(f => f.launch.target.sourceBarbellId === sourceBarbellId && f.launch.target.kind === kind);
  }

  private drawSelectionMarker(
    ctx: CanvasRenderingContext2D,
    selected: TransferOpportunity | undefined,
    barbellId: string,
    endpoint: 'inner' | 'outer',
    point: Vec2,
    upmassTons: number,
    downmassTons: number,
  ): void {
    if (!selected || selected.mode === 'source-load') {
      return;
    }
    if (selected.sourceBarbellId !== barbellId || selected.sourceEndpoint !== endpoint) {
      return;
    }
    const markerPoint = this.massMarkerPoint(point, selected.kind, upmassTons, downmassTons);
    ctx.save();
    ctx.strokeStyle = '#050709';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(markerPoint.x, markerPoint.y, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = selected.kind === 'upmass' ? '#7dd3fc' : '#f59e0b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(markerPoint.x, markerPoint.y, 13, 0, Math.PI * 2);
    ctx.stroke();
    if (this.isSoftHandoff(selected)) {
      ctx.strokeStyle = '#73e2b5'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(markerPoint.x, markerPoint.y, 18, 0, Math.PI * 2); ctx.stroke();
      const x = Math.max(8, Math.min(this.canvas.clientWidth - 98, markerPoint.x + 23));
      const y = Math.max(8, Math.min(this.canvas.clientHeight - 24, markerPoint.y - 25));
      ctx.fillStyle = '#102820'; ctx.fillRect(x, y, 90, 22);
      ctx.fillStyle = '#90f4ca'; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'left';
      ctx.fillText('Release now', x + 6, y + 15);
    }
    ctx.restore();
  }

  private massMarkerPoint(
    point: Vec2,
    kind: 'upmass' | 'downmass',
    upmassTons: number,
    downmassTons: number,
  ): Vec2 {
    if (kind === 'upmass' && upmassTons > 0) {
      return { x: point.x - 7, y: point.y - 7 };
    }
    if (kind === 'downmass' && downmassTons > 0) {
      return { x: point.x + 7, y: point.y + 7 };
    }
    return point;
  }

  private drawSourceSelection(
    ctx: CanvasRenderingContext2D,
    selected: TransferOpportunity | undefined,
    center: Vec2,
    scale: number,
  ): void {
    if (!selected || selected.mode !== 'source-load') {
      return;
    }
    const source = this.sourceMarkerPoint(selected.sourceBarbellId, center, scale);
    ctx.save();
    ctx.strokeStyle = '#050709';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(source.x, source.y, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = selected.kind === 'upmass' ? '#7dd3fc' : '#f59e0b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(source.x, source.y, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  /** Cargo dots and selection rings share the same screen-space offsets. */
  private sourceMarkerPoint(sourceId: string, center: Vec2, scale: number): Vec2 {
    const civic = sourceId === CIVIC_PRIME_SOURCE_ID;
    const position = civic ? this.surfaceLauncherPosition() : getFleetCentralState({
      timeSeconds: this.displayState.timeSeconds,
      gravitationalParameter: this.displayState.gravitationalParameter,
    }).position;
    const point = worldToCanvas(position, center, scale);
    return { x: point.x + (civic ? 5 : 22), y: point.y + (civic ? -3 : 16) };
  }

  private surfaceLauncherPosition(): Vec2 {
    return createSurfaceLauncherState().position;
  }

  private drawGameOver(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    ctx.save();
    ctx.fillStyle = 'rgba(5, 7, 9, 0.72)';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 28px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Run ended', width / 2, height / 2 - 8);
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('Run complete — results are below. Reset to try again.', width / 2, height / 2 + 24);
    ctx.restore();
  }

  private updateDisplays(): void {
    if (this.slowAssistButton) {
      this.slowAssistButton.textContent = `Window slow-down: ${this.slowAssistEnabled ? 'on' : 'off'}`;
      this.slowAssistButton.setAttribute('aria-pressed', String(this.slowAssistEnabled));
      this.slowAssistButton.disabled = this.gameOver;
    }
    if (this.slowAssistStatus) this.slowAssistStatus.textContent = this.gameOver ? 'Run ended'
      : this.autoplay ? 'Manual assist paused during auto-play'
      : this.launchAssist.active ? `Near-zero window · ${this.effectiveSpeed.toFixed(2)}× speed`
      : `Normal playback · ${this.speedMultiplier}×`;
    const flow = this.ledger.flow();
    if (this.flowDisplay) this.flowDisplay.textContent = [
      flowLine('Admitted', flow.admittedUpTons, flow.admittedDownTons),
      flowLine('Completed journeys', flow.completedUpTons, flow.completedDownTons),
    ].join('\n');
    if (this.autoplayButton) {
      this.autoplayButton.textContent = this.autoplay ? 'Auto-play: on' : 'Auto-play: off';
      this.autoplayButton.setAttribute('aria-pressed', String(this.autoplay));
      this.autoplayButton.disabled = this.gameOver;
    }
    if (this.endRunButton) this.endRunButton.disabled = this.gameOver;
    if (this.autoplayStatus) this.autoplayStatus.textContent = this.gameOver ? 'Run ended — see scoreboard.' : !this.autoplay
      ? 'Manual control · Auto-play seeks low added Δv; 0 means passive release.'
      : this.autoPlan ? `Auto: ${this.autoPlan.target.label} · ${Math.max(0,this.autoPlan.releaseTime-this.state.timeSeconds).toFixed(1)} s to action · planned |Δv| ${this.autoPlan.solution?.correctionMagnitude.toFixed(4) ?? '0.0000'} m/s`
      : `Auto: waiting for a safe release window${flow.netAdmittedTons > 0 ? ' · new feeds: downmass only' : flow.netAdmittedTons < 0 ? ' · new feeds: upmass only' : ''}.`;
    if (this.lastTransferDisplay) {
      const record = this.ledger.records.find(r => r.id === this.stickyRecordId);
      const caught = this.ledger.records.find(r => r.id === this.stickyCatchRecordId);
      this.lastTransferDisplay.hidden = !record && !caught;
      this.lastTransferDisplay.textContent = [record ? `Last launch — ${transferReadout(record)}` : '',
        caught && caught !== record ? `Last catch — ${transferReadout(caught)}` : ''].filter(Boolean).join('\n');
    }
    const transfers = this.availableDepartures();
    this.reconcileSelectedTransfer(transfers);
    const selected = transfers[this.selectedIndex];
    if (this.statsDisplay) {
      this.statsDisplay.textContent = [
        `Money: ${this.moneyVBucks} vBucks`,
        `Time: t=${this.state.timeSeconds.toFixed(1)} s`,
      ].join('\n');
    }
    if (this.selectionDisplay) {
      this.selectionDisplay.textContent = selected
          ? `Selection: ${selected.label} | ${selected.massTons.toFixed(0)} tons`
          : 'Selection: no legal transfer';
    }
    this.updateTimingDisplay(selected);
    if (this.releaseButton) {
      this.releaseButton.disabled = this.gameOver || !selected || !this.prediction?.converged;
      const goodWindow = this.isSoftHandoff(selected);
      this.releaseButton.dataset.window = goodWindow ? 'ready' : 'waiting';
      this.releaseButton.textContent = goodWindow ? 'Release now · Enter / Space' : 'Release · Enter / Space';
    }
    for (const button of this.transferControls?.querySelectorAll<HTMLButtonElement>('button[data-location]') ?? []) {
      const location = Number(button.dataset.location);
      const kind = button.dataset.kind;
      const option = transfers.find(t => this.locationNumber(t.sourceBarbellId) === location && t.kind === kind);
      const stage = this.state.barbells[location - 2];
      const moving = stage && this.automaticCargo.slides.find(slide => slide.barbellId === stage.id && slide.kind === kind);
      button.disabled = !option || this.gameOver;
      button.setAttribute('aria-pressed', String(!!option && option === selected));
      button.textContent = moving ? `${kind === 'upmass' ? '↑' : '↓'} Moving` : kind === 'upmass' ? '↑ Up' : '↓ Down';
      button.title = moving ? 'Cargo is moving across automatically' : option ? option.label : 'Empty, occupied, or reserved until cargo is ready';
    }
    if (this.transferBannerDisplay) {
      this.transferBannerDisplay.hidden = this.flights.length === 0;
      this.transferBannerDisplay.textContent = `${this.flights.length} in flight · other tethers remain available`;
    }
    if (this.admiralDisplay) {
      this.admiralDisplay.textContent = this.message.replace(/^Admiral Voss:\s*/, '');
    }
    if (this.admiralPortraitDisplay) {
      const portraitUrl = this.getAdmiralPortraitUrl();
      if (this.admiralPortraitDisplay.getAttribute('src') !== portraitUrl) {
        this.admiralPortraitDisplay.src = portraitUrl;
      }
    }
  }

  private isSoftHandoff(selected: TransferOpportunity | undefined): boolean {
    return !this.gameOver && !this.autoplay && selected?.mode === 'transfer' && selected.destinationKind !== 'planet-disposal'
      && this.prediction?.converged === true && handoffQuality(this.prediction.scalarCorrection, this.prediction.relativeCatchSpeed ?? Infinity) === 'ideal';
  }

  private updateTimingDisplay(selected: TransferOpportunity | undefined): void {
    if (!this.guidanceView) return;
    const empty = (headline: string, detail: string) => this.guidanceView!.update({ headline, detail, tone: 'neutral',
      release: { label: 'Release push', tone: 'neutral', verdict: 'No current reading' },
      catch: { label: 'Catch mismatch', tone: 'neutral', verdict: 'No current reading' },
    });
    if (this.gameOver) { empty('Run complete', 'Your transfer history is in the scoreboard.'); return; }
    if (this.autoplay) { empty('Auto-play is choosing transfers', 'Take manual control to see a live release window.'); return; }
    if (!selected) { empty('Cargo is on its way', this.automaticCargo.slides.length ? 'Caught cargo moves across automatically. Launch controls return when it reaches the other end.' : 'Occupied tethers become available after catch.'); return; }
    const solution = this.prediction;
    if (!solution?.converged) { empty('Wait for an intercept', 'No solution within one orbit for the selected cargo.'); return; }
    const disposal = selected.destinationKind === 'planet-disposal';
    const powered = selected.mode === 'source-load';
    let arrival = solution.relativeCatchSpeed;
    if (disposal) {
      arrival = this.impactSpeeds.get(solution);
      if (arrival === undefined) {
        const payload = createPayloadFromSourceState('preview', selected, getTransferSourceState(this.state, selected), solution.deltaVelocity);
        arrival = length(propagateKepler(payload, this.state.gravitationalParameter, solution.catchElapsedSeconds!).velocity);
        this.impactSpeeds.set(solution, arrival);
      }
    }
    const release = Math.abs(solution.scalarCorrection);
    const quality = handoffQuality(release, arrival ?? Infinity);
    const cost = quoteTransferCost(selected, solution.correctionMagnitude, solution.relativeCatchSpeed ?? 0);
    const softCatch = arrival !== undefined && arrival <= .25;
    const reading: GuidanceReading = {
      headline: powered ? 'Powered launch ready' : disposal ? 'Disposal trajectory ready'
        : quality === 'ideal' ? 'Release now — soft handoff'
        : release <= .05 && !softCatch ? 'Light release, harder catch'
        : quality === 'gentle' ? 'Good window — room to improve' : 'Wait for a softer handoff',
      detail: `${powered ? 'Source launches need thrust. ' : disposal ? 'Surface impact is expected. ' : 'Aim for both markers near zero. '}${solution.catchElapsedSeconds!.toFixed(1)} s to ${disposal ? 'impact' : 'catch'} · ${cost < 0 ? 'earns' : 'costs'} ${Math.abs(cost)} vBucks`,
      tone: powered || disposal ? 'neutral' : quality === 'ideal' ? 'good' : 'warm',
      release: { label: powered ? 'Launch thrust Δv' : 'Release push Δv', value: solution.scalarCorrection, signed: true,
        tone: powered ? 'neutral' : release <= .05 ? 'good' : release <= .2 ? 'warm' : 'poor',
        verdict: powered ? 'Powered launch' : release <= .05 ? 'Nearly passive' : release <= .2 ? 'Small push' : 'Large push' },
      catch: { label: disposal ? 'Impact speed' : 'Catch mismatch', value: arrival,
        tone: disposal || arrival === undefined ? 'neutral' : softCatch ? 'good' : arrival <= 1 ? 'warm' : 'poor',
        verdict: disposal ? 'Controlled disposal' : arrival === undefined ? 'Unknown' : softCatch ? 'Soft catch' : arrival <= 1 ? 'Firm catch' : 'Hard catch' },
    };
    this.guidanceView.update(reading);
  }

  private getAdmiralPortraitUrl(): string {
    if (this.gameOver || this.message.includes('intersected')) {
      return admiralVossPanicUrl;
    }
    if (this.moneyVBucks < 1000) {
      return admiralVossPanicUrl;
    }
    if (this.moneyVBucks < 2200 || this.message.includes('No usable') || this.message.includes('cannot launch')) {
      return admiralVossAlarmedUrl;
    }
    if (this.message.includes('accepted') || this.message.includes('Source transfer complete')) {
      return admiralVossApprovalUrl;
    }
    if (this.message.includes('Correction') || this.message.includes('Catch speed')) {
      return admiralVossConcernUrl;
    }
    return admiralVossUrl;
  }

  private updateSpeedButtons(): void {
    this.speedButtons.forEach(button => {
      const selected = Number(button.dataset.beanstalkSpeed) === this.speedMultiplier;
      button.classList.toggle('beanstalk-speed-button-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
  }

  private adjustSpeed(direction: -1 | 1): void {
    const speeds = [1, 2, 4, 8, 16, 32];
    const currentIndex = speeds.indexOf(this.speedMultiplier);
    const nextIndex = Math.max(0, Math.min(speeds.length - 1, currentIndex + direction));
    this.speedMultiplier = speeds[nextIndex] ?? 1;
    this.updateSpeedButtons();
  }

  private awardFirstLaunch(): void {
    if (this.hasAwardedFirstLaunch) {
      return;
    }
    this.hasAwardedFirstLaunch = true;
    this.achievementUnlocker?.('first-mass-launch');
    this.achievementNotifier?.('Beanstalk Conductor: launch a mass');
  }

  private reconcileSelectedTransfer(transfers: TransferOpportunity[]): void {
    if (transfers.length <= 0) {
      this.selectedIndex = 0;
      this.selectedTransferKey = null;
      return;
    }
    if (this.selectedTransferKey) {
      const existingIndex = transfers.findIndex(transfer => transferKey(transfer) === this.selectedTransferKey);
      if (existingIndex >= 0) {
        this.selectedIndex = existingIndex;
        return;
      }
    }
    if (this.selectedIndex < 0 || this.selectedIndex >= transfers.length) {
      this.selectedIndex = 0;
    }
    this.storeSelectedTransfer(transfers);
  }

  private storeSelectedTransfer(transfers: TransferOpportunity[]): void {
    this.selectedTransferKey = transfers[this.selectedIndex]
      ? transferKey(transfers[this.selectedIndex])
      : null;
  }
}

function worldToCanvas(position: Vec2, center: Vec2, scale: number): Vec2 {
  return {
    x: center.x + position.x * scale,
    y: center.y - position.y * scale,
  };
}

function imageIsReady(image: HTMLImageElement): boolean {
  return image.complete && image.naturalWidth > 0;
}
