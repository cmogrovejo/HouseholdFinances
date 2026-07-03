import { redirect } from 'next/navigation';

interface PageProps {
  params: Promise<{ year: string }>;
}

export default async function ExecutionYearPage({ params }: PageProps) {
  const { year } = await params;
  const currentMonth = new Date().getMonth() + 1;
  redirect(`/execution/${year}/${currentMonth}`);
}
