import Phaser from 'phaser';
import type {
  BossId,
  CrateKind,
  EffectiveStats,
  EnemyId,
  FormationDef,
  RunMode,
  RunState,
  ShipId,
  ShopSlot,
  WeaponId,
} from '../types/game';
import {
  CRATE,
  DT_CLAMP_MS,
  ENDLESS_MAX_STAGE,
  GAME_H,
  GAME_W,
  MARGIN,
  MAX_ALIVE,
  PLAYER_HITBOX,
  SECTIONS_PER_STAGE,
  TOTAL_STAGES,
} from '../config/gameConfig';
import { ITEMS, ITEM_LIST } from '../data/items';
import { ENEMIES } from '../data/enemies';
import { ATTACKS } from '../data/attacks';
import { BOSS_ORDER } from '../data/bosses';
import { SHIPS, SHIP_ORDER } from '../data/ships';
import { rewardMulOf, sectionIndexOf } from '../data/rewards';
import { stageAt } from '../data/stages';
import { addCoins, addItem, addScore, createRun, damagePlayer, healPlayer, shipOf } from '../core/RunState';
import { loadSave, writeSave, clearRunSave, loadRunSave, writeRunSave } from '../core/save';
import { applyRecords } from '../core/records';
import { bossScale, mobHpMul } from '../core/scaling';
import { makeRng, type Rng } from '../core/rng';
import { manualMerge, tryMerge } from '../core/merge';
import { effectiveStats, damageTakenBonus, enemyBulletSpeedFactor } from '../systems/StatSystem';
import {
  createEffectState,
  onBulletHit,
  onCoinPickup,
  onEnemyKilled,
  onPlayerHit,
  onSectionStart,
  onSectionEnd,
  onShot,
  tickEffects,
  type EffectState,
  type HookApi,
} from '../systems/ItemEffects';
import { StageSystem, type StageEvent } from '../systems/StageSystem';
import { WeaponSystem, type BulletRequest } from '../systems/WeaponSystem';
import { fireAttack } from '../systems/AttackSystem';
import { entryAnchor, layout as formationLayout } from '../systems/FormationSystem';
import { buySlot, rerollShop, rollShop, sellWeapon, toggleLock } from '../systems/ShopSystem';
import { crateDropChance, rollCrateKind, supplyCoins } from '../systems/CrateSystem';
import { createPools, type Pools } from '../entities/pools';
import { Player } from '../entities/Player';
import { Enemy } from '../entities/Enemy';
import { Boss } from '../entities/Boss';
import { Projectile } from '../entities/Projectile';
import { Pickup } from '../entities/Pickup';
import { Crate } from '../entities/Crate';
import { createHud, type Hud } from '../ui/hud';
import { renderSidePanels } from '../ui/panels';
import { closeShop, openShop, refreshShop } from '../ui/shopOverlay';
import { closePause, openPause, openResult, openSelect } from '../ui/overlays';
import { closeDrawer, openDrawer } from '../ui/drawer';
import { closeHome, closePanels, openHome } from '../ui/homeOverlay';
import { closeCodex, openCodex, type CodexPreviews } from '../ui/codexOverlay';
import { layout, type LayoutInfo } from '../ui/layout';
import { toast } from '../ui/dom';
import { setWeaponArt, weaponIcon } from '../ui/marks';
import { WEAPON_IDS, WEAPONS } from '../data/weapons';
import { audio } from '../systems/AudioSystem';

type Phase = 'select' | 'battle' | 'shop' | 'result';

export class BattleScene extends Phaser.Scene {
  private run!: RunState;
  private phase: Phase = 'select';
  private player!: Player;
  private pools!: Pools;
  private hud!: Hud;
  private stats!: EffectiveStats;
  private stageSys: StageSystem | null = null;
  private boss: Boss | null = null;
  private bossBar!: HTMLElement;
  private bossBarFill!: HTMLElement;
  private bossName!: HTMLElement;
  private bossColliders: Phaser.Physics.Arcade.Collider[] = [];
  private weapons!: WeaponSystem;
  private effects: EffectState = createEffectState();
  private rng!: Rng;
  private cursorKeys: Phaser.Types.Input.Keyboard.CursorKeys | null = null;
  private wasd: Record<string, Phaser.Input.Keyboard.Key> = {};
  private drag: { x: number; y: number } | null = null;
  private paused = false;
  private soundOn = true;
  private sectionK = 1;
  private droneUntil = 0;
  private droneCd = 0;
  private droneDamage = 2;
  private droneSprite: Phaser.GameObjects.Image | null = null;
  private stars!: Phaser.GameObjects.TileSprite;
  private pods: Phaser.GameObjects.Image[] = [];
  private orbs: Phaser.GameObjects.Image[] = [];
  private shields: Phaser.GameObjects.Image[] = [];
  private motes: Phaser.GameObjects.Image[] = [];
  private podWeapon: number[] = [];
  private podPos: { x: number; y: number }[] = [];
  private playerVelX = 0;
  private prevPlayerX = 0;
  private orbWeapon: number[] = [];
  private shieldWeapon: number[] = [];
  private shieldHits: number[] = [];
  private shieldMax: number[] = [];
  private shieldShape = '';
  private brokenWeapons: boolean[] = [];
  private gmInvincible = false;
  private gmNoBreak = false;
  private gm: typeof import('../dev/gmPanel') | null = null;
  private shieldRing!: Phaser.GameObjects.Image;
  private attachTime = 0;
  private wallCdX = 0;
  private wallCdY = 0;
  private perf!: HTMLElement;
  private perfVisible = false;
  private perfTimer = 0;
  private actions!: HTMLElement;
  private actionScore!: HTMLElement;
  private degrade = 0;
  private lowFpsMs = 0;
  private reducedMotion = false;
  private skipHomeNext = false;
  private pendingMode: RunMode = 'normal';
  private floatCount = 0;
  private effectApi!: HookApi;
  private lastLocks: ShopSlot[] = [];
  private visibleHandler: (() => void) | null = null;

  constructor() {
    super('Battle');
  }

  init(data?: { skipHome?: boolean; mode?: RunMode }): void {
    this.skipHomeNext = data?.skipHome === true;
    this.pendingMode = data?.mode === 'endless' ? 'endless' : 'normal';
  }

  create(): void {
    this.phase = 'select';
    this.paused = false;
    this.boss = null;
    this.stageSys = null;
    this.cursorKeys = null;
    this.wasd = {};
    this.drag = null;
    this.droneUntil = 0;
    this.droneCd = 0;
    this.sectionK = 1;

    this.soundOn = loadSave().settings.sound;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.pools = createPools(this);
    this.stars = this.add.tileSprite(0, 0, GAME_W, GAME_H, 'bg-stars').setOrigin(0, 0).setDepth(-10);
    this.player = new Player(this);
    this.player.configure('ship-dart', PLAYER_HITBOX);
    this.resetPlayerMotion();
    this.player.setVisible(false);

    this.hud = createHud();
    this.mountHud();

    this.bossBar = document.createElement('div');
    this.bossBar.className = 'boss-bar';
    this.bossBarFill = document.createElement('i');
    this.bossBar.appendChild(this.bossBarFill);
    this.bossName = document.createElement('span');
    this.bossName.className = 'boss-name';
    this.bossBar.appendChild(this.bossName);
    this.bossBar.style.display = 'none';
    layout.uiEl.appendChild(this.bossBar);

    this.droneSprite = this.add.image(-100, -100, 'drone').setDepth(19).setVisible(false);
    this.shieldRing = this.add.image(-200, -200, 'attach-shield').setDepth(17).setVisible(false);
    this.pods = [];
    this.orbs = [];
    this.shields = [];
    this.podWeapon = [];
    this.podPos = [];
    this.orbWeapon = [];
    this.shieldWeapon = [];
    this.shieldHits = [];
    this.shieldMax = [];
    this.shieldShape = '';
    this.brokenWeapons = [];
    this.motes = [];
    this.attachTime = 0;

    this.perf = document.createElement('div');
    this.perf.className = 'perf';
    this.perf.style.display = 'none';
    layout.uiEl.appendChild(this.perf);
    audio.setEnabled(this.soundOn);

    this.actions = document.createElement('div');
    this.actions.className = 'hud-actions';
    this.actionScore = document.createElement('span');
    this.actionScore.className = 'hud-score-inline';
    this.actionScore.title = '得分';
    const pauseBtn = document.createElement('button');
    pauseBtn.type = 'button';
    pauseBtn.className = 'btn btn-icon';
    pauseBtn.textContent = '≡';
    pauseBtn.title = '菜单';
    pauseBtn.addEventListener('click', () => this.togglePause());
    this.actions.append(this.actionScore, pauseBtn);

    this.effectApi = this.buildHookApi();
    this.setupInput();
    this.setupCollisions();
    this.buildWeaponArt();

    if (import.meta.env.DEV) {
      void import('../dev/gmPanel').then((mod) => {
        this.gm = mod;
        mod.mount({
          state: () => ({
            active: Boolean(this.run),
            weapons: this.run ? this.run.weapons.map((w) => ({ id: w.id, tier: w.tier })) : [],
            invincible: this.gmInvincible,
            noBreak: this.gmNoBreak,
            stage: this.run?.stageIndex ?? 1,
            section: this.run?.sectionIndex ?? 1,
            mode: this.run?.mode ?? 'normal',
          }),
          grant: (id, tier) => this.gmEquip(id, tier, false),
          trial: (id, tier) => this.gmEquip(id, tier, true),
          clear: () => {
            if (!this.run) return;
            this.run.weapons = [];
            this.afterGmWeapons();
          },
          addCoins: (amount) => {
            if (!this.run) return;
            addCoins(this.run, amount);
            this.updateHud();
          },
          setInvincible: (on) => {
            this.gmInvincible = on;
          },
          setNoBreak: (on) => {
            this.gmNoBreak = on;
          },
          jump: (stage, section) => this.gmJump(stage, section),
        });
      });
    }

    layout.onChange((info) => this.onLayout(info));

    if (this.skipHomeNext) {
      this.skipHomeNext = false;
      this.showSelect();
    } else {
      this.showHome();
    }

    this.visibleHandler = () => {
      if (document.hidden && this.phase === 'battle' && !this.paused) this.setPaused(true);
    };
    document.addEventListener('visibilitychange', this.visibleHandler);

    this.events.once('shutdown', () => {
      if (this.visibleHandler) document.removeEventListener('visibilitychange', this.visibleHandler);
      this.hud.root.remove();
      this.bossBar.remove();
      this.actions.remove();
      closePause();
      closeShop();
    });
  }

