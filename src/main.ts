import './styles/main.css';
import { DAY_BUILDINGS, GRID_SIZE } from './core/definitions';
import { getOrthogonalCoords } from './core/grid';
import { GameStore } from './core/state';
import type { ToolSelection } from './core/types';
import type { BoardTileCoord } from './scene/BoardMesh';
import { DioramaScene } from './scene/DioramaScene';
import { BuildPalette } from './ui/BuildPalette';
import { HudView } from './ui/HudView';
import { SummaryModal } from './ui/SummaryModal';

const store = new GameStore();
const hud = new HudView();
const summaryModal = new SummaryModal();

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
    if (summaryModal.isOpen()) return;
    const result = store.applyToolAt(coord.x, coord.z);
    hud.showToast(result.message, !result.ok);
    if (result.ok) {
      refreshAll();
    }
  },
});

function getHoverValidationAndRange(coord: BoardTileCoord): {
  isValid: boolean;
  affected: BoardTileCoord[];
  rangeColor: string;
} {
  const tile = store.state.grid[coord.z][coord.x];
  const tool = store.state.selectedTool;
  let isValid = false;
  let affected: BoardTileCoord[] = [];
  let rangeColor = '#6ce5d8';

  if (tool.kind === 'day_build') {
    isValid = !tile.isRoad && tile.dayBuilding === null;
    if (tool.building === 'hatago') {
      affected = getOrthogonalCoords(coord.x, coord.z);
      rangeColor = '#f2c14e';
    } else if (tool.building === 'kura') {
      affected = getOrthogonalCoords(coord.x, coord.z);
      rangeColor = '#d9d4c7';
    } else if (tool.building === 'yashiro') {
      affected = getOrthogonalCoords(coord.x, coord.z);
      rangeColor = '#fff2c2';
    }
  } else if (tool.kind === 'demolish') {
    isValid = tile.dayBuilding !== null;
  } else if (tool.kind === 'night_overlay') {
    const canPossess = tile.dayBuilding !== null && DAY_BUILDINGS[tile.dayBuilding].canPossess;
    isValid = canPossess && tile.nightOverlay !== tool.overlay;
    if (tool.overlay === 'tanuki') {
      affected = getOrthogonalCoords(coord.x, coord.z);
      rangeColor = '#b388ff';
    } else if (tool.overlay === 'onibi') {
      affected = getOrthogonalCoords(coord.x, coord.z);
      rangeColor = '#3fd4d0';
    }
  } else if (tool.kind === 'exorcise') {
    isValid = tile.nightOverlay !== null;
  } else {
    isValid = true;
  }

  return { isValid, affected, rangeColor };
}

function updateHoverFeedback(): void {
  if (!hoveredCoord) {
    diorama.setHoverVisual(null, true, [], '#6ce5d8');
    hud.renderInspector(null, null);
    return;
  }

  const { x, z } = hoveredCoord;
  const tile = store.state.grid[z][x];
  const evaluation = store.forecast.tiles[z][x];
  const { isValid, affected, rangeColor } = getHoverValidationAndRange(hoveredCoord);

  diorama.setHoverVisual(hoveredCoord, isValid, affected, rangeColor);
  hud.renderInspector(tile, evaluation);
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
  hud.render(store.state, store.forecast);
  palette.render(store.state);
  updateHoverFeedback();
}

function handleAdvancePhase(): void {
  if (summaryModal.isOpen()) return;
  const record = store.advancePhase();
  refreshAll();

  if (record) {
    summaryModal.show(record, () => {
      if (record.isGameOver) {
        store.reset();
        refreshAll();
        hud.showToast('新たな宿場町を始めました。');
      }
    });
  } else {
    hud.showToast('日が暮れ、妖怪横丁の刻となりました。');
  }
}

document.getElementById('btn-phase-advance')!.addEventListener('click', handleAdvancePhase);
document.getElementById('btn-rotate-left')!.addEventListener('click', () => diorama.rotateCamera(-1));
document.getElementById('btn-rotate-right')!.addEventListener('click', () => diorama.rotateCamera(1));

window.addEventListener('keydown', (e) => {
  if (summaryModal.isOpen()) return;
  if (e.key === 'q' || e.key === 'Q') {
    diorama.rotateCamera(-1);
  } else if (e.key === 'e' || e.key === 'E') {
    diorama.rotateCamera(1);
  } else if (e.key === 'Escape') {
    store.setTool({ kind: 'none' });
    refreshAll();
  }
});

// 初期描画
refreshAll();
hud.showToast('旧街道沿いに旅籠や茶屋を建て、宵へ移ってみましょう。');
