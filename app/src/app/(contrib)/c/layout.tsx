import { CShell } from '@/contrib/CShell';

export default function CLayout({ children }: { children: React.ReactNode }) {
  return <CShell>{children}</CShell>;
}
