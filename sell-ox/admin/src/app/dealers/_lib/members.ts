import type { DealerPortalMeDto, DealerTeamMemberDto } from '@sellox/contracts';

export interface Option {
  readonly value: string;
  readonly label: string;
}

/** The caller first, then the active team. A member who left stays while they are the filter. */
export function memberOptions(
  team: readonly DealerTeamMemberDto[],
  me: DealerPortalMeDto | null,
  chosen?: string | null,
): readonly Option[] {
  const rank = (member: DealerTeamMemberDto) => (member.id === me?.memberId ? 0 : 1);
  return team
    .filter((member) => member.active || member.id === chosen)
    .sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name))
    .map((member) => ({
      value: member.id,
      label: rank(member) === 0 ? `Me (${member.name})` : member.name,
    }));
}
