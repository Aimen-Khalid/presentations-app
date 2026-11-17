import DashboardShell from './DashboardShell';
import './dashboard.css';

export const metadata = {
  title: 'Deck builder',
  description: 'Build and edit presentations without writing any code.',
};

export default function DashboardPage() {
  return <DashboardShell />;
}
