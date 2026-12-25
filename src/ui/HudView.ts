import {
  DAY_BUILDINGS,
  DECOR_ITEMS,
  NIGHT_OVERLAYS,
  getCalendarEventForDay,
} from '../core/definitions';
import type {
  DailyForecast,
  GameState,
  TileData,
  TileEvaluation,
  ToolPreviewDelta,
} from '../core/types';

function formatSigned(n: number): string {
  return n >= 0 ? `+${n}` : `${n}`;
}

export class HudView {
  private readonly phaseSeal = document.getElementById('phase-seal')!;
  private readonly phaseLabel = document.getElementById('phase-label')!;
  private readonly dayCounter = document.getElementById('day-counter')!;
  private readonly calendarToday = document.getElementById('calendar-today')!;
  private readonly calendarNext = document.getElementById('calendar-next')!;
  private readonly resZeni = document.getElementById('res-zeni')!;
  private readonly resYoka = document.getElementById('res-yoka')!;
  private readonly resPeace = document.getElementById('res-peace')!;
  private readonly deltaZeni = document.getElementById('delta-zeni')!;
  private readonly deltaYoka = document.getElementById('delta-yoka')!;
  private readonly deltaPeace = document.getElementById('delta-peace')!;
  private readonly peaceTicks = document.getElementById('peace-ticks')!;
  private readonly advanceBtn = document.getElementById('btn-phase-advance')!;
  private readonly undoBtn = document.getElementById('btn-undo') as HTMLButtonElement;
  private readonly soundBtn = document.getElementById('btn-sound') as HTMLButtonElement;

  private readonly inspector = document.getElementById('tile-inspector')!;
  private readonly inspectorCoord = document.getElementById('inspector-coord')!;
  private readonly inspectorStatus = document.getElementById('inspector-status')!;
  private readonly inspectorPreview = document.getElementById('inspector-preview')!;
  private readonly inspectorBody = document.getElementById('inspector-body')!;
  private readonly toastContainer = document.getElementById('toast-container')!;
  private readonly floatingLayer = document.getElementById('floating-layer')!;
  private readonly tickElements: HTMLElement[] = [];

  constructor() {
    this.peaceTicks.innerHTML = '';
    for (let i = 0; i < 10; i++) {
      const tick = document.createElement('span');
      tick.className = 'peace-tick';
      this.peaceTicks.appendChild(tick);
      this.tickElements.push(tick);
    }
  }

  public render(state: GameState, forecast: DailyForecast, canUndo: boolean, muted: boolean): void {
    const isNight = state.phase === 'night';
    document.body.classList.toggle('phase-night', isNight);
    document.body.classList.toggle('phase-day', !isNight);

    this.phaseSeal.textContent = isNight ? '夜' : '昼';
    this.phaseLabel.textContent = isNight ? '妖怪横丁の刻' : '宿場町の刻';
    this.dayCounter.textContent = `${state.day}日目`;
    this.calendarToday.textContent = forecast.event.shortLabel;
    this.calendarToday.title = forecast.event.description;

    const tomorrowEvent = getCalendarEventForDay(state.day + 1);
    if (forecast.event.id !== 'none') {
      this.calendarNext.textContent = forecast.event.description;
    } else if (tomorrowEvent.id !== 'none') {
      this.calendarNext.textContent = `明日の暦：${tomorrowEvent.name}（${tomorrowEvent.description}）`;
    } else {
      this.calendarNext.textContent = '10日目の品評会に向けて町を整えましょう';
    }

    this.advanceBtn.textContent = isNight ? '朝へ進む' : '宵へ移る';
    this.undoBtn.disabled = !canUndo;
    this.soundBtn.classList.toggle('muted', muted);

    this.resZeni.textContent = String(state.zeni);
    this.resYoka.textContent = String(state.yoka);
    this.resPeace.textContent = String(state.peace);

    this.setDeltaBadge(this.deltaZeni, forecast.totalZeni);
    this.setDeltaBadge(this.deltaYoka, forecast.totalYoka);
    this.setDeltaBadge(this.deltaPeace, forecast.totalPeaceDelta);

    const ratio = Math.max(0, Math.min(1, state.peace / state.maxPeace));
    const filledCount = Math.round(ratio * 10);
    this.peaceTicks.classList.toggle('warn', ratio <= 0.5 && ratio > 0.25);
    this.peaceTicks.classList.toggle('danger', ratio <= 0.25);
    this.tickElements.forEach((el, idx) => {
      el.classList.toggle('filled', idx < filledCount);
    });
  }

  private setDeltaBadge(el: HTMLElement, value: number): void {
    el.textContent = formatSigned(value);
    el.classList.toggle('positive', value > 0);
    el.classList.toggle('negative', value < 0);
  }

