import {
  DAY_BUILDINGS,
  DAY_BUILDING_ORDER,
  NIGHT_OVERLAYS,
  NIGHT_OVERLAY_ORDER,
} from '../core/definitions';
import type { GameState, ToolSelection } from '../core/types';

export class BuildPalette {
  private readonly titleEl = document.getElementById('palette-title')!;
  private readonly hintEl = document.getElementById('palette-hint')!;
  private readonly container = document.getElementById('palette-cards')!;
  private readonly onSelect: (tool: ToolSelection) => void;

  constructor(onSelect: (tool: ToolSelection) => void) {
    this.onSelect = onSelect;
  }

  public render(state: GameState): void {
    this.container.innerHTML = '';

    if (state.phase === 'day') {
      this.titleEl.textContent = '昼の普請（表の建築）';
      this.hintEl.textContent = '空き地をクリックして建築 / 街道沿いに建てると旅籠・茶屋にボーナス';

      for (const id of DAY_BUILDING_ORDER) {
        const def = DAY_BUILDINGS[id];
        const affordable = state.zeni >= def.cost.zeni && state.yoka >= def.cost.yoka;
        const selected =
          state.selectedTool.kind === 'day_build' && state.selectedTool.building === id;
        const costText = `銭 ${def.cost.zeni}${def.cost.yoka > 0 ? ` / 妖貨 ${def.cost.yoka}` : ''}`;

        this.appendCard({
          name: def.name,
          subtitle: def.subtitle,
          costText,
          description: def.description,
          accentColor: def.accentColor,
          selected,
          affordable,
          onClick: () =>
            this.onSelect(selected ? { kind: 'none' } : { kind: 'day_build', building: id }),
        });
      }

      const demolishSelected = state.selectedTool.kind === 'demolish';
      this.appendCard({
        name: '取り壊し',
        subtitle: '解体・半額返還',
        costText: '建築費50%返還',
        description: '表の建物を解体し更地に戻します（裏営業も同時解除）。',
        accentColor: '#7d776f',
        selected: demolishSelected,
        affordable: true,
        onClick: () => this.onSelect(demolishSelected ? { kind: 'none' } : { kind: 'demolish' }),
      });
    } else {
      this.titleEl.textContent = '夜の仕込み（妖怪営業の憑依）';
      this.hintEl.textContent = '昼の建物（社以外）をクリックして裏営業を仕込む / 結界内は妖貨半減・平穏低下なし';

      for (const id of NIGHT_OVERLAY_ORDER) {
        const def = NIGHT_OVERLAYS[id];
        const affordable = state.zeni >= def.cost.zeni && state.yoka >= def.cost.yoka;
        const selected =
          state.selectedTool.kind === 'night_overlay' && state.selectedTool.overlay === id;
        const costText = `銭 ${def.cost.zeni} / 妖貨 ${def.cost.yoka}`;

        this.appendCard({
          name: def.name,
          subtitle: def.subtitle,
          costText,
          description: def.description,
          accentColor: def.accentColor,
          selected,
          affordable,
          onClick: () =>
            this.onSelect(selected ? { kind: 'none' } : { kind: 'night_overlay', overlay: id }),
        });
      }

      const exorciseSelected = state.selectedTool.kind === 'exorcise';
      this.appendCard({
        name: 'お祓い',
        subtitle: '憑依の解除',
        costText: '無料',
        description: '建物に仕込んだ裏営業を解除し、昼の建物だけを残します。',
        accentColor: '#e6dec8',
        selected: exorciseSelected,
        affordable: true,
        onClick: () => this.onSelect(exorciseSelected ? { kind: 'none' } : { kind: 'exorcise' }),
      });
    }
  }

  private appendCard(opts: {
    name: string;
    subtitle: string;
    costText: string;
    description: string;
    accentColor: string;
    selected: boolean;
    affordable: boolean;
    onClick: () => void;
  }): void {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `tool-card${opts.selected ? ' selected' : ''}${opts.affordable ? '' : ' unaffordable'}`;
    btn.innerHTML = `
      <div class="tool-card-top">
        <span class="tool-name"><span class="color-dot" style="background:${opts.accentColor}"></span>${opts.name}</span>
        <span class="tool-sub">${opts.subtitle}</span>
      </div>
      <div class="tool-cost">${opts.costText}</div>
      <div class="tool-desc">${opts.description}</div>
    `;
    btn.addEventListener('click', opts.onClick);
    this.container.appendChild(btn);
  }
}
