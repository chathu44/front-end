import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { UserService } from '../services/api/user/user.service';
import { RegisterRepresentation } from '../services/api/module/login-representation';
import { ToastService } from '../services/toast.service';

@Component({
  selector: 'app-register',
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.scss'],
})
export class RegisterComponent {
  registerObj: RegisterRepresentation = {
    firstName: '',
    lastName: '',
    login: '',
    password: '',
  };
  error = '';
  loading = false;
  showPassword = false;
  passwordConfirm = '';

  constructor(
    private userService: UserService,
    private router: Router,
    private toast: ToastService,
  ) {}

  register(): void {
    this.error = '';
    const { firstName, lastName, login, password } = this.registerObj;
    const cleanFirstName = String(firstName || '').trim();
    const cleanLastName = String(lastName || '').trim();
    const cleanLogin = String(login || '').trim();
    const loginPattern = /^[A-Za-z0-9._-]{3,50}$/;

    if (!cleanFirstName || !cleanLastName || !cleanLogin || !password) {
      this.error = 'All fields are required.';
      return;
    }
    if (
      !/^[\p{L}\p{M}][\p{L}\p{M}\s.'’\-]{1,79}$/u.test(cleanFirstName) ||
      !/^[\p{L}\p{M}][\p{L}\p{M}\s.'’\-]{1,79}$/u.test(cleanLastName)
    ) {
      this.error =
        'Names must be 2-80 characters and contain letters, spaces, apostrophes or hyphens.';
      return;
    }
    if (!loginPattern.test(cleanLogin)) {
      this.error =
        'Login must be 3-50 characters and use letters, numbers, dots, underscores or hyphens.';
      return;
    }
    if (password !== this.passwordConfirm) {
      this.error = 'Password confirmation does not match.';
      return;
    }
    if (
      password.length < 8 ||
      password.length > 72 ||
      !/[A-Z]/.test(password) ||
      !/[a-z]/.test(password) ||
      !/[0-9]/.test(password)
    ) {
      this.error =
        'Password must be 8-72 characters and include uppercase, lowercase and a number.';
      return;
    }

    this.registerObj.firstName = cleanFirstName;
    this.registerObj.lastName = cleanLastName;
    this.registerObj.login = cleanLogin;
    this.loading = true;
    this.userService.register(this.registerObj).subscribe({
      next: () => {
        this.passwordConfirm = '';
        this.toast.success(
          'Registration request submitted. An administrator must assign your access group before you can sign in.',
        );
        this.router.navigate(['/login']);
      },
      error: (err) => {
        this.loading = false;
        this.error = err.error?.message || 'Registration failed';
        this.toast.error(this.error);
      },
      complete: () => {
        this.loading = false;
      },
    });
  }
}
