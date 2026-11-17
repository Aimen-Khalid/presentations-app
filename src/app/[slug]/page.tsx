import { notFound } from 'next/navigation';
import PresentationShell from '../components/PresentationShell';
import { presentations } from '../data';

export function generateStaticParams() {
  return presentations.map(p => ({ slug: p.slug }));
}

export default async function PresentationPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const presentation = presentations.find(p => p.slug === slug);
  if (!presentation) notFound();
  return <PresentationShell presentation={presentation} />;
}
