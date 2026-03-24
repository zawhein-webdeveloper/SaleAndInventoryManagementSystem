import { Head } from '@inertiajs/react';
import AuthLayout from '@/layouts/AuthLayout';
import { LoginForm } from '@/components/login-form';

interface LoginProps {
  // Add any props from Laravel
}

export default function Login(props: LoginProps) {
  return (
    <AuthLayout>
      <Head title="Login" />
      <LoginForm />
    </AuthLayout>
  );
}

