import {
  DAY_BUILDINGS,
  DAY_BUILDING_ORDER,
  DECOR_ITEMS,
  DECOR_ORDER,
  NIGHT_OVERLAYS,
  NIGHT_OVERLAY_ORDER,
} from '../core/definitions';
import type { GameState, ToolSelection } from '../core/types';

type DayTab = 'buildings' | 'decor' | 'demolish';
type NightTab = 'overlays' | 'exorcise';

export class BuildPalette {
  private readonly tabsEl = document.getElementById('palette-tabs')!;
  private readonly detailEl = document.getElementById('palette-detail')!;
  private readonly container = document.getElementById('palette-cards')!;
  private readonly onSelect: (tool: ToolSelection) => void;

  private dayTab: DayTab = 'buildings';
  private nightTab: NightTab = 'overlays';
  private selectedDescription = '';
  private lastPhase: GameState['phase'] = 'day';

  constructor(onSelect: (tool: ToolSelection) => void) {
    this.onSelect = onSelect;
  }

  public render(state: GameState): void {
    // フェイズ切替時にタブを先頭へリセット
    if (this.lastPhase !== state.phase) {
      this.lastPhase = state.phase;
      this.dayTab = 'buildings';
      this.nightTab = 'overlays';
    }

    // 選択中ツールに合わせてタブを同期
    if (state.phase === 'day') {
      if (state.selectedTool.kind === 'day_build') this.dayTab = 'buildings';
      else if (state.selectedTool.kind === 'decor_build') this.dayTab = 'decor';
      else if (state.selectedTool.kind === 'demolish') this.dayTab = 'demolish';
    } else {
      if (state.selectedTool.kind === 'night_overlay') this.nightTab = 'overlays';
      else if (state.selectedTool.kind === 'exorcise') this.nightTab = 'exorcise';
    }

    this.tabsEl.innerHTML = '';
    this.container.innerHTML = '';

    if (state.phase === 'day') {
      this.renderDayTabs(state);
      this.renderDayCards(state);
    } else {
      this.renderNightTabs(state);
      this.renderNightCards(state);
    }

    this.detailEl.textContent = this.selectedDescription;
  }

  private renderDayTabs(state: GameState): void {
    const tabs: Array<{ id: DayTab; label: string; defaultTool: ToolSelection }> = [
      { id: 'buildings', label: '建物 (8)', defaultTool: { kind: 'day_build', building: 'hatago' } },
      { id: 'decor', label: '道・景観 (6)', defaultTool: { kind: 'decor_build', decor: 'path' } },
      { id: 'demolish', label: '解体', defaultTool: { kind: 'demolish' } },
    ];

    for (const tab of tabs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `washi-tab${this.dayTab === tab.id ? ' active' : ''}`;
      btn.textContent = tab.label;
      btn.addEventListener('click', () => {
        this.dayTab = tab.id;
        if (
          (tab.id === 'buildings' && state.selectedTool.kind !== 'day_build') ||
          (tab.id === 'decor' && state.selectedTool.kind !== 'decor_build') ||
          (tab.id === 'demolish' && state.selectedTool.kind !== 'demolish')
        ) {
          this.onSelect(tab.defaultTool);
        } else {
          this.render(state);
        }
      });
      this.tabsEl.appendChild(btn);
    }
  }

  private renderNightTabs(state: GameState): void {
    const tabs: Array<{ id: NightTab; label: string; defaultTool: ToolSelection }> = [
      { id: 'overlays', label: '妖怪営業 (7)', defaultTool: { kind: 'night_overlay', overlay: 'sakaba' } },
      { id: 'exorcise', label: 'お祓い', defaultTool: { kind: 'exorcise' } },
    ];

    for (const tab of tabs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `washi-tab${this.nightTab === tab.id ? ' active' : ''}`;
      btn.textContent = tab.label;
      btn.addEventListener('click', () => {
        this.nightTab = tab.id;
        if (
          (tab.id === 'overlays' && state.selectedTool.kind !== 'night_overlay') ||
          (tab.id === 'exorcise' && state.selectedTool.kind !== 'exorcise')
        ) {
          this.onSelect(tab.defaultTool);
        } else {
          this.render(state);
        }
      });
      this.tabsEl.appendChild(btn);
    }
  }

  private renderDayCards(state: GameState): void {
    if (this.dayTab === 'buildings') {
      this.selectedDescription = '空き地をクリックして建築、同じ木札で既存建物を再クリックするとLv.2へ格上げ。';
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
    } else if (this.dayTab === 'decor') {
      this.selectedDescription = '石畳の小路で道を伸ばし、桜・石灯籠・池・竹林・お地蔵さまで町を彩ります。';
      for (const id of DECOR_ORDER) {
        const def = DECOR_ITEMS[id];
        const affordable = state.zeni >= def.cost.zeni && state.yoka >= def.cost.yoka;
        const selected =
          state.selectedTool.kind === 'decor_build' && state.selectedTool.decor === id;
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
            this.onSelect(selected ? { kind: 'none' } : { kind: 'decor_build', decor: id }),
        });
      }
    } else {
      const demolishSelected = state.selectedTool.kind === 'demolish';
      const demolishDesc = '取り壊し：建物・小路・装飾品を解体し、費用の半額を返還します（裏営業も同時解除）。';
      this.selectedDescription = demolishDesc;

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
    }
  }

  private renderNightCards(state: GameState): void {
    if (this.nightTab === 'overlays') {
      this.selectedDescription = '昼の建物（社・火の見櫓以外）をクリックして夜の妖怪営業を仕込みます。';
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
    } else {
      const exorciseSelected = state.selectedTool.kind === 'exorcise';
      const exorciseDesc = 'お祓い：建物に仕込んだ裏営業を解除し、昼の建物だけを残します。';
      this.selectedDescription = exorciseDesc;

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
