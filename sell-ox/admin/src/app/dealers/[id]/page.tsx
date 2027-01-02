import { DealerView } from '../_components/DealerView';
import '../dealers.css';

export default async function DealerPage({
  params,
}: {
  readonly params: Promise<{ readonly id: string }>;
}) {
  const { id } = await params;
  return <DealerView id={id} />;
}
