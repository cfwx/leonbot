import { redirect } from 'next/navigation';

export default function DashIndexPage() {
  redirect('/dash/servers');
}
