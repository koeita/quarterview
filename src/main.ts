import './styles/main.css';
import { SoundEngine } from './audio/SoundEngine';
import { DAY_BUILDINGS, GRID_SIZE } from './core/definitions';
import { getOrthogonalCoords, getSurrounding8Coords } from './core/grid';
import { simulateToolPreview } from './core/simulation';
import { GameStore } from './core/state';
import type { ToolSelection } from './core/types';
import type { BoardTileCoord } from './scene/BoardMesh';
import { DioramaScene, type GhostSpec } from './scene/DioramaScene';
import { BuildPalette } from './ui/BuildPalette';
import { HudView } from './ui/HudView';
import { SummaryModal } from './ui/SummaryModal';

const store = new GameStore();
const hud = new HudView();
const summaryModal = new SummaryModal();
const sound = new SoundEngine();

const guideModal = document.getElementById('guide-modal')!;
const isAnyModalOpen = (): boolean => summaryModal.isOpen() || !guideModal.classList.contains('hidden');

let hoveredCoord: BoardTileCoord | null = null;

const palette = new BuildPalette((tool: ToolSelection) => {
  store.setTool(tool);
  refreshAll();
});

const canvasContainer = document.getElementById('canvas-container')!;
const diorama = new DioramaScene(canvasContainer, {
  onTileHover: (coord) => {
    hoveredCoord = coord;
    updateHoverFeedback();
  },
  onTileClick: (coord) => {
    if (isAnyModalOpen()) return;
    const previewBefore = simulateToolPreview(store.state, store.forecast, coord.x, coord.z);
    const result = store.applyToolAt(coord.x, coord.z);
    hud.showToast(result.message, !result.ok);

    if (result.ok) {
      if (result.kind === 'build') sound.playBuild();
      else if (result.kind === 'upgrade') sound.playUpgrade();
      else if (result.kind === 'possess') sound.playPossess();
      else sound.playRemove();

      if (result.changedTile) {
        const pt = diorama.projectTileToScreen(result.changedTile.x, result.changedTile.z, 1.35);
        if (result.kind === 'upgrade') {
          hud.spawnFloatingText(pt.x, pt.y, '格上げ Lv.2', 'zeni');
        } else if (previewBefore.deltaZeni > 0) {
          hud.spawnFloatingText(pt.x, pt.y, `銭 +${previewBefore.deltaZeni}/日`, 'zeni');
        } else if (previewBefore.deltaYoka > 0) {
          hud.spawnFloatingText(pt.x, pt.y, `妖貨 +${previewBefore.deltaYoka}/夜`, 'yoka');
        } else if (previewBefore.deltaPeace > 0) {
          hud.spawnFloatingText(pt.x, pt.y, `平穏 +${previewBefore.deltaPeace}`, 'yoka');
        }
      }

      refreshAll();
    } else {
      sound.playError();
    }
  },
});

function getHoverRangeAndGhost(coord: BoardTileCoord): {
  affected: BoardTileCoord[];
  rangeColor: string;
  ghost: GhostSpec | null;
} {
  const tile = store.state.grid[coord.z][coord.x];
  const tool = store.state.selectedTool;
  let affected: BoardTileCoord[] = [];
  let rangeColor = '#6ce5d8';
  let ghost: GhostSpec | null = null;

  if (tool.kind === 'day_build') {
    if (tile.dayBuilding === null && tile.decor === null && !tile.isRoad) {
      ghost = { kind: 'building', type: tool.building, level: 1 };
    } else if (tile.dayBuilding === tool.building && tile.level === 1) {
      ghost = { kind: 'building', type: tool.building, level: 2 };
    }

    if (tool.building === 'hatago' || tool.building === 'yuya') {
      affected = getOrthogonalCoords(coord.x, coord.z);
      rangeColor = '#d9a44a';
    } else if (tool.building === 'kura') {
      affected = getOrthogonalCoords(coord.x, coord.z);
      rangeColor = '#d9d4c7';
    } else if (tool.building === 'yashiro') {
      affected = getOrthogonalCoords(coord.x, coord.z);
      rangeColor = '#f7e9be';
    } else if (tool.building === 'yagura') {
      affected = getSurrounding8Coords(coord.x, coord.z);
      rangeColor = '#d9b589';
    }
  } else if (tool.kind === 'decor_build') {
    if (tile.dayBuilding === null && !tile.isRoad && tile.decor !== tool.decor) {
      ghost = { kind: 'decor', type: tool.decor };
    }
    if (tool.decor === 'sakura') {
      affected = getOrthogonalCoords(coord.x, coord.z);
      rangeColor = '#e6a3b5';
    } else if (tool.decor === 'lantern') {
      affected = getOrthogonalCoords(coord.x, coord.z);
      rangeColor = '#dfa144';
    } else if (tool.decor === 'pond') {
      affected = getOrthogonalCoords(coord.x, coord.z);
      rangeColor = '#4bc4be';
    } else if (tool.decor === 'jizo') {
      affected = getOrthogonalCoords(coord.x, coord.z);
      rangeColor = '#d98c7a';
    } else if (tool.decor === 'path') {
      affected = getOrthogonalCoords(coord.x, coord.z);
      rangeColor = '#c4baa8';
    }
  } else if (tool.kind === 'night_overlay') {
    const canPossess = tile.dayBuilding !== null && DAY_BUILDINGS[tile.dayBuilding].canPossess;
    if (canPossess) {
      if (tool.overlay === 'tanuki') {
        affected = getOrthogonalCoords(coord.x, coord.z);
        rangeColor = '#b388ff';
      } else if (tool.overlay === 'onibi') {
        affected = getOrthogonalCoords(coord.x, coord.z);
        rangeColor = '#4bc4be';
      } else if (tool.overlay === 'zashiki') {
        affected = getOrthogonalCoords(coord.x, coord.z);
        rangeColor = '#f2c14e';
      }
    }
  }

  return { affected, rangeColor, ghost };
}