  private save = loadSave();

  // ---------------------------------------------------------------- 运行

  private startRun(shipId: ShipId): void {
    clearRunSave();
    this.run = createRun(shipId, undefined, this.pendingMode);
    this.lastLocks = [];
    this.rng = makeRng(this.run.seed);
    this.weapons = new WeaponSystem(SHIPS[shipId]);
    this.effects = createEffectState();
    this.stats = effectiveStats(this.run);
    this.run.shotsFired = 0;
    this.run.coins = 0;
    this.degrade = this.reducedMotion ? 2 : 0;
    this.lowFpsMs = 0;
    this.floatCount = 0;
    this.stars.setVisible(!this.reducedMotion);

    const ship = shipOf(this.run);
    this.player.configure(`ship-${shipId}`, PLAYER_HITBOX);
    this.resetPlayerMotion();
    this.player.setInvulnerable(ship.invulnMs);
    this.player.setVisible(true);

    this.startSection(1, 1);
    this.writeSaveSafe();
  }

  private startSection(stage: number, section: number): void {
    this.run.stageIndex = stage;
    this.run.sectionIndex = section;
    this.run.shop = null;
    this.sectionK = sectionIndexOf(stage, section);

    // 新的一段：所有武器恢复，护盾重新充能，僚机回到编队位
    this.brokenWeapons = this.run.weapons.map(() => false);
    this.weapons.setBroken(this.brokenWeapons);
    this.podPos = [];

    const stageDef = stageAt(stage, this.run.mode);
    const sectionDef = stageDef.sections[section - 1];
    this.stageSys = new StageSystem(sectionDef, this.rng);
    this.phase = 'battle';
    this.paused = false;
    this.boss = null;
    this.clearBossBar();

    this.stats = effectiveStats(this.run);
    onSectionStart(this.run, this.effectApi);
    if ((this.run.items['crate-factory'] ?? 0) > 0) this.spawnCrate();

    this.physics.resume();
    this.input.enabled = true;
    this.updateHud();
    this.renderPanels();
    this.shieldHits = this.shieldMax.slice();
    this.renderLoadout();
  }

  private endSection(): void {
    const stage = this.run.stageIndex;
    const section = this.run.sectionIndex;

    onSectionEnd(this.run);
    this.flushCrates();
    this.flushPickups();
    this.stats = effectiveStats(this.run);
    this.clearField();

    if (this.run.hp <= 0) {
      this.endRun(false);
      return;
    }

    if (this.run.mode === 'normal' && stage === TOTAL_STAGES && section === SECTIONS_PER_STAGE) {
      this.endRun(true);
      return;
    }

    this.phase = 'shop';
    audio.play('section');
    this.physics.pause();
    this.input.enabled = false;

    const shop = rollShop(this.run, this.rng, this.sectionK);
    for (let i = 0; i < this.lastLocks.length && i < shop.slots.length; i += 1) {
      shop.slots[i] = this.lastLocks[i];
    }
    this.lastLocks = [];
    this.run.shop = shop;
    this.persistRun();
    this.openShopUI();
    this.updateHud();
  }

  /** 只在商店里落盘：读档后必定回到本次结算商店，战场局面一律不记录。 */
  private persistRun(): void {
    if (!this.run || !this.run.shop) return;
    writeRunSave(this.run);
  }

  private openShopUI(): void {
    const k = this.sectionK;
    openShop(this.run, this.stats, k, {
      onBuy: (i) => {
        const before = this.run.weapons.length;
        const slot = this.run.shop?.slots[i];
        const res = buySlot(this.run, i);
        if (res === 'ok') {
          this.stats = effectiveStats(this.run);
          this.weapons.sync(this.run);
          this.renderPanels();
          if (this.run.weapons.length < before) {
            audio.play('merge');
            toast('武器合成成功');
          } else {
            audio.play('buy');
            if (slot) {
              const name =
                slot.kind === 'weapon'
                  ? WEAPONS[slot.id as WeaponId]?.name
                  : ITEMS[slot.id]?.name;
              if (name) toast(`获得 ${name}`);
            }
          }
        }
        refreshShop(this.run, this.stats);
        this.updateHud();
        this.persistRun();
      },
      onSell: (i) => {
        sellWeapon(this.run, i, k, this.stats.recyclePct);
        this.stats = effectiveStats(this.run);
        this.weapons.sync(this.run);
        this.renderPanels();
        refreshShop(this.run, this.stats);
        this.updateHud();
        this.persistRun();
      },
      onLock: (i) => {
        toggleLock(this.run, i);
        refreshShop(this.run, this.stats);
        this.persistRun();
      },
      onMerge: (i) => {
        const res = manualMerge(this.run.weapons, i);
        if (!res) return;
        this.run.weapons = res.weapons;
        this.stats = effectiveStats(this.run);
        this.weapons.sync(this.run);
        this.renderPanels();
        refreshShop(this.run, this.stats);
        this.persistRun();
        audio.play('merge');
        toast(`合成成功 · 阶 ${res.tier}`);
      },
      onReroll: () => {
        rerollShop(this.run, this.rng, k);
        refreshShop(this.run, this.stats);
        this.persistRun();
      },
      onNext: () => {
        closeShop();
        this.advanceAfterShop();
      },
    });
  }

  private advanceAfterShop(): void {
    // 已购商品不再受锁保护，避免把「已售」格子带进下一段商店
    this.lastLocks = (this.run.shop?.slots ?? []).filter((s) => s.locked && !s.sold);
    const stage = this.run.stageIndex;
    const section = this.run.sectionIndex;
    if (section < SECTIONS_PER_STAGE) this.startSection(stage, section + 1);
    else if (this.run.mode === 'endless' || stage < TOTAL_STAGES) this.startSection(stage + 1, 1);
    else this.endRun(true);
  }

  private endRun(win: boolean): void {
    clearRunSave();
    this.phase = 'result';
    this.physics.pause();
    this.input.enabled = false;
    this.clearBossBar();

    audio.play('over');
    const prev = loadSave();
    const mode = this.run.mode;
    const record = applyRecords(
      prev,
      {
        mode,
        stage: this.run.stageIndex,
        section: this.run.sectionIndex,
        kills: this.run.kills,
        score: this.run.score,
      },
      win,
    );
    this.save = writeSave(record.patch);

    openResult(
      {
        mode,
        win,
        stage: this.run.stageIndex,
        section: this.run.sectionIndex,
        kills: this.run.kills,
        score: this.run.score,
        coins: this.run.coins,
        timeMs: this.run.elapsedMs,
        shipId: this.run.shipId,
        bestScore: record.bestScore,
        bestStage: record.bestStage,
        isNewBest: record.isNewBest,
      },
      () => this.restartRun(true, mode),
      () => this.restartRun(false),
    );
  }

  private restartRun(skipHome: boolean, mode?: RunMode): void {
    clearRunSave();
    this.closePanelsSafe();
    this.scene.restart({ skipHome, mode });
  }

  private closePanelsSafe(): void {
    closeHome();
    closePanels();
    closeCodex();
  }

  private showHome(): void {
    const save = loadSave();
    const runSave = loadRunSave();
    openHome(save, {
      onStart: (mode) => {
        clearRunSave();
        this.pendingMode = mode;
        closeHome();
        closePanels();
        this.showSelect();
      },
      onContinue: runSave
        ? () => {
            closeHome();
            closePanels();
            this.resumeRun(runSave.run);
          }
        : undefined,
      onCodex: () => openCodex(this.buildCodexPreviews()),
      shipArt: SHIP_ORDER.slice(0, 3)
        .map((id) => this.texturePreview(`ship-${id}`, 96))
        .filter((url): url is string => Boolean(url)),
      resumeLabel: runSave
        ? `${runSave.run.mode === 'endless' ? '无尽 · ' : ''}第 ${runSave.run.stageIndex} 关 · 段 ${runSave.run.sectionIndex}`
        : undefined,
      soundOn: this.soundOn,
      onToggleSound: () => {
        this.soundOn = !this.soundOn;
        audio.setEnabled(this.soundOn);
        this.save = writeSave({ settings: { sound: this.soundOn } });
        return this.soundOn;
      },
    });
  }

