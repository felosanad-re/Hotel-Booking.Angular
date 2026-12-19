import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./Layouts/auth-layout/auth-layout.component').then(
        (c) => c.AuthLayoutComponent,
      ),
    children: [
      {
        path: 'login',
        loadComponent: () =>
          import('./Pages/Auth/login/login.component').then(
            (c) => c.LoginComponent,
          ),
      },
      {
        path: 'register',
        loadComponent: () =>
          import('./Pages/Auth/register/register.component').then(
            (c) => c.RegisterComponent,
          ),
      },
      // {
      //   path: 'forget-password',
      // },
      // {
      //   path: 'check-otp',
      // },
      // {
      //   path: 'reset-password',
      // },
    ],
  },
];
