import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DipendentePickerComponent } from './dipendente-picker.component';
import { User } from '../../../services/auth.service';

const UTENTI: User[] = [
  { id: 10, nome: 'Mario', cognome: 'Rossi', email: 'mario.rossi@example.com', ruolo: 'Utente' },
  { id: 11, nome: 'Anna', cognome: 'Bianchi', email: 'anna@example.com', ruolo: 'Utente' },
  { id: 12, nome: 'Nicolò', cognome: 'Rossetti', email: 'nico@example.com', ruolo: 'Admin' },
];

@Component({
  imports: [DipendentePickerComponent],
  template: `<app-dipendente-picker [utenti]="utenti" [(value)]="scelto" />`,
})
class HostComponent {
  utenti = UTENTI;
  scelto = signal<number | null>(null);
}

const attendi = (ms: number) => new Promise(r => setTimeout(r, ms));

describe('DipendentePickerComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let input: HTMLInputElement;

  const scrivi = async (testo: string) => {
    input.value = testo;
    input.dispatchEvent(new Event('input'));
    await attendi(200); // debounce della ricerca
    fixture.detectChanges();
  };
  const suggerimenti = () =>
    [...document.querySelectorAll<HTMLButtonElement>('.dipendente-picker-popup button')].map(b => b.textContent!.trim());

  beforeEach(() => {
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    input = fixture.nativeElement.querySelector('input');
  });

  it('restringe i suggerimenti mentre si scrive, anche senza accenti e con più parole', async () => {
    await scrivi('ross');
    expect(suggerimenti().length).toBe(2);

    await scrivi('nicolo');
    expect(suggerimenti()).toEqual([expect.stringContaining('Rossetti Nicolò')]);

    await scrivi('mar ross');
    expect(suggerimenti()).toEqual([expect.stringContaining('Rossi Mario')]);
  });

  it('scegliendo un suggerimento imposta il valore e mostra il nome nel campo', async () => {
    await scrivi('anna');
    document.querySelector<HTMLButtonElement>('.dipendente-picker-popup button')!.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.componentInstance.scelto()).toBe(11);
    expect(input.value).toBe('Bianchi Anna');
  });

  it('svuotando il campo il valore torna null; un testo lasciato a metà non cambia la scelta', async () => {
    fixture.componentInstance.scelto.set(10);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(input.value).toBe('Rossi Mario');

    await scrivi('bian');
    input.dispatchEvent(new Event('blur'));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.componentInstance.scelto()).toBe(10);
    expect(input.value).toBe('Rossi Mario');

    await scrivi('');
    expect(fixture.componentInstance.scelto()).toBeNull();
  });

  it('si aggiorna quando il valore cambia da fuori', async () => {
    fixture.componentInstance.scelto.set(12);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(input.value).toBe('Rossetti Nicolò');

    fixture.componentInstance.scelto.set(null);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(input.value).toBe('');
  });
});
