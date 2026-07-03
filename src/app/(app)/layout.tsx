import { NavBar } from '@/components/NavBar';
import { Toaster } from '@/components/ui/sonner';

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <NavBar />
      <main className="container mx-auto px-4 py-8">{children}</main>
      <Toaster />
    </>
  );
}
