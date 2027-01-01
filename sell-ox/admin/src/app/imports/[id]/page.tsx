import { ImportDetailClient } from '../_components/ImportDetailClient';

export default async function ListingImportDetailPage({
  params,
}: {
  readonly params: Promise<{ readonly id: string }>;
}) {
  const { id } = await params;
  return <ImportDetailClient key={id} batchId={id} />;
}
