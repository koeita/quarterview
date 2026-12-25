import type { DaySummaryRecord } from '../core/types';

function formatSigned(n: number): string {
  return n >= 0 ? `+${n}` : `${n}`;
}

export class SummaryModal {
  private readonly backdrop = document.getElementById('summary-modal')!;
  private readonly sealEl = document.getElementById('modal-seal')!;
  private readonly titleEl = document.getElementById('modal-title')!;
  private readonly subtitleEl = document.getElementById('modal-subtitle')!;
  private readonly bodyEl = document.getElementById('modal-body')!;
  private readonly confirmBtn = document.getElementById('modal-confirm-btn')!;

  private onConfirmAction: (() => void) | null = null;

  constructor() {
    this.confirmBtn.addEventListener('click', () => {
      const cb = this.onConfirmAction;
      this.hide();
      if (cb) cb();
    });
  }

  public show(record: DaySummaryRecord, onConfirm: () => void): void {
    this.onConfirmAction = onConfirm;

    if (record.isGameOver) {
      this.sealEl.textContent = '破';
      this.titleEl.textContent = '町の平穏が崩れました';
      this.subtitleEl.textContent = `${record.day}日目の夜、妖怪横丁の妖気が宿場町を呑み込みました。`;
      this.confirmBtn.textContent = '最初からやり直す';
    } else if (record.isMilestoneReached) {
      this.sealEl.textContent = record.rank ?? '祝';
      this.titleEl.textContent = `宿場町品評会：評価「${record.rank ?? '竹'}」`;
      this.subtitleEl.textContent = `${record.day}日間、昼の宿場町と夜の妖怪横丁を見事に治めました。このままエンドレスで続けることもできます。`;
      this.confirmBtn.textContent = 'そのまま続ける';
    } else {
      this.sealEl.textContent = '朝';
      const evSuffix = record.eventName ? `（${record.eventName}）` : '';
      this.titleEl.textContent = `${record.day}日目の朝決算${evSuffix}`;
      this.subtitleEl.textContent = '昼の宿場町と夜の妖怪横丁の収支がまとまりました。';
      this.confirmBtn.textContent = `${record.day + 1}日目の昼へ`;
    }

    const notesHtml =
      record.highlights.length > 0
        ? `<div class="summary-notes">${record.highlights.map((h) => `<div>・${h}</div>`).join('')}</div>`
        : '';

    this.bodyEl.innerHTML = `
      <div class="summary-grid">
        <div class="summary-box">
          <span class="label">銭の収支</span>
          <span class="val">${formatSigned(record.zeniGain)}</span>
        </div>
        <div class="summary-box">
          <span class="label">妖貨の収支</span>
          <span class="val">${formatSigned(record.yokaGain)}</span>
        </div>
        <div class="summary-box">
          <span class="label">平穏度</span>
          <span class="val">${record.resultingPeace} (${formatSigned(record.peaceDelta)})</span>
        </div>
      </div>
      ${notesHtml}
    `;

    this.backdrop.classList.remove('hidden');
  }

  public hide(): void {
    this.backdrop.classList.add('hidden');
    this.onConfirmAction = null;
  }

  public isOpen(): boolean {
    return !this.backdrop.classList.contains('hidden');
  }
}
