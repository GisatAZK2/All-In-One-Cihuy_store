import { redirect } from 'next/navigation';

export default function BackendAdminHomePage() {
  redirect('/admin-login');
}