  /** 从商店档恢复：只还原已结算的进度与商品，不重建战场。 */
  private resumeRun(saved: RunState): void {
    this.run = saved;
    this.lastLocks = [];
    this.rng = makeRng(saved.seed);
    this.weapons = new WeaponSystem(shipOf(saved));
    this.effects = createEffectState();
    this.stats = effectiveStats(saved);
    this.sectionK = sectionIndexOf(saved.stageIndex, saved.sectionIndex);
    this.phase = 'shop';
    this.paused = false;
    this.boss = null;
    this.stageSys = null;
    this.clearBossBar();
    this.droneUntil = 0;
    this.droneCd = 0;
    this.degrade = this.reducedMotion ? 2 : 0;
    this.lowFpsMs = 0;
    this.floatCount = 0;
    this.stars.setVisible(!this.reducedMotion);

    this.player.configure(`ship-${saved.shipId}`, PLAYER_HITBOX);
    this.resetPlayerMotion();
    this.player.setVisible(true);
    this.weapons.sync(saved);

    this.physics.pause();
    this.input.enabled = false;
    this.openShopUI();
    this.updateHud();
    this.renderPanels();
  }

  private showSelect(): void {
    const previews: Partial<Record<ShipId, string>> = {};
    for (const id of SHIP_ORDER) {
      const src = this.textures.get(`ship-${id}`).getSourceImage() as HTMLCanvasElement | null;
      if (src && typeof src.toDataURL === 'function') previews[id] = src.toDataURL();
    }
    const mode = this.pendingMode;
    const best =
      mode === 'endless'
        ? { score: this.save.endlessBestScore, stage: this.save.endlessBestStage }
        : { score: this.save.bestScore, stage: this.save.bestStage };
    openSelect((shipId) => this.startRun(shipId), best, previews, mode);
  }

  /** 把运行时生成的纹理截成小图，供图鉴展示（不落盘）。 */
  private texturePreview(key: string, max = 128): string | undefined {
    if (!this.textures.exists(key)) return undefined;
    const source = this.textures.get(key).getSourceImage() as HTMLCanvasElement | HTMLImageElement | null;
    if (!source || !source.width || !source.height) return undefined;
    const scale = Math.min(1, max / Math.max(source.width, source.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(source.width * scale));
    canvas.height = Math.max(1, Math.round(source.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/png');
  }

  private buildCodexPreviews(): CodexPreviews {
    const ships: CodexPreviews['ships'] = {};
    for (const id of SHIP_ORDER) ships[id] = this.texturePreview(`ship-${id}`);
    const enemies: CodexPreviews['enemies'] = {};
    for (const id of Object.keys(ENEMIES) as EnemyId[]) enemies[id] = this.texturePreview(`enemy-${id}`);
    const bosses: CodexPreviews['bosses'] = {};
    for (const id of BOSS_ORDER) bosses[id] = this.texturePreview(`boss-${id}`);
    return { ships, enemies, bosses };
  }

  /** 用实战机载/环绕模块贴图生成武器图标（不是子弹），商店 / 图鉴 / 战况与画面同源。 */
  private buildWeaponArt(): void {
    const art: Record<string, string> = {};
    for (const id of WEAPON_IDS) {
      for (let tier = 1; tier <= 4; tier += 1) {
        const key = `mount-${id}-${tier}`;
        if (!this.textures.exists(key)) continue;
        const source = this.textures.get(key).getSourceImage() as HTMLCanvasElement | HTMLImageElement | null;
        if (!source || !source.width || !source.height) continue;
        const size = 64;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;
        // 所有阶级共用同一像素比例，让高阶模块在 UI 里也确实更大
        const scale = 52 / (24 * 1.27);
        const w = source.width * scale;
        const h = source.height * scale;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(source, (size - w) / 2, (size - h) / 2, w, h);
        ctx.globalCompositeOperation = 'source-in';
        ctx.fillStyle = `#${WEAPONS[id].color.toString(16).padStart(6, '0')}`;
        ctx.fillRect(0, 0, size, size);
        art[`${id}:${tier}`] = canvas.toDataURL('image/png');
      }
    }
    setWeaponArt(art);
  }

  private writeSaveSafe(): void {
    this.save = writeSave({ settings: { sound: this.soundOn } });
  }

  // ---------------------------------------------------------------- 输入

  private setupInput(): void {
    const kb = this.input.keyboard;
    if (kb) {
      this.cursorKeys = kb.createCursorKeys();
      this.wasd = kb.addKeys('W,A,S,D') as Record<string, Phaser.Input.Keyboard.Key>;
      kb.on('keydown-ESC', () => this.togglePause());
      kb.on('keydown-P', () => this.togglePause());
      kb.on('keydown-F1', (ev: KeyboardEvent) => {
        ev.preventDefault();
        this.perfVisible = !this.perfVisible;
        this.perf.style.display = this.perfVisible ? 'block' : 'none';
      });
    }

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      this.drag = { x: p.x, y: p.y };
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!p.isDown || !this.drag) return;
      const dx = p.x - this.drag.x;
      const dy = p.y - this.drag.y;
      this.drag = { x: p.x, y: p.y };
      if (this.phase !== 'battle' || this.paused) return;
      this.movePlayer(dx, dy);
    });
    this.input.on('pointerup', () => {
      this.drag = null;
    });
  }

  private movePlayer(dx: number, dy: number): void {
    const wantX = this.player.x + dx;
    const wantY = this.player.y + dy;
    this.player.x = wantX;
    this.player.y = wantY;
    this.player.clampPosition();
    const nx = this.player.x;
    const ny = this.player.y;

    if (Math.abs(nx - wantX) > 0.5) this.hitWall(nx, ny, wantX > nx ? 'right' : 'left');
    if (Math.abs(ny - wantY) > 0.5) this.hitWall(nx, ny, wantY > ny ? 'bottom' : 'top');

    const body = this.player.body as Phaser.Physics.Arcade.Body | null;
    body?.reset(nx, ny);
  }

  /** 撞到可玩区边界时，在接触点亮一小片六边形壁障。 */
  private hitWall(x: number, y: number, side: 'left' | 'right' | 'top' | 'bottom'): void {
    const now = this.time.now;
    if (side === 'left' || side === 'right') {
      if (now - this.wallCdX < 120) return;
      this.wallCdX = now;
    } else {
      if (now - this.wallCdY < 120) return;
      this.wallCdY = now;
    }

    const vertical = side === 'left' || side === 'right';
    const sign = side === 'left' || side === 'top' ? 1 : -1;

    // 墙面法线方向：侧墙在左右，上下墙在上下
    const wallX = side === 'left' ? 12 : GAME_W - 12;
    const wallY = side === 'top' ? 12 : GAME_H - 12;

    for (let i = -1; i <= 1; i += 1) {
      // 离撞击点越远，透视收缩越明显、亮度越低
      const near = 1 - Math.abs(i) * 0.22;
      const along = i * 22;

      if (vertical) {
        const fx = wallX;
        const fy = y + along;
        // 后层：向墙外偏移，做出"厚度"
        const back = this.add
          .image(fx - sign * 9, fy, 'hex-wall')
          .setDepth(18)
          .setTint(0x2c6f9a)
          .setAlpha(0.55)
          .setScale(0.34 * near, 0.95 * near)
          .setRotation(0);
        const front = this.add
          .image(fx, fy, 'hex-wall')
          .setDepth(19)
          .setTint(0x9fe8ff)
          .setAlpha(0.9)
          .setScale(0.42 * near, 1.0 * near)
          .setRotation(0);
        this.fadeWall(back, 0.34 * near, 0.95 * near);
        this.fadeWall(front, 0.42 * near, 1.0 * near);
      } else {
        const fx = x + along;
        const fy = wallY;
        const back = this.add
          .image(fx, fy - sign * 9, 'hex-wall')
          .setDepth(18)
          .setTint(0x2c6f9a)
          .setAlpha(0.55)
          .setScale(0.95 * near, 0.34 * near)
          .setRotation(0);
        const front = this.add
          .image(fx, fy, 'hex-wall')
          .setDepth(19)
          .setTint(0x9fe8ff)
          .setAlpha(0.9)
          .setScale(1.0 * near, 0.42 * near)
          .setRotation(0);
        this.fadeWall(back, 0.95 * near, 0.34 * near);
        this.fadeWall(front, 1.0 * near, 0.42 * near);
      }
    }
  }

  /** 壁障淡出：保持透视比例的轻微放大。 */
  private fadeWall(img: Phaser.GameObjects.Image, sx: number, sy: number): void {
    this.tweens.add({
      targets: img,
      scaleX: sx * 1.12,
      scaleY: sy * 1.12,
      alpha: 0,
      duration: 300,
      ease: 'Quad.easeOut',
      onComplete: () => img.destroy(),
    });
  }

  /** 侧向入场的敌人先从黑洞里出来，避免凭空出现。 */
  private spawnPortal(x: number, y: number): void {
    const img = this.add
      .image(x, y, 'portal')
      .setDepth(9)
      .setTint(0xc9a2ff)
      .setAlpha(0.8)
      .setScale(0.35);
    this.tweens.add({
      targets: img,
      scale: 1.25,
      alpha: 0,
      angle: 160,
      duration: 460,
      ease: 'Quad.easeOut',
      onComplete: () => img.destroy(),
    });
  }

  private togglePause(): void {
    if (this.phase !== 'battle') return;
    this.setPaused(!this.paused);
  }

