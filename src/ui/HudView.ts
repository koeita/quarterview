import { DAY_BUILDINGS, NIGHT_OVERLAYS } from '../core/definitions';
import type { DailyForecast, GameState, TileData, TileEvaluation } from '../core/types';

function formatSigned(n: number): string {
  return n >= 0 ? `+${n}` : `${n}`;
}

export class HudView {
  private readonly phaseBadge = document.getElementById('phase-badge')!;
  private readonly dayCounter = document.getElementById('day-counter')!;
  private readonly resZeni = document.getElementById('res-zeni')!;
  private readonly resYoka = document.getElementById('res-yoka')!;
  private readonly resPeace = document.getElementById('res-peace')!;
  private readonly deltaZeni = document.getElementById('delta-zeni')!;
  private readonly deltaYoka = document.getElementById('delta-yoka')!;
  private readonly deltaPeace = document.getElementById('delta-peace')!;
  private readonly peaceBarFill = document.getElementById('peace-bar-fill')!;
  private readonly advanceBtn = document.getElementById('btn-phase-advance')!;

  private readonly inspector = document.getElementById('tile-inspector')!;
  private readonly inspectorCoord = document.getElementById('inspector-coord')!;
  private readonly inspectorStatus = document.getElementById('inspector-status')!;
  private readonly inspectorBody = document.getElementById('inspector-body')!;
  private readonly toastContainer = document.getElementById('toast-container')!;

  public render(state: GameState, forecast: DailyForecast): void {
    document.body.classList.toggle('phase-night', state.phase === 'night');
    document.body.classList.toggle('phase-day', state.phase === 'day');

    this.phaseBadge.textContent = state.phase === 'day' ? '昼・宿場町' : '夜・妖怪横丁';
    this.dayCounter.textContent = `${state.day}日目`;
    this.advanceBtn.textContent = state.phase === 'day' ? '宵（夜）へ移る' : '朝へ進む（決算）';

    this.resZeni.textContent = String(state.zeni);
    this.resYoka.textContent = String(state.yoka);
    this.resPeace.textContent = `${state.peace} / ${state.maxPeace}`;

    this.setDeltaBadge(this.deltaZeni, forecast.totalZeni);
    this.setDeltaBadge(this.deltaYoka, forecast.totalYoka);
    this.setDeltaBadge(this.deltaPeace, forecast.totalPeaceDelta);

    const pct = Math.max(0, Math.min(100, (state.peace / state.maxPeace) * 100));
    this.peaceBarFill.style.width = `${pct}%`;
    this.peaceBarFill.classList.toggle('warn', pct <= 50 && pct > 25);
    this.peaceBarFill.classList.toggle('danger', pct <= 25);
  }

  private setDeltaBadge(el: HTMLElement, value: number): void {
    el.textContent = formatSigned(value);
    el.classList.toggle('positive', value > 0);
    el.classList.toggle('negative', value < 0);
  }

  public renderInspector(tile: TileData | null, evaluation: TileEvaluation | null): void {
    if (!tile || !evaluation) {
      this.inspector.classList.add('hidden');
      return;
    }

    this.inspector.classList.remove('hidden');
    this.inspectorCoord.textContent = `区画 (${tile.x + 1}, ${tile.z + 1})`;

    if (tile.isRoad) {
      this.inspectorStatus.textContent = '旧街道';
      this.inspectorBody.innerHTML = `
        <div class="inspector-row"><span>性質</span><strong>石畳の街道（建築不可）</strong></div>
        <div class="inspector-notes"><span>隣接する旅籠・茶屋の昼収益を高めます。</span></div>
      `;
      return;
    }

    const dayDef = tile.dayBuilding ? DAY_BUILDINGS[tile.dayBuilding] : null;
    const nightDef = tile.nightOverlay ? NIGHT_OVERLAYS[tile.nightOverlay] : null;

    this.inspectorStatus.textContent = evaluation.isWarded
      ? '結界内'
      : nightDef
        ? '裏営業中'
        : dayDef
          ? '営業中'
          : '空き地';

    const rows: string[] = [];
    rows.push(`<div class="inspector-row"><span>表の建物</span><strong>${dayDef ? dayDef.name : 'なし'}</strong></div>`);
    rows.push(`<div class="inspector-row"><span>裏の憑依</span><strong>${nightDef ? nightDef.name : 'なし'}</strong></div>`);
    rows.push(`<div class="inspector-row"><span>賑わい度</span><strong>${evaluation.bustle}</strong></div>`);
    rows.push(
      `<div class="inspector-row"><span>1日見込み</span><strong>銭${formatSigned(evaluation.zeniGain)} / 妖貨${formatSigned(evaluation.yokaGain)} / 平穏${formatSigned(evaluation.peaceDelta)}</strong></div>`
    );

    const notesHtml =
      evaluation.notes.length > 0
        ? `<div class="inspector-notes">${evaluation.notes.map((n) => `<span>・${n}</span>`).join('')}</div>`
        : '';

    this.inspectorBody.innerHTML = rows.join('') + notesHtml;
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