function updateHoverFeedback(): void {
  if (!hoveredCoord) {
    diorama.setHoverVisual(null, true, [], '#6ce5d8', null);
    hud.renderInspector(null, null, null);
    return;
  }

  const { x, z } = hoveredCoord;
  const tile = store.state.grid[z][x];
  const evaluation = store.forecast.tiles[z][x];
  const preview = simulateToolPreview(store.state, store.forecast, x, z);
  const { affected, rangeColor, ghost } = getHoverRangeAndGhost(hoveredCoord);

  const visualValid = store.state.selectedTool.kind === 'none' ? true : preview.valid;
  diorama.setHoverVisual(hoveredCoord, visualValid, affected, rangeColor, preview.valid ? ghost : null);
  hud.renderInspector(tile, evaluation, preview);
}

function refreshAll(): void {
  const wardedMask: boolean[][] = [];
  for (let z = 0; z < GRID_SIZE; z++) {
    const row: boolean[] = [];
    for (let x = 0; x < GRID_SIZE; x++) {
      row.push(store.forecast.tiles[z][x].isWarded);
    }
    wardedMask.push(row);
  }

  diorama.syncBoard(store.state.grid, wardedMask);
  diorama.setNightMode(store.state.phase === 'night');
  diorama.setTownBustle(store.forecast.totalBustle);
  hud.render(store.state, store.forecast, store.canUndo(), sound.muted);
  palette.render(store.state);
  updateHoverFeedback();
}

function handleAdvancePhase(): void {
  if (isAnyModalOpen()) return;
  hud.clearToasts();
  const record = store.advancePhase();
  refreshAll();

  if (record) {
    sound.playMorningCoin();
    // 各建物頭上に収支フローティング演出を飛ばす
    record.tileGains.forEach((g, idx) => {
      const pt = diorama.projectTileToScreen(g.x, g.z, 1.35);
      const parts: string[] = [];
      if (g.zeni > 0) parts.push(`+${g.zeni}銭`);
      if (g.yoka > 0) parts.push(`+${g.yoka}妖貨`);
      if (g.peace > 0) parts.push(`+${g.peace}平穏`);
      else if (g.peace < 0) parts.push(`${g.peace}平穏`);
      const tone = g.yoka > 0 ? 'yoka' : g.zeni > 0 ? 'zeni' : g.peace < 0 ? 'bad' : 'neutral';
      hud.spawnFloatingText(pt.x, pt.y, parts.join(' '), tone, idx * 45);
    });

    summaryModal.show(record, () => {
      if (record.isGameOver) {
        store.reset();
        refreshAll();
        hud.showToast('新たな宿場町を始めました。');
      }
    });
  } else {
    sound.playDuskBell();
    hud.showToast('日が暮れ、妖怪横丁の刻となりました。');
  }
}

function handleUndo(): void {
  if (isAnyModalOpen()) return;
  const res = store.undo();
  if (res.ok) {
    sound.playRemove();
    hud.showToast(res.message);
    refreshAll();
  }
}

document.getElementById('btn-phase-advance')!.addEventListener('click', handleAdvancePhase);
document.getElementById('btn-undo')!.addEventListener('click', handleUndo);
document.getElementById('btn-rotate-left')!.addEventListener('click', () => diorama.rotateCamera(-1));
document.getElementById('btn-rotate-right')!.addEventListener('click', () => diorama.rotateCamera(1));
document.getElementById('btn-sound')!.addEventListener('click', () => {
  const muted = sound.toggleMute();
  refreshAll();
  hud.showToast(muted ? '効果音を消音にしました。' : '効果音を有効にしました。');
});

document.getElementById('btn-guide')!.addEventListener('click', () => {
  guideModal.classList.remove('hidden');
});
document.getElementById('btn-close-guide')!.addEventListener('click', () => {
  guideModal.classList.add('hidden');
});
document.getElementById('btn-reset-game')!.addEventListener('click', () => {
  guideModal.classList.add('hidden');
  store.reset();
  refreshAll();
  hud.showToast('新たな宿場町を最初から始めました。');
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!guideModal.classList.contains('hidden')) {
      guideModal.classList.add('hidden');
      return;
    }
    if (!summaryModal.isOpen()) {
      store.setTool({ kind: 'none' });
      refreshAll();
    }
    return;
  }
  if (isAnyModalOpen()) return;
  if (e.key === 'q' || e.key === 'Q') {
    diorama.rotateCamera(-1);
  } else if (e.key === 'e' || e.key === 'E') {
    diorama.rotateCamera(1);
  } else if (e.key === 'z' || e.key === 'Z') {
    handleUndo();
  } else if (e.key === 'm' || e.key === 'M') {
    sound.toggleMute();
    refreshAll();
  }
});

// 初期描画
refreshAll();
if (store.state.day === 1 && store.forecast.totalZeni === 0) {
  hud.showToast('旧街道沿いに旅籠や茶屋を建て、宵へ移ってみましょう。');
}
