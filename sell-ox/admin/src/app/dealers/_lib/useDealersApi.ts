import { useMemo } from 'react';
import { createDealersApi, type DealersApi } from '../../../lib/dealersApi';
import { useOperatorSession } from '../../../lib/useOperatorSession';

export function useDealersApi(): DealersApi {
  const { client } = useOperatorSession();
  return useMemo(() => createDealersApi(client), [client]);
}
