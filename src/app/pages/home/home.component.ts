import { Component } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';

/** Pagina iniziale pubblica: presenta l'Academy a chi non ha ancora fatto l'accesso. */
@Component({
  selector: 'app-home',
  imports: [RouterLink, DatePipe],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
})
export class HomeComponent {
  private readonly oggi = new Date();

  /** Data a partire da oggi, così le scadenze di esempio restano coerenti con il loro stato. */
  protected traGiorni(giorni: number) {
    return new Date(this.oggi.getFullYear(), this.oggi.getMonth(), this.oggi.getDate() + giorni);
  }
}
