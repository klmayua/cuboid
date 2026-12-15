import { CuboidShell } from '@/components/os/CuboidShell';

export default function AppWorkspaceLayout({ children }: { children: React.ReactNode }) {
  return <CuboidShell>{children}</CuboidShell>;
}