  private setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) {
      this.physics.pause();
      openPause(
        {
          onResume: () => {
            this.setPaused(false);
          },
          onRestart: () => this.restartRun(true, this.run?.mode),
          onStats: () => {
            if (this.run) openDrawer(this.run, this.stats);
          },
          onToggleSound: () => {
            this.soundOn = !this.soundOn;
            audio.setEnabled(this.soundOn);
            this.writeSaveSafe();
            return this.soundOn;
          },
        },
        this.soundOn,
      );
    } else {
      closePause();
      this.physics.resume();
    }
  }

  // ---------------------------------------------------------------- 碰撞

  private setupCollisions(): void {
    this.physics.add.overlap(this.pools.playerBullets, this.pools.enemies, (a, b) => {
      const bullet = a as unknown as Projectile;
      const enemy = b as unknown as Enemy;
      if (!bullet.active || !enemy.active) return;
      this.hitEnemy(bullet, enemy);
    });

    this.physics.add.overlap(this.pools.enemyBullets, this.player, (_player, b) => {
      const bullet = b as unknown as Projectile;
      if (!bullet.active) return;
      bullet.despawn();
      this.hitPlayer(1);
    });

    this.physics.add.overlap(this.pools.enemies, this.player, (_a, b) => {
      const enemy = b as unknown as Enemy;
      if (!enemy.active) return;
      this.hitPlayer(1);
      this.pushPlayerAway(enemy.x, enemy.y);
    });

    this.physics.add.overlap(this.pools.pickups, this.player, (_a, b) => {
      const pickup = b as unknown as Pickup;
      if (!pickup.active) return;
      this.collectPickup(pickup);
    });

    this.physics.add.overlap(this.pools.crates, this.player, (_a, b) => {
      const crate = b as unknown as Crate;
      if (!crate.active) return;
      this.openCrate(crate);
    });
  }

  private hitEnemy(bullet: Projectile, enemy: Enemy): void {
    const crit = this.rng.chance(this.stats.critChance);
    const dmg = bullet.damage * (crit ? this.stats.critMult : 1);
    const dead = enemy.hurt(dmg);

    onBulletHit(this.run, { x: enemy.x, y: enemy.y, damage: dmg, crit }, this.effectApi, this.effects);
    audio.play('hit');
    if (crit) this.floatText(enemy.x, enemy.y - 12, `${Math.round(dmg)}`, '#ffffff', 13);

    if (bullet.pierceLeft > 0 && !dead) bullet.pierceLeft -= 1;
    else bullet.despawn();

    if (dead) this.onEnemyDeath(enemy);
  }

  private onEnemyDeath(enemy: Enemy): void {
    const mul = enemy.rewardMul;
    const coins = Math.max(1, Math.round(enemy.def.coin * mul * (1 + this.stats.coinGainPct)));
    const score = Math.round(enemy.def.score * mul);

    this.run.kills += 1;
    addScore(this.run, score);

    this.spawnPickup('coin', coins, enemy.x, enemy.y);
    if (this.rng.chance(0.08)) this.spawnPickup('heal', 1, enemy.x + 12, enemy.y);
    this.burst(enemy.x, enemy.y, enemy.def.color, 6);
    this.floatText(enemy.x, enemy.y - 16, `+${coins}`, '#ffc46b', 14);
    audio.play('explode');

    onEnemyKilled(this.run, enemy.x, enemy.y, this.effectApi, this.effects);
    this.tryDropCrate();
    if (enemy.def.id === 'hauler') this.spawnCrate();
  }

  private hitPlayer(damage: number): void {
    if (this.gmInvincible) return;
    if (this.player.invulnMs > 0 || this.phase !== 'battle') return;

    const total = damage + damageTakenBonus(this.run);
    damagePlayer(this.run, total);
    this.player.setInvulnerable(shipOf(this.run).invulnMs);
    this.player.hitFlash();
    if (this.degrade < 1) this.cameras.main.shake(110, 0.006);
    onPlayerHit(this.run, this.effectApi);

    this.stats = effectiveStats(this.run);
    this.updateHud();
    this.renderPanels();
    if (this.degrade < 1) this.cameras.main.flash(120, 120, 20, 20);
    audio.play('hurt');

    if (this.run.hp <= 0) this.endRun(false);
  }

  private pushPlayerAway(x: number, y: number): void {
    const len = Math.hypot(this.player.x - x, this.player.y - y) || 1;
    this.movePlayer(((this.player.x - x) / len) * 14, ((this.player.y - y) / len) * 14);
  }

  private collectPickup(pickup: Pickup): void {
    if (pickup.kind === 'coin') {
      addCoins(this.run, pickup.value);
      onCoinPickup(this.run, this.effectApi);
    } else {
      healPlayer(this.run, pickup.value);
      this.stats = effectiveStats(this.run);
    }
    this.burst(pickup.x, pickup.y, pickup.kind === 'coin' ? 0xffc46b : 0x8ef0a6, 4);
    this.floatText(
      pickup.x,
      pickup.y - 14,
      pickup.kind === 'coin' ? `+${pickup.value}` : '+1 HP',
      pickup.kind === 'coin' ? '#ffc46b' : '#8ef0a6',
      14,
    );
    audio.play('pickup');
    pickup.despawn();
    this.updateHud();
    this.renderPanels();
  }

  // ---------------------------------------------------------------- 生成

  private spawnFormation(def: FormationDef): void {
    const anchor = entryAnchor(def.entry, this.rng);
    const offsets = formationLayout(def, this.rng);

    // 整体边界修正：宽队形不会被挤到屏幕边上，也不会从侧边一半出画
    if (offsets.length > 0) {
      let minX = Number.POSITIVE_INFINITY;
      let maxX = Number.NEGATIVE_INFINITY;
      let minY = Number.POSITIVE_INFINITY;
      let maxY = Number.NEGATIVE_INFINITY;
      for (const o of offsets) {
        minX = Math.min(minX, o.x);
        maxX = Math.max(maxX, o.x);
        minY = Math.min(minY, o.y);
        maxY = Math.max(maxY, o.y);
      }
      if (def.entry === 'left' || def.entry === 'right') {
        anchor.y = Phaser.Math.Clamp(anchor.y, 90 - minY, GAME_H - 140 - maxY);
      } else {
        anchor.x = Phaser.Math.Clamp(anchor.x, MARGIN + 20 - minX, GAME_W - MARGIN - 20 - maxX);
      }
    }

    if (def.entry === 'left' || def.entry === 'right') {
      const px = def.entry === 'left' ? 16 : GAME_W - 16;
      const py = Phaser.Math.Clamp(anchor.y + 30, 90, GAME_H - 140);
      this.spawnPortal(px, py);
    }

    const hpMul = mobHpMul(this.run.stageIndex, this.run.mode);
    const mul = rewardMulOf(this.run.stageIndex, this.run.sectionIndex, this.run.mode);

    for (const offset of offsets) {
      const enemyId = this.rng.weighted(def.enemyWeights.map((w) => ({ item: w.enemyId, weight: w.weight })));
      if (!enemyId) continue;
      const enemyDef = this.enemyDefOf(enemyId);
      if (!enemyDef) continue;

      const enemy = this.pools.enemies.get() as unknown as Enemy | null;
      if (!enemy) return;

      const x = Phaser.Math.Clamp(anchor.x + offset.x, MARGIN + 20, GAME_W - MARGIN - 20);
      const y = anchor.y + offset.y;
      enemy.spawn(enemyDef, hpMul, mul, x, y);
    }
  }

  private enemyDefOf(id: EnemyId) {
    return ENEMIES[id];
  }

  private pickBoss(preferred: BossId): BossId {
    const pool = BOSS_ORDER.filter((id) => id !== this.run.lastBossId);
    const id = this.rng.pick(pool.length > 0 ? pool : BOSS_ORDER);
    this.run.lastBossId = id ?? preferred;
    return id ?? preferred;
  }

  private spawnBoss(id: BossId): void {
    audio.play('boss');
    this.boss = new Boss(this);
    this.add.existing(this.boss);
    this.physics.add.existing(this.boss);
    const scale = bossScale(this.run.stageIndex, this.run.mode);
    this.boss.spawn(id, scale.mul, scale.finalForm);

    this.bossColliders.push(
      this.physics.add.overlap(this.pools.playerBullets, this.boss, (_boss, b) => {
        const bullet = b as unknown as Projectile;
        if (!bullet.active || !this.boss || !this.boss.active) return;
        const crit = this.rng.chance(this.stats.critChance);
        const dmg = bullet.damage * (crit ? this.stats.critMult : 1);
        const dead = this.boss.hurt(dmg);
        onBulletHit(this.run, { x: this.boss.x, y: this.boss.y, damage: dmg, crit }, this.effectApi, this.effects);
        if (bullet.pierceLeft > 0 && !dead) bullet.pierceLeft -= 1;
        else bullet.despawn();
        if (dead) this.onBossDeath();
      }),
    );

    this.bossColliders.push(
      this.physics.add.overlap(this.player, this.boss, () => {
        this.hitPlayer(1);
      }),
    );

    this.bossBar.style.display = 'block';
    this.bossName.textContent = this.boss.def.name;
    this.updateBossBar();
  }

  private onBossDeath(): void {
    if (!this.boss) return;
    const mul = rewardMulOf(this.run.stageIndex, this.run.sectionIndex, this.run.mode);
    const stage = this.run.stageIndex;
    const coins = Math.round((40 + 20 * (stage - 1)) * 1);
    const score = Math.round(1500 * stage * mul);

    addCoins(this.run, coins);
    addScore(this.run, score);
    this.spawnPickup('heal', 1, this.boss.x, this.boss.y + 40);
    for (let i = 0; i < 6; i += 1) {
      this.burst(
        this.boss.x + this.rng.range(-90, 90),
        this.boss.y + this.rng.range(-60, 60),
        i % 2 === 0 ? 0xffd166 : 0xff8f6b,
        8,
      );
    }
    if (this.degrade < 1) this.cameras.main.flash(220, 255, 220, 160);

    for (const c of this.bossColliders) c.destroy();
    this.bossColliders = [];
    this.boss.despawn();
    this.boss = null;
    this.clearBossBar();

    if (this.stageSys) {
      const ev = this.stageSys.bossDefeated();
      this.handleStageEvent(ev);
    }
  }

  private spawnPickup(kind: 'coin' | 'heal', value: number, x: number, y: number): void {
    const pickup = this.pools.pickups.get() as unknown as Pickup | null;
    if (!pickup) return;
    const px = Phaser.Math.Clamp(x, MARGIN + 20, GAME_W - MARGIN - 20);
    const py = Phaser.Math.Clamp(y, 80, GAME_H - MARGIN - 20);
    pickup.spawn(kind, value, px, py);
  }

  private tryDropCrate(): void {
    const active = this.pools.crates.getChildren().filter((o) => o.active).length;
    if (active >= CRATE.maxActive) return;
    if (!this.rng.chance(crateDropChance(this.stats))) return;
    this.spawnCrate();
  }

  private spawnCrate(): void {
    const crate = this.pools.crates.get() as unknown as Crate | null;
    if (!crate) return;
    const kind: CrateKind = rollCrateKind(this.rng, this.stats.luck);
    const x = this.rng.range(MARGIN + 60, GAME_W - MARGIN - 60);
    const angle = Math.PI / 2 + this.rng.range(-0.6, 0.6);
    const speed = this.rng.range(CRATE.speedMin, CRATE.speedMax);
    crate.spawn(kind, x, angle, speed);
  }

  private openCrate(crate: Crate): void {
    const kind = crate.kind;
    const cx = crate.x;
    const cy = crate.y;
    this.burst(cx, cy, 0x9fd8ff, 8);
    audio.play('crate');
    crate.despawn();
    const mul = rewardMulOf(this.run.stageIndex, this.run.sectionIndex, this.run.mode);
    let msg = '';

    if (kind === 'supply') {
      const gain = supplyCoins(this.rng, mul);
      addCoins(this.run, gain);
      msg = `金币 +${gain}`;
    } else if (kind === 'upgrade') {
      const pool = ITEM_LIST.filter((it) => it.category === 'stat' && (this.run.items[it.id] ?? 0) < it.maxStacks);
      const def = pool.length > 0 ? this.rng.pick(pool) : null;
      if (def) {
        addItem(this.run, def.id);
        msg = `获得 ${def.name}`;
      } else {
        addCoins(this.run, Math.round(20 * mul));
        msg = '金币 +20';
      }
    } else if (kind === 'weapon') {
      const id = this.rng.pick(['vulcan', 'spread', 'laser', 'homing', 'orbit'] as WeaponId[]);
      const ok = this.applyWeaponGift(id, 1);
      if (ok) msg = `获得 ${WEAPONS[id].name}`;
      else {
        addCoins(this.run, Math.round(20 * mul));
        msg = '槽位已满 · 金币 +20';
      }
    } else {
      const pool = ITEM_LIST.filter((it) => it.category === 'curse' && (this.run.items[it.id] ?? 0) < it.maxStacks);
      if (pool.length > 0) {
        const def = this.rng.pick(pool);
        addItem(this.run, def.id);
        msg = `诅咒：${def.name} · -1 HP`;
      } else {
        msg = '-1 HP';
      }
      damagePlayer(this.run, 1);
    }

    this.floatText(cx, cy - 24, msg, kind === 'cursed' ? '#ff9b9b' : '#c9e6ff', 14);
    this.stats = effectiveStats(this.run);
    this.weapons.sync(this.run);
    this.renderPanels();
    this.updateHud();
  }

  private applyWeaponGift(id: WeaponId, tier: number): boolean {
    const res = tryMerge(this.run.weapons, { id, tier });
    if (!res.added) return false;
    this.run.weapons = res.weapons;
    this.weapons.sync(this.run);
    this.renderPanels();
    return true;
  }

  // ---------------------------------------------------------------- GM（仅开发环境）

  private gmEquip(id: WeaponId, tier: number, replaceAll: boolean): void {
    if (!this.run) return;
    if (replaceAll) this.run.weapons = [];
    const res = tryMerge(this.run.weapons, { id, tier });
    if (res.added) this.run.weapons = res.weapons;
    else if (this.run.weapons.length > 0) this.run.weapons[this.run.weapons.length - 1] = { id, tier };
    else this.run.weapons = [{ id, tier }];
    this.afterGmWeapons();
  }

  private afterGmWeapons(): void {
    if (!this.run) return;
    this.weapons.sync(this.run);
    this.stats = effectiveStats(this.run);
    this.brokenWeapons = this.run.weapons.map(() => false);
    this.weapons.setBroken(this.brokenWeapons);
    this.renderPanels();
    this.shieldHits = this.shieldMax.slice();
    this.updateHud();
    if (this.phase === 'shop' && this.run.shop) refreshShop(this.run, this.stats);
  }

  private gmJump(stage: number, section: number): void {
    if (!this.run || this.phase === 'result') return;
    const requested = Phaser.Math.Clamp(Math.floor(stage) || 1, 1, ENDLESS_MAX_STAGE);
    // 跳到第 5 关之后自动使用无尽关卡生成（内容来自 stageAt(..., 'endless')）
    if (requested > TOTAL_STAGES) this.run.mode = 'endless';
    const maxStage = this.run.mode === 'endless' ? ENDLESS_MAX_STAGE : TOTAL_STAGES;
    const targetStage = Math.min(requested, maxStage);
    const targetSection = Phaser.Math.Clamp(Math.floor(section) || 1, 1, SECTIONS_PER_STAGE);

    closeShop();
    closePause();
    closeDrawer();
    closeHome();
    closePanels();

    for (const c of this.bossColliders) c.destroy();
    this.bossColliders = [];
    this.boss?.despawn();
    this.boss = null;
    this.clearBossBar();
    this.clearField();
    this.stageSys = null;

    this.startSection(targetStage, targetSection);
    this.updateHud();
  }

  // ---------------------------------------------------------------- 主循环

  update(_time: number, delta: number): void {
    if (this.phase !== 'battle' || this.paused) return;
    const dt = Math.min(Math.max(delta, 0), DT_CLAMP_MS);
    this.run.elapsedMs += dt;
    if (this.degrade < 2) this.stars.tilePositionY -= dt * 0.055;

    this.updatePlayer(dt);
    this.updateAttachments(dt);
    this.tickItemEffects(dt);
    this.updateWeapons(dt);
    this.updateEnemies(dt);
    this.updateBoss(dt);
    this.updateProjectiles(dt);
    this.updateWeaponCollisions();
    this.updatePickups(dt);
    this.updateCrates(dt);
    this.updateStage(dt);
    this.updateHud();
    this.updatePerf(dt);
    this.updateDegrade(dt);
  }

  private updatePlayer(dt: number): void {
    this.player.tickTimers(dt);

    let dx = 0;
    let dy = 0;
    const c = this.cursorKeys;
    if (c) {
      if (c.left.isDown) dx -= 1;
      if (c.right.isDown) dx += 1;
      if (c.up.isDown) dy -= 1;
      if (c.down.isDown) dy += 1;
    }
    const w = this.wasd;
    if (w['W']?.isDown) dy -= 1;
    if (w['S']?.isDown) dy += 1;
    if (w['A']?.isDown) dx -= 1;
    if (w['D']?.isDown) dx += 1;

    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy) || 1;
      const step = this.stats.moveSpeed * (dt / 1000);
      this.movePlayer((dx / len) * step, (dy / len) * step);
    }

    // 记录主机横向速度（用于侧倾与僚机跟随），并按横向速度压弯
    const ms = Math.max(dt, 1);
    const vx = ((this.player.x - this.prevPlayerX) / ms) * 1000;
    const k = 1 - Math.exp(-ms / 70);
    this.playerVelX += (vx - this.playerVelX) * k;
    this.prevPlayerX = this.player.x;

    const tilt = Phaser.Math.Clamp(this.playerVelX * 0.00045, -0.18, 0.18);
    this.player.rotation = Phaser.Math.Linear(this.player.rotation, tilt, 0.2);
  }

  private resetPlayerMotion(): void {
    if (!this.player) return;
    this.player.setRotation(0);
    this.prevPlayerX = this.player.x;
    this.playerVelX = 0;
  }

  private tickItemEffects(dt: number): void {
    tickEffects(this.run, dt, this.effectApi, this.effects);

    if (this.droneUntil > 0) {
      this.droneUntil -= dt;
      this.droneCd -= dt;
      const ang = this.run.elapsedMs * 0.0022;
      const dx = this.player.x + Math.cos(ang) * 56;
      const dy = this.player.y + Math.sin(ang) * 56;
      this.droneSprite?.setVisible(true).setPosition(dx, dy);
      if (this.droneCd <= 0) {
        this.droneCd = 260;
        this.firePlayerBullet({
          x: dx,
          y: dy,
          angle: -Math.PI / 2,
          speed: 900,
          damage: this.droneDamage * (1 + this.stats.damagePct),
          pierce: 0,
          homing: false,
          color: 0xc9a2ff,
          radius: 6,
          texture: 'bullet-player',
          tier: 1,
        });
      }
    } else {
      this.droneSprite?.setVisible(false);
    }
  }

  private updateWeapons(dt: number): void {
    const targets = this.activeEnemies().map((e) => ({ x: e.x, y: e.y, hp: e.hp }));
    if (this.boss?.active) targets.push({ x: this.boss.x, y: this.boss.y, hp: this.boss.hp });

    const pierceBonus = (this.run.items['pierce-mod'] ?? 0) > 0 ? this.run.items['pierce-mod'] : 0;
    const shots = this.weapons.update(
      dt,
      {
        px: this.player.x,
        py: this.player.y,
        targets,
        stats: this.stats,
        pierceBonus,
        stageIndex: this.run.stageIndex,
      },
      (req) => this.firePlayerBullet(req),
    );

    if (shots > 0) {
      this.run.shotsFired += 1;
      if (onShot(this.run, this.effects).extraVolley) {
        this.weapons.update(
          dt,
          {
            px: this.player.x,
            py: this.player.y,
            targets,
            stats: this.stats,
            pierceBonus,
            stageIndex: this.run.stageIndex,
          },
          (req) => this.firePlayerBullet(req),
        );
      }
    }
  }

  private firePlayerBullet(req: BulletRequest): void {
    const bullet = this.pools.playerBullets.get() as unknown as Projectile | null;
    if (!bullet) return;
    bullet.spawn({ ...req, isEnemy: false });
    audio.play('shoot');
  }

  private fireEnemyShot(
    attackId: string,
    ox: number,
    oy: number,
    rotRad: number,
  ): void {
    const def = ATTACKS[attackId];
    if (!def) return;
    const shots = fireAttack(
      def,
      ox,
      oy,
      this.player.x,
      this.player.y,
      rotRad,
      enemyBulletSpeedFactor(this.run),
    );
    for (const s of shots) {
      const bullet = this.pools.enemyBullets.get() as unknown as Projectile | null;
      if (!bullet) return;
      bullet.spawn({ ...s, pierce: 0, homing: false, color: 0xff8f8f, isEnemy: true, lifeMs: 7000 });
    }
  }

  private updateEnemies(dt: number): void {
    for (const enemy of this.activeEnemies()) {
      enemy.advance(dt);
      enemy.applyMotion(0);

      if (enemy.expired) {
        enemy.despawn();
        continue;
      }

      if (enemy.def.attackId && enemy.y > 0 && enemy.y < this.player.y - 20) {
        enemy.attackCd -= dt;
        if (enemy.attackCd <= 0) {
          const atk = ATTACKS[enemy.def.attackId];
          enemy.attackCd = atk ? atk.cdMs : 2000;
          this.fireEnemyShot(enemy.def.attackId, enemy.x, enemy.y + 10, this.run.elapsedMs * 0.001);
        }
      }
    }
  }

  private updateBoss(dt: number): void {
    const boss = this.boss;
    if (!boss || !boss.active) return;

    const attacks = boss.tick(dt);
    const body = boss.body as Phaser.Physics.Arcade.Body | null;
    body?.reset(boss.x, boss.y);

    for (const id of attacks) {
      this.fireEnemyShot(id, boss.x, boss.bulletOriginY, this.run.elapsedMs * 0.0012);
    }

    if (boss.advancePhase()) this.updateBossBar();
    this.updateBossBar();
  }

  private updateProjectiles(dt: number): void {
    const targets = this.activeEnemies();
    for (const obj of this.pools.playerBullets.getChildren()) {
      const p = obj as unknown as Projectile;
      if (!p.active) continue;
      p.lifeMs -= dt;
      if (p.lifeMs <= 0 || p.x < -40 || p.x > GAME_W + 40 || p.y < -60 || p.y > GAME_H + 60) {
        p.despawn();
        continue;
      }
      if (p.homing && targets.length > 0) {
        const t = targets[0];
        p.turnToward(t.x, t.y, dt);
      }
    }

    for (const obj of this.pools.enemyBullets.getChildren()) {
      const p = obj as unknown as Projectile;
      if (!p.active) continue;
      p.lifeMs -= dt;
      if (p.lifeMs <= 0 || p.x < -40 || p.x > GAME_W + 40 || p.y < -60 || p.y > GAME_H + 60) {
        p.despawn();
      }
    }
  }

  private updatePickups(dt: number): void {
    const range = this.stats.pickupRange;
    for (const obj of this.pools.pickups.getChildren()) {
      const p = obj as unknown as Pickup;
      if (!p.active) continue;
      p.lifeMs -= dt;
      if (p.lifeMs <= 0) {
        p.despawn();
        continue;
      }
      const dist = Math.hypot(p.x - this.player.x, p.y - this.player.y);
      if (dist < range) {
        const k = Math.min(1, (dt / 1000) * 12);
        const nx = p.x + (this.player.x - p.x) * k;
        const ny = p.y + (this.player.y - p.y) * k;
        p.setPosition(nx, ny);
        (p.body as Phaser.Physics.Arcade.Body | null)?.reset(nx, ny);
      } else {
        const ny = Math.min(GAME_H - MARGIN - 12, p.y + 110 * (dt / 1000));
        p.setPosition(p.x, ny);
        (p.body as Phaser.Physics.Arcade.Body | null)?.reset(p.x, ny);
      }
    }
  }

  private updateCrates(dt: number): void {
    for (const obj of this.pools.crates.getChildren()) {
      const c = obj as unknown as Crate;
      if (!c.active) continue;
      c.physicsStep(dt, { x: this.player.x, y: this.player.y, range: this.stats.pickupRange });
      if (c.lifeMs <= 0) c.despawn();
    }
  }

  private updateStage(dt: number): void {
    const sys = this.stageSys;
    if (!sys) return;
    // 掉帧时主动收紧同屏上限，避免低端设备继续恶化
    const cap = this.degrade >= 2 ? 24 : this.degrade >= 1 ? 36 : MAX_ALIVE;
    const ev = sys.update(dt, this.activeEnemies().length, cap);
    if (ev) this.handleStageEvent(ev);
  }

  private handleStageEvent(ev: StageEvent | null): void {
    if (!ev) return;
    if (ev.kind === 'spawn') {
      this.spawnFormation(ev.formation);
    } else if (ev.kind === 'spawnWave') {
      for (const formation of ev.formations) this.spawnFormation(formation);
    } else if (ev.kind === 'boss') {
      this.spawnBoss(this.pickBoss(ev.bossId));
    } else if (ev.kind === 'end') {
      this.endSection();
    }
  }

  private activeEnemies(): Enemy[] {
    const out: Enemy[] = [];
    for (const obj of this.pools.enemies.getChildren()) {
      const e = obj as unknown as Enemy;
      if (e.active) out.push(e);
    }
    return out;
  }

  private flushPickups(): void {
    for (const obj of this.pools.pickups.getChildren()) {
      const p = obj as unknown as Pickup;
      if (!p.active) continue;
      if (p.kind === 'coin') addCoins(this.run, p.value);
      else healPlayer(this.run, p.value);
      p.despawn();
    }
  }

  private flushCrates(): void {
    for (const obj of this.pools.crates.getChildren()) {
      const c = obj as unknown as Crate;
      if (c.active) this.openCrate(c);
    }
  }

  private clearField(): void {
    for (const obj of this.pools.enemies.getChildren()) (obj as unknown as Enemy).despawn();
    for (const obj of this.pools.enemyBullets.getChildren()) (obj as unknown as Projectile).despawn();
    for (const obj of this.pools.playerBullets.getChildren()) (obj as unknown as Projectile).despawn();
    for (const obj of this.pools.pickups.getChildren()) (obj as unknown as Pickup).despawn();
    for (const obj of this.pools.crates.getChildren()) (obj as unknown as Crate).despawn();
  }

  // ---------------------------------------------------------------- 表现 / UI

  private buildHookApi(): HookApi {
    return {
      playerPos: () => ({ x: this.player.x, y: this.player.y }),
      enemies: () => {
        const refs = this.activeEnemies().map((e) => ({ id: e.uid, x: e.x, y: e.y, hp: e.hp }));
        if (this.boss?.active) refs.push({ id: -1, x: this.boss.x, y: this.boss.y, hp: this.boss.hp });
        return refs;
      },
      damageArea: (x, y, radius, damage) => {
        for (const e of this.activeEnemies()) {
          if (Math.hypot(e.x - x, e.y - y) <= radius) {
            if (e.hurt(damage)) this.onEnemyDeath(e);
          }
        }
        if (this.boss?.active && Math.hypot(this.boss.x - x, this.boss.y - y) <= radius + 60) {
          if (this.boss.hurt(damage)) this.onBossDeath();
        }
      },
      damageById: (id, damage) => {
        for (const e of this.activeEnemies()) {
          if (e.uid === id) {
            if (e.hurt(damage)) this.onEnemyDeath(e);
            return;
          }
        }
      },
      heal: (n) => {
        healPlayer(this.run, n);
        this.stats = effectiveStats(this.run);
        this.updateHud();
      },
      addCoins: (n) => {
        addCoins(this.run, n);
        this.updateHud();
      },
      spawnSplit: (x, y, damage) => {
        const target = this.activeEnemies()[0];
        const angle = target ? Math.atan2(target.y - y, target.x - x) : -Math.PI / 2;
        this.firePlayerBullet({
          x,
          y,
          angle,
          speed: 800,
          damage,
          pierce: 0,
          homing: false,
          color: 0xffe6a3,
          radius: 5,
          texture: 'bullet-player',
          tier: 1,
        });
      },
      spawnDrone: (lifeMs, damage, cdShot) => {
        this.droneUntil = Math.max(this.droneUntil, 0) + lifeMs;
        this.droneDamage = damage;
        this.droneCd = Math.min(this.droneCd, cdShot);
      },
      pullEnemies: (x, y, radius, strength) => {
        for (const e of this.activeEnemies()) {
          const d = Math.hypot(e.x - x, e.y - y);
          if (d > 0 && d <= radius) {
            const k = (strength / d) * 0.05;
            e.setPosition(e.x + (x - e.x) * k, e.y + (y - e.y) * k);
          }
        }
      },
      guaranteeCrate: () => {
        if (this.pools.crates.getChildren().filter((o) => o.active).length < CRATE.maxActive) this.spawnCrate();
      },
      roll: () => this.rng.next(),
    };
  }

  private updateDegrade(dt: number): void {
    const fps = this.game.loop.actualFps;
    if (fps > 0 && fps < 45) this.lowFpsMs += dt;
    else this.lowFpsMs = Math.max(0, this.lowFpsMs - dt * 0.4);
    if (this.lowFpsMs > 2500 && this.degrade < 1) this.degrade = 1;
    if (this.lowFpsMs > 7000 && this.degrade < 2) {
      this.degrade = 2;
      this.stars.setVisible(false);
    }
  }

  private floatText(x: number, y: number, text: string, color: string, size = 15): void {
    if (this.degrade >= 1 || !text || this.floatCount >= 28) return;
    this.floatCount += 1;
    const label = this.add
      .text(x, y, text, {
        fontFamily: 'system-ui, -apple-system, "PingFang SC", sans-serif',
        fontSize: `${size}px`,
        color,
      })
      .setOrigin(0.5)
      .setDepth(26);
    label.setStroke('#04060d', 3);
    this.tweens.add({
      targets: label,
      y: y - 34,
      alpha: 0,
      duration: 680,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.floatCount = Math.max(0, this.floatCount - 1);
        label.destroy();
      },
    });
  }

  private ensureAttach(list: Phaser.GameObjects.Image[], key: string, count: number, depth: number): void {
    while (list.length < count) {
      list.push(this.add.image(-200, -200, key).setDepth(depth).setVisible(false));
    }
    for (let i = count; i < list.length; i += 1) list[i].setVisible(false);
  }

  private syncAttachments(): void {
    if (!this.run) return;
    const weapons = this.run.weapons;

    // 武器与损坏状态按槽位对齐；换武器时尽量保留原状态，下一段开始统一修复
    this.brokenWeapons = weapons.map((_, i) => this.brokenWeapons[i] ?? false);
    this.weapons.setBroken(this.brokenWeapons);

    const fixed = weapons.map((w, i) => ({ w, i })).filter(({ w }) => {
      const aim = WEAPONS[w.id].aim;
      return aim !== 'orbit' && aim !== 'shield';
    });
    this.ensureAttach(this.pods, 'mount-vulcan-1', fixed.length, 18);
    this.podWeapon = fixed.map(({ i }) => i);
    fixed.forEach(({ w }, i) => {
      this.pods[i].setTexture(`mount-${w.id}-${w.tier}`).setTint(WEAPONS[w.id].color).setScale(0.9);
    });

    const orbitWeapons = weapons.map((w, i) => ({ w, i })).filter(({ w }) => WEAPONS[w.id].aim === 'orbit');
    const orbitPodCount = orbitWeapons.reduce((n, { w }) => n + Math.max(1, WEAPONS[w.id].projectiles), 0);
    this.ensureAttach(this.orbs, 'attach-orb', orbitPodCount, 18);
    this.orbWeapon = [];
    for (const { w, i } of orbitWeapons) {
      const pods = Math.max(1, WEAPONS[w.id].projectiles);
      for (let k = 0; k < pods; k += 1) this.orbWeapon.push(i);
    }

    const shieldWeapons = weapons.map((w, i) => ({ w, i })).filter(({ w }) => WEAPONS[w.id].aim === 'shield');
    const shieldPodCount = shieldWeapons.reduce((n, { w }) => n + Math.max(1, WEAPONS[w.id].projectiles), 0);
    this.ensureAttach(this.shields, 'mount-aegis-1', shieldPodCount, 19);
    this.shieldWeapon = [];
    const maxHits: number[] = [];
    const shapeParts: string[] = [];
    for (const { w, i } of shieldWeapons) {
      const pods = Math.max(1, WEAPONS[w.id].projectiles);
      for (let k = 0; k < pods; k += 1) {
        this.shieldWeapon.push(i);
        maxHits.push(w.tier);
        shapeParts.push(`${i}:${w.tier}`);
        this.shields[this.shieldWeapon.length - 1].setTexture(`mount-aegis-${w.tier}`).setTint(WEAPONS[w.id].color);
      }
    }
    const shape = shapeParts.join(',');
    if (shape !== this.shieldShape) {
      this.shieldShape = shape;
      this.shieldMax = maxHits;
      this.shieldHits = maxHits.slice();
    }

    const entries = Object.entries(this.run.items).filter(([, n]) => n > 0).slice(0, 10);
    this.ensureAttach(this.motes, 'attach-mote', entries.length, 17);
    const colors: Record<string, number> = {
      stat: 0x9fb4d6,
      mechanic: 0x6fe3ff,
      econ: 0xffc46b,
      curse: 0xff8fd0,
    };
    entries.forEach(([id], i) => {
      const cat = ITEMS[id]?.category ?? 'stat';
      this.motes[i].setTint(colors[cat] ?? 0x9fb4d6);
    });
  }

  private updateAttachments(dt: number): void {
    this.attachTime += dt;
    const px = this.player.x;
    const py = this.player.y;
    const t = this.attachTime;

    // 固定前向/追踪武器：围绕主机均匀分布，位置带延迟地跟随主机（体现“跟随”），自身不晃
    const podTotal = Math.max(1, this.pods.length);
    if (this.podPos.length > this.pods.length) this.podPos.length = this.pods.length;
    const follow = 1 - Math.exp(-Math.max(dt, 1) / 50);
    const playerTilt = Phaser.Math.Clamp(this.playerVelX * 0.00045, -0.18, 0.18);
    for (let i = 0; i < this.pods.length; i += 1) {
      const idx = this.podWeapon[i];
      const pod = this.pods[i];
      if (idx === undefined || this.brokenWeapons[idx]) {
        pod.setVisible(false);
        continue;
      }
      const a = -Math.PI / 2 + (i * Math.PI * 2) / podTotal;
      const targetX = px + Math.cos(a) * 38;
      const targetY = py + Math.sin(a) * 38;
      const cur = this.podPos[i] ?? { x: targetX, y: targetY };
      this.podPos[i] = cur;
      cur.x += (targetX - cur.x) * follow;
      cur.y += (targetY - cur.y) * follow;
      const lagX = targetX - cur.x;
      const tilt = Phaser.Math.Clamp(playerTilt + lagX * 0.0022, -0.2, 0.2);
      pod
        .setVisible(true)
        .setPosition(
          Phaser.Math.Clamp(cur.x, MARGIN + 16, GAME_W - MARGIN - 16),
          Phaser.Math.Clamp(cur.y, 36, GAME_H - 24),
        )
        .setRotation(tilt);
    }

    const orbitPods = this.weapons.getOrbitPods(px, py);
    for (let i = 0; i < this.orbs.length; i += 1) {
      const p = orbitPods[i];
      const idx = this.orbWeapon[i];
      if (!p || idx === undefined || this.brokenWeapons[idx]) {
        this.orbs[i].setVisible(false);
        continue;
      }
      this.orbs[i]
        .setVisible(true)
        .setTexture(p.texture)
        .setTint(p.color)
        .setPosition(p.x, p.y)
        .setRotation(playerTilt)
        .setScale(0.9);
    }

    const shieldPods = this.weapons.getShieldPods(px, py);
    for (let i = 0; i < this.shields.length; i += 1) {
      const p = shieldPods[i];
      const idx = this.shieldWeapon[i];
      if (!p || idx === undefined || this.brokenWeapons[idx] || this.shieldHits[i] <= 0) {
        this.shields[i].setVisible(false);
        continue;
      }
      this.shields[i]
        .setVisible(true)
        .setPosition(p.x, p.y)
        .setTint(p.color)
        .setRotation(playerTilt)
        .setScale(0.95 + 0.08 * (p.tier - 1))
        .setAlpha(0.45 + 0.12 * Math.min(4, this.shieldHits[i]));
    }

    const moteCount = Math.max(1, this.motes.length);
    for (let i = 0; i < this.motes.length; i += 1) {
      const a = -t * 0.0006 + (i * Math.PI * 2) / moteCount;
      this.motes[i].setVisible(true).setPosition(px + Math.cos(a) * 92, py + Math.sin(a) * 92);
    }

    this.shieldRing
      .setVisible(this.run.shield > 0)
      .setPosition(px, py)
      .setAlpha(0.22 + 0.1 * Math.sin(t * 0.004));
  }

  private weaponContactDamage(index: number): number {
    const inst = this.run.weapons[index];
    const def = inst ? WEAPONS[inst.id] : undefined;
    if (!inst || !def) return 0;
    return def.damage * Math.pow(1.6, inst.tier - 1) * (def.aim === 'shield' ? 2 : 1);
  }

  private breakWeapon(index: number, x: number, y: number): void {
    if (this.brokenWeapons[index]) return;
    const inst = this.run.weapons[index];
    this.brokenWeapons[index] = true;
    this.weapons.setBroken(this.brokenWeapons);
    this.burst(x, y, inst ? WEAPONS[inst.id].color : 0x9fd8ff, 10);
    this.floatText(x, y - 12, '武器损坏', '#ff9fb0', 12);
    audio.play('explode');
    this.renderLoadout();
  }

  private hitShield(podIndex: number, x: number, y: number): void {
    this.shieldHits[podIndex] = Math.max(0, this.shieldHits[podIndex] - 1);
    this.burst(x, y, 0x7fd4ff, 4);
    if (this.shieldHits[podIndex] > 0) return;
    const idx = this.shieldWeapon[podIndex];
    if (idx === undefined) return;
    const remaining = this.shieldWeapon.some((owner, j) => owner === idx && this.shieldHits[j] > 0);
    if (!remaining) this.breakWeapon(idx, x, y);
  }

  /** 武器模块与护盾都参与碰撞：撞敌弹/敌机就会损坏，火力不会无限叠加。 */
  private updateWeaponCollisions(): void {
    if (!this.run || this.gmNoBreak) return;

    for (const obj of this.pools.enemyBullets.getChildren()) {
      const b = obj as unknown as Projectile;
      if (!b.active) continue;

      for (let i = 0; i < this.pods.length; i += 1) {
        const idx = this.podWeapon[i];
        const pod = this.pods[i];
        if (idx === undefined || this.brokenWeapons[idx] || !pod.visible) continue;
        if (Phaser.Math.Distance.Between(pod.x, pod.y, b.x, b.y) > 20) continue;
        b.despawn();
        this.breakWeapon(idx, pod.x, pod.y);
        break;
      }
      if (!b.active) continue;

      for (let i = 0; i < this.orbs.length; i += 1) {
        const idx = this.orbWeapon[i];
        const orb = this.orbs[i];
        if (idx === undefined || this.brokenWeapons[idx] || !orb.visible) continue;
        if (Phaser.Math.Distance.Between(orb.x, orb.y, b.x, b.y) > 16) continue;
        b.despawn();
        this.breakWeapon(idx, orb.x, orb.y);
        break;
      }
      if (!b.active) continue;

      for (let i = 0; i < this.shields.length; i += 1) {
        const idx = this.shieldWeapon[i];
        const shield = this.shields[i];
        if (idx === undefined || this.brokenWeapons[idx] || !shield.visible || this.shieldHits[i] <= 0) continue;
        if (Phaser.Math.Distance.Between(shield.x, shield.y, b.x, b.y) > 22) continue;
        b.despawn();
        this.hitShield(i, shield.x, shield.y);
        break;
      }
    }

    for (const e of this.activeEnemies()) {
      if (!e.active) continue;

      for (let i = 0; i < this.pods.length; i += 1) {
        const idx = this.podWeapon[i];
        const pod = this.pods[i];
        if (idx === undefined || this.brokenWeapons[idx] || !pod.visible) continue;
        if (Phaser.Math.Distance.Between(pod.x, pod.y, e.x, e.y) > 22 + e.def.size * 0.4) continue;
        if (e.hurt(this.weaponContactDamage(idx))) this.onEnemyDeath(e);
        this.breakWeapon(idx, pod.x, pod.y);
        break;
      }
      if (!e.active) continue;

      for (let i = 0; i < this.orbs.length; i += 1) {
        const idx = this.orbWeapon[i];
        const orb = this.orbs[i];
        if (idx === undefined || this.brokenWeapons[idx] || !orb.visible) continue;
        if (Phaser.Math.Distance.Between(orb.x, orb.y, e.x, e.y) > 18 + e.def.size * 0.4) continue;
        if (e.hurt(this.weaponContactDamage(idx))) this.onEnemyDeath(e);
        this.breakWeapon(idx, orb.x, orb.y);
        break;
      }
      if (!e.active) continue;

      for (let i = 0; i < this.shields.length; i += 1) {
        const idx = this.shieldWeapon[i];
        const shield = this.shields[i];
        if (idx === undefined || this.brokenWeapons[idx] || !shield.visible || this.shieldHits[i] <= 0) continue;
        if (Phaser.Math.Distance.Between(shield.x, shield.y, e.x, e.y) > 24 + e.def.size * 0.4) continue;
        if (e.hurt(this.weaponContactDamage(idx))) this.onEnemyDeath(e);
        this.hitShield(i, shield.x, shield.y);
        break;
      }
    }
  }

  private burst(x: number, y: number, color: number, count: number): void {
    if (this.degrade >= 1) return;
    const n = Math.min(10, count);
    for (let i = 0; i < n; i += 1) {
      const ang = (Math.PI * 2 * i) / n + Math.random() * 0.5;
      const dist = 14 + Math.random() * 26;
      const dot = this.add.circle(x, y, 2 + Math.random() * 2, color, 0.95).setDepth(18);
      this.tweens.add({
        targets: dot,
        x: x + Math.cos(ang) * dist,
        y: y + Math.sin(ang) * dist,
        alpha: 0,
        scale: 0.2,
        duration: 260 + Math.random() * 120,
        ease: 'Quad.easeOut',
        onComplete: () => dot.destroy(),
      });
    }
  }

  private updatePerf(dt: number): void {
    if (!this.perfVisible) return;
    this.perfTimer += dt;
    if (this.perfTimer < 250) return;
    this.perfTimer = 0;
    const fps = Math.round(this.game.loop.actualFps);
    this.perf.textContent = `FPS ${fps} | 敌 ${this.pools.enemies.countActive(true)} | 我弹 ${this.pools.playerBullets.countActive(true)} | 敌弹 ${this.pools.enemyBullets.countActive(true)} | 掉 ${this.pools.pickups.countActive(true)}`;
  }

  private mountHud(): void {
    const host = layout.mode === 'docks' ? layout.dockTop : layout.uiEl;
    host.appendChild(this.hud.root);
  }

  private applyViewport(info: LayoutInfo): void {

    if (this.scale.width !== info.worldW || this.scale.height !== info.worldH) {
      this.scale.setGameSize(info.worldW, info.worldH);
    }
    const cam = this.cameras.main;
    cam.setScroll(-info.offX, -info.offY);

    this.stars.setPosition(-info.offX, -info.offY);
    this.stars.setSize(info.worldW, info.worldH);
  }

  private onLayout(info: LayoutInfo): void {
    this.applyViewport(info);
    this.mountHud();
    const host = layout.mode === 'docks' ? layout.dockBottom : layout.uiEl;
    if (this.actions && this.actions.parentElement !== host) host.appendChild(this.actions);
    if (this.run) this.renderPanels();
    this.scale.refresh();
  }

  private renderPanels(): void {
    if (!this.run) return;
    this.syncAttachments();
    this.renderLoadout();
    if (layout.mode === 'sidebars') {
      renderSidePanels(this.run, this.stats);
    } else {
      layout.sideLeft.innerHTML = '';
      layout.sideRight.innerHTML = '';
    }
  }

  /** 战斗内武器条：只展示武器本体（随阶级变强），不放点阵/数字。 */
  private renderLoadout(): void {
    if (!this.run) {
      this.hud.setLoadout('');
      return;
    }
    const html = this.run.weapons
      .map((w, i) => {
        const broken = this.brokenWeapons[i] === true;
        const name = WEAPONS[w.id].name;
        return `<span class="loadout-chip ${broken ? 'broken' : ''}" title="${broken ? `${name} · 已损坏` : name}">${weaponIcon(w.id, 14 + w.tier * 2, w.tier)}</span>`;
      })
      .join('');
    this.hud.setLoadout(html);
    this.gm?.refresh();
  }

  private updateHud(): void {
    if (!this.run) return;
    const sys = this.stageSys;
    let progress = 0;
    if (this.boss?.active) progress = this.boss.hp / this.boss.maxHp;
    else if (sys) progress = sys.progress;

    this.hud.update({
      hp: this.run.hp,
      maxHp: this.run.maxHp,
      shield: this.run.shield,
      coins: this.run.coins,
      stage: this.run.stageIndex,
      section: this.run.sectionIndex,
      progress,
      endless: this.run.mode === 'endless',
    });
    if (this.actionScore) {
      const text = Math.round(this.run.score).toLocaleString('en-US');
      if (this.actionScore.textContent !== text) this.actionScore.textContent = text;
    }
  }

  private clearBossBar(): void {
    this.bossBar.style.display = 'none';
    this.bossBarFill.style.width = '0%';
  }

  private updateBossBar(): void {
    if (!this.boss?.active) {
      this.clearBossBar();
      return;
    }
    this.bossBar.style.display = 'block';
    this.bossBarFill.style.width = `${Math.max(0, (this.boss.hp / this.boss.maxHp) * 100)}%`;
  }
}
