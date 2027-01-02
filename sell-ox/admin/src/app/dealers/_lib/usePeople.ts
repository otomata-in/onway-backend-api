import { useCallback } from 'react';
import type { DealersApi } from '../../../lib/dealersApi';
import { useLoad } from './useLoad';

/** The signed-in person and the team, for the "Assigned to" choices. */
export function usePeople(api: DealersApi) {
  const { data } = useLoad(
    useCallback(async () => {
      const [me, team] = await Promise.all([api.me(), api.team()]);
      return { me, team };
    }, [api]),
  );
  return { me: data?.me ?? null, team: data?.team ?? [] };
}
