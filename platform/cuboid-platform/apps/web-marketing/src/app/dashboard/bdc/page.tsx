import { redirect } from 'next/navigation';

export default function LegacyBdcRedirect() {
  redirect('/app/bdc');
}
