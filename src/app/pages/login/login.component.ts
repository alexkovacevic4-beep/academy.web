import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { AuthService, authErrorMessage } from '../../services/auth.service';
import { PasswordToggleComponent } from '../../components/password-toggle/password-toggle.component';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterModule, PasswordToggleComponent],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent implements OnInit {
  protected fb = inject(FormBuilder);
  protected authSrv = inject(AuthService);
  private destroyRef = inject(DestroyRef);
  private router = inject(Router);
  private activatedRoute = inject(ActivatedRoute);

  loginForm = this.fb.nonNullable.group({
    email: ['', { validators: [Validators.required, Validators.email] }],
    password: ['', { validators: [Validators.required] }]
  });

  errorMessage = signal<string | null>(null);
  infoMessage = signal<string | null>(null);
  loading = signal(false);
  mostraPassword = signal(false);

  ngOnInit() {
    const params = this.activatedRoute.snapshot.queryParams;
    if (params['sessione'] === 'scaduta') {
      this.infoMessage.set('La sessione è scaduta: accedi di nuovo per continuare.');
    }
    // arrivo dalla registrazione: messaggio di conferma ed email già compilata
    if (params['registrato']) {
      this.infoMessage.set('Account creato: ora puoi accedere con la tua email e la password scelta.');
    }
    const email = params['email'];
    if (email) {
      this.loginForm.patchValue({ email });
    }

    this.loginForm.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.errorMessage.set(null);
      });
  }

  login() {
    if (this.loginForm.invalid || this.loading()) {
      return;
    }
    const { email, password } = this.loginForm.getRawValue();
    this.loading.set(true);
    this.infoMessage.set(null);

    this.authSrv.login(email, password).subscribe({
      next: () => {
        this.loading.set(false);
        // dopo il login si torna alla pagina richiesta, altrimenti alla dashboard
        const dest = this.activatedRoute.snapshot.queryParams['dest'] || '/dashboard';
        this.router.navigateByUrl(dest);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.errorMessage.set(authErrorMessage(err));
      }
    });
  }
}
