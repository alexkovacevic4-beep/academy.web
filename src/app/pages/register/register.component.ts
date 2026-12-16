import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterModule } from '@angular/router';
import { AuthService, authErrorMessage, PASSWORD_PATTERN } from '../../services/auth.service';
import { PasswordToggleComponent } from '../../components/password-toggle/password-toggle.component';

const passwordsMatch = (group: AbstractControl): ValidationErrors | null => {
  const password = group.get('password')?.value;
  const confirm = group.get('confirmPassword')?.value;
  return password && confirm && password !== confirm ? { passwordMismatch: true } : null;
};

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterModule, PasswordToggleComponent],
  templateUrl: './register.component.html',
  styleUrl: './register.component.css',
})
export class RegisterComponent {
  private fb = inject(FormBuilder);
  private authSrv = inject(AuthService);
  private router = inject(Router);

  // stessi vincoli di RegisterDto nel backend
  registerForm = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.maxLength(100)]],
    cognome: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
    password: ['', [Validators.required, Validators.pattern(PASSWORD_PATTERN)]],
    confirmPassword: ['', [Validators.required]],
  }, { validators: passwordsMatch });

  errorMessage = signal<string | null>(null);
  loading = signal(false);
  mostraPassword = signal(false);
  mostraConferma = signal(false);

  isInvalid(name: keyof typeof this.registerForm.controls) {
    const control = this.registerForm.controls[name];
    return control.touched && control.invalid;
  }

  register() {
    if (this.registerForm.invalid || this.loading()) {
      this.registerForm.markAllAsTouched();
      return;
    }
    const { nome, cognome, email, password } = this.registerForm.getRawValue();
    this.loading.set(true);
    this.errorMessage.set(null);

    this.authSrv.register({ nome: nome.trim(), cognome: cognome.trim(), email, password }).subscribe({
      // account creato: si passa al login con l'email già compilata e un messaggio di conferma
      next: user => {
        this.loading.set(false);
        this.router.navigate(['/login'], { queryParams: { email: user.email, registrato: 1 } });
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.errorMessage.set(authErrorMessage(err));
      }
    });
  }
}
