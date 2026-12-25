import {
  DAY_BUILDINGS,
  DAY_BUILDING_ORDER,
  NIGHT_OVERLAYS,
  NIGHT_OVERLAY_ORDER,
} from '../core/definitions';
import type { GameState, ToolSelection } from '../core/types';

export class BuildPalette {
  private readonly titleEl = document.getElementById('palette-title')!;
  private readonly detailEl = document.getElementById('palette-detail')!;
  private readonly container = document.getElementById('palette-cards')!;
  private readonly onSelect: (tool: ToolSelection) => void;
  private selectedDescription = '';

  constructor(onSelect: (tool: ToolSelection) => void) {
    this.onSelect = onSelect;
  }

  public render(state: GameState): void {
    this.container.innerHTML = '';
    this.selectedDescription =
      state.phase === 'day'
        ? '空き地をクリックして建築します（旧街道沿いで旅籠・茶屋にボーナス）。'
        : '昼の建物（社以外）をクリックして裏営業を仕込みます。';

    if (state.phase === 'day') {
      this.titleEl.textContent = '昼の普請';

      for (const id of DAY_BUILDING_ORDER) {
        const def = DAY_BUILDINGS[id];
        const affordable = state.zeni >= def.cost.zeni && state.yoka >= def.cost.yoka;
        const selected =
          state.selectedTool.kind === 'day_build' && state.selectedTool.building === id;
        const costText = `銭 ${def.cost.zeni}${def.cost.yoka > 0 ? `・妖貨 ${def.cost.yoka}` : ''}`;

        if (selected) this.selectedDescription = `${def.name}：${def.description}`;

        this.appendFuda({
          name: def.name,
          role: def.subtitle,
          costText,
          description: `${def.name}：${def.description}`,
          accentColor: def.accentColor,
          selected,
          affordable,
          onClick: () =>
            this.onSelect(selected ? { kind: 'none' } : { kind: 'day_build', building: id }),
        });
      }

      const demolishSelected = state.selectedTool.kind === 'demolish';
      const demolishDesc = '取り壊し：表の建物を解体して建築費の半額を返還します（裏営業も同時解除）。';
      if (demolishSelected) this.selectedDescription = demolishDesc;

      this.appendFuda({
        name: '取り壊し',
        role: '解体・半額返還',
        costText: '50% 返還',
        description: demolishDesc,
        accentColor: '#7d776f',
        selected: demolishSelected,
        affordable: true,
        onClick: () => this.onSelect(demolishSelected ? { kind: 'none' } : { kind: 'demolish' }),
      });
    } else {
      this.titleEl.textContent = '夜の仕込み';

      for (const id of NIGHT_OVERLAY_ORDER) {
        const def = NIGHT_OVERLAYS[id];
        const affordable = state.zeni >= def.cost.zeni && state.yoka >= def.cost.yoka;
        const selected =
          state.selectedTool.kind === 'night_overlay' && state.selectedTool.overlay === id;
        const costText = `銭 ${def.cost.zeni}・妖貨 ${def.cost.yoka}`;

        if (selected) this.selectedDescription = `${def.name}：${def.description}`;

        this.appendFuda({
          name: def.name,
          role: def.subtitle,
          costText,
          description: `${def.name}：${def.description}`,
          accentColor: def.accentColor,
          selected,
          affordable,
          onClick: () =>
            this.onSelect(selected ? { kind: 'none' } : { kind: 'night_overlay', overlay: id }),
        });
      }

      const exorciseSelected = state.selectedTool.kind === 'exorcise';
      const exorciseDesc = 'お祓い：建物に仕込んだ裏営業を解除し、昼の建物だけを残します。';
      if (exorciseSelected) this.selectedDescription = exorciseDesc;

      this.appendFuda({
        name: 'お祓い',
        role: '憑依の解除',
        costText: '無料',
        description: exorciseDesc,
        accentColor: '#d9d2c0',
        selected: exorciseSelected,
        affordable: true,
        onClick: () => this.onSelect(exorciseSelected ? { kind: 'none' } : { kind: 'exorcise' }),
      });
    }

    this.detailEl.textContent = this.selectedDescription;
  }

  private appendFuda(opts: {
    name: string;
    role: string;
    costText: string;
    description: string;
    accentColor: string;
    selected: boolean;
    affordable: boolean;
    onClick: () => void;
  }): void {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `fuda-card${opts.selected ? ' selected' : ''}${opts.affordable ? '' : ' unaffordable'}`;
    btn.style.setProperty('--fuda-accent', opts.accentColor);
    btn.innerHTML = `
      <span class="fuda-name">${opts.name}</span>
      <span class="fuda-role">${opts.role}</span>
      <span class="fuda-cost">${opts.costText}</span>
    `;
    btn.addEventListener('mouseenter', () => {
      this.detailEl.textContent = opts.description;
    });
    btn.addEventListener('mouseleave', () => {
      this.detailEl.textContent = this.selectedDescription;
    });
    btn.addEventListener('click', opts.onClick);
    this.container.appendChild(btn);
  }
}