  public renderInspector(
    tile: TileData | null,
    evaluation: TileEvaluation | null,
    preview: ToolPreviewDelta | null
  ): void {
    if (!tile || !evaluation) {
      this.inspector.classList.add('hidden');
      return;
    }

    this.inspector.classList.remove('hidden');
    this.inspectorCoord.textContent = `区画 (${tile.x + 1}, ${tile.z + 1})`;

    // 予想収支プレビュー帯
    if (preview && preview.actionLabel !== '閲覧中') {
      this.inspectorPreview.classList.remove('hidden');
      this.inspectorPreview.classList.toggle('invalid', !preview.valid);
      if (preview.valid) {
        const parts: string[] = [];
        if (preview.deltaZeni !== 0) parts.push(`銭 ${formatSigned(preview.deltaZeni)}`);
        if (preview.deltaYoka !== 0) parts.push(`妖貨 ${formatSigned(preview.deltaYoka)}`);
        if (preview.deltaPeace !== 0) parts.push(`平穏 ${formatSigned(preview.deltaPeace)}`);
        const deltaStr = parts.length > 0 ? parts.join(' / ') : '収支変化なし';
        const costStr =
          preview.costZeni > 0 || preview.costYoka > 0
            ? `（費用：銭${preview.costZeni}${preview.costYoka > 0 ? `・妖貨${preview.costYoka}` : ''}）`
            : '';
        this.inspectorPreview.innerHTML = `
          <span class="preview-action">${preview.actionLabel}${costStr}</span>
          <span class="preview-deltas">盤面予測：${deltaStr}</span>
        `;
      } else {
        this.inspectorPreview.innerHTML = `<span>${preview.actionLabel}</span>`;
      }
    } else {
      this.inspectorPreview.classList.add('hidden');
    }

    if (tile.isRoad) {
      this.inspectorStatus.textContent = '旧街道';
      this.inspectorBody.innerHTML = `
        <div class="inspector-row"><span>性質</span><strong>石畳（建築不可）</strong></div>
        <div class="inspector-notes"><span>・隣接する旅籠・茶屋の昼収益を増やします。</span></div>
      `;
      return;
    }

    const dayDef = tile.dayBuilding ? DAY_BUILDINGS[tile.dayBuilding] : null;
    const decorDef = tile.decor ? DECOR_ITEMS[tile.decor] : null;
    const nightDef = tile.nightOverlay ? NIGHT_OVERLAYS[tile.nightOverlay] : null;

    this.inspectorStatus.textContent = evaluation.isWarded
      ? evaluation.hasStrongWard
        ? '大社結界'
        : '結界内'
      : nightDef
        ? '裏営業'
        : dayDef
          ? tile.level === 2
            ? 'Lv.2'
            : '営業中'
          : decorDef
            ? decorDef.id === 'path'
              ? '小路'
              : '景観'
            : '空き地';

    const buildingLabel = dayDef
      ? tile.level === 2
        ? `${dayDef.upgradeName} (Lv.2)`
        : `${dayDef.name} (Lv.1)`
      : decorDef
        ? decorDef.name
        : 'なし';

    const rows: string[] = [];
    rows.push(`<div class="inspector-row"><span>区画</span><strong>${buildingLabel}</strong></div>`);
    rows.push(`<div class="inspector-row"><span>裏の憑依</span><strong>${nightDef ? nightDef.name : 'なし'}</strong></div>`);
    rows.push(`<div class="inspector-row"><span>賑わい</span><strong>${evaluation.bustle}</strong></div>`);
    rows.push(
      `<div class="inspector-row"><span>1日見込み</span><strong>銭${formatSigned(evaluation.zeniGain)} / 妖貨${formatSigned(evaluation.yokaGain)} / 平穏${formatSigned(evaluation.peaceDelta)}</strong></div>`
    );

    const notesHtml =
      evaluation.notes.length > 0
        ? `<div class="inspector-notes">${evaluation.notes.map((n) => `<span>・${n}</span>`).join('')}</div>`
        : '';

    this.inspectorBody.innerHTML = rows.join('') + notesHtml;
  }

  public spawnFloatingText(
    screenX: number,
    screenY: number,
    text: string,
    tone: 'zeni' | 'yoka' | 'bad' | 'neutral' = 'neutral',
    delayMs = 0
  ): void {
    window.setTimeout(() => {
      const el = document.createElement('div');
      el.className = `float-pop ${tone}`;
      el.style.left = `${screenX}px`;
      el.style.top = `${screenY}px`;
      el.textContent = text;
      this.floatingLayer.appendChild(el);
      window.setTimeout(() => el.remove(), 1400);
    }, delayMs);
  }

  public clearToasts(): void {
    this.toastContainer.innerHTML = '';
  }

  public showToast(message: string, isError = false): void {
    const el = document.createElement('div');
    el.className = `toast${isError ? ' error' : ''}`;
    el.textContent = message;
    this.toastContainer.appendChild(el);
    window.setTimeout(() => {
      el.remove();
    }, 2400);
  }
}
