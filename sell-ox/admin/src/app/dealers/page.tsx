import { Suspense } from 'react';
import { DealerList } from './_components/DealerList';
import { Loading } from './_components/Feedback';
import './dealers.css';

export default function DealersPage() {
  return (
    <Suspense fallback={<Loading />}>
      <DealerList />
    </Suspense>
  );
}
