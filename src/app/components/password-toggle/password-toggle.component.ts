import { Component, input, model } from '@angular/core';

/**
 * Bottone "mostra/nascondi password" da mettere in un input-group accanto al campo.
 *
 * <div class="input-group">
 *   <input [type]="mostra() ? 'text' : 'password'" ...>
 *   <button appPasswordToggle [(visible)]="mostra" controls="id-del-campo"></button>
 * </div>
 */
@Component({
  selector: 'button[appPasswordToggle]',
  host: {
    type: 'button',
    class: 'btn btn-outline-secondary password-toggle',
    '[attr.aria-label]': "visible() ? 'Nascondi password' : 'Mostra password'",
    '[attr.title]': "visible() ? 'Nascondi password' : 'Mostra password'",
    '[attr.aria-pressed]': 'visible()',
    '[attr.aria-controls]': 'controls() || null',
    '(click)': 'visible.set(!visible())',
  },
  template: `
    @if (visible()) {
      <!-- occhio barrato: la password è visibile, clic per nasconderla -->
      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
        <path d="M9.9 5.1A9.8 9.8 0 0 1 12 5c5 0 9 4.5 10 7-.4 1-1.2 2.3-2.4 3.5" />
        <path d="M6.6 6.6C4.3 8 2.7 10.2 2 12c1 2.5 5 7 10 7 1.9 0 3.6-.6 5.1-1.6" />
        <path d="M3 3l18 18" />
      </svg>
    } @else {
      <!-- occhio: la password è nascosta, clic per mostrarla -->
      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M2 12c1-2.5 5-7 10-7s9 4.5 10 7c-1 2.5-5 7-10 7S3 14.5 2 12z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    }
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding-inline: .75rem;
      color: var(--bs-secondary-color);
    }
    :host:hover,
    :host:focus-visible {
      color: var(--bs-primary);
    }
  `,
})
export class PasswordToggleComponent {
  /** true = password in chiaro */
  visible = model(false);
  /** id del campo controllato, per gli screen reader */
  controls = input<string>();
}
