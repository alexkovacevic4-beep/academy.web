import { Directive, effect, inject, input, TemplateRef, ViewContainerRef } from '@angular/core';
import { AuthService } from '../services/auth.service';

/**
 * Mostra il template solo al referente academy (ruolo Admin).
 *
 *   <li *appIfAdmin>...</li>                         solo per gli Admin
 *   <li *appIfAdmin="false">...</li>                 solo per chi NON è Admin
 *   <li *appIfAdmin="true; else altro">...</li>     con template alternativo
 *
 * Si aggiorna da solo a login e logout. Nasconde solo l'interfaccia:
 * le rotte vanno comunque protette con adminGuard e le API dal backend.
 */
@Directive({
  selector: '[appIfAdmin]',
})
export class IfAdminDirective {
  private authSrv = inject(AuthService);
  private templateRef = inject(TemplateRef<unknown>);
  private viewContainer = inject(ViewContainerRef);

  // *appIfAdmin senza valore lega la stringa vuota, che qui vale true
  expected = input(true, {
    alias: 'appIfAdmin',
    transform: (value: boolean | '') => value === '' || value,
  });

  // *appIfAdmin="true; else altro" -> binding su appIfAdminElse
  elseTemplate = input<TemplateRef<unknown> | null>(null, { alias: 'appIfAdminElse' });

  // template mostrato ora, per non ricreare la view inutilmente
  private currentTemplate: TemplateRef<unknown> | null = null;

  constructor() {
    effect(() => {
      const matches = this.authSrv.isAdmin() === this.expected();
      this.updateView(matches ? this.templateRef : this.elseTemplate());
    });
  }

  private updateView(template: TemplateRef<unknown> | null) {
    if (template === this.currentTemplate) return;

    this.viewContainer.clear();
    this.currentTemplate = template;

    if (template) {
      this.viewContainer.createEmbeddedView(template);
    }
  }
}
