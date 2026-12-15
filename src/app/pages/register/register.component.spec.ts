import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';

import { RegisterComponent } from './register.component';

describe('RegisterComponent', () => {
  let component: RegisterComponent;
  let fixture: ComponentFixture<RegisterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RegisterComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(RegisterComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should reject a weak password', () => {
    component.registerForm.controls.password.setValue('password');
    expect(component.registerForm.controls.password.valid).toBe(false);
    component.registerForm.controls.password.setValue('Password1!');
    expect(component.registerForm.controls.password.valid).toBe(true);
  });

  it('dopo la registrazione porta al login con l\'email compilata', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    component.registerForm.setValue({
      nome: 'Giulia', cognome: 'Verdi', email: 'giulia@example.com',
      password: 'Password1!', confirmPassword: 'Password1!',
    });
    component.register();

    const req = TestBed.inject(HttpTestingController).expectOne({ method: 'POST', url: '/api/register' });
    expect(req.request.body).toEqual({ nome: 'Giulia', cognome: 'Verdi', email: 'giulia@example.com', password: 'Password1!' });
    req.flush({ id: 9, nome: 'Giulia', cognome: 'Verdi', email: 'giulia@example.com', ruolo: 'Utente' }, { status: 201, statusText: 'Created' });

    expect(navigate).toHaveBeenCalledWith(['/login'], { queryParams: { email: 'giulia@example.com', registrato: 1 } });
  });
});
