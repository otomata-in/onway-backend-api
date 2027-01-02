'use client';

import type { DealerTeamMemberDto } from '@sellox/contracts';
import { useCallback, useState } from 'react';
import { formatPhone } from '../_lib/phone';
import { useDealersApi } from '../_lib/useDealersApi';
import { useLoad } from '../_lib/useLoad';
import { AddMember } from './AddMember';
import { ConfirmDialog } from './ConfirmDialog';
import { LoadError, Loading, SuccessNote } from './Feedback';
import { RenameDialog } from './RenameDialog';

type TeamDialog = { readonly kind: 'rename' | 'remove' | 'restore'; readonly member: DealerTeamMemberDto };

export function TeamPage() {
  const api = useDealersApi();
  const { data, error, reload, setData } = useLoad(
    useCallback(async () => {
      const [me, team] = await Promise.all([api.me(), api.team()]);
      return { me, team };
    }, [api]),
  );
  const [dialog, setDialog] = useState<TeamDialog | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  if (!data) {
    return (
      <div className="dl-stack dl-narrow">
        <h1>Team</h1>
        {error ? <LoadError error={error} onRetry={reload} /> : <Loading />}
      </div>
    );
  }

  const { me, team } = data;
  const show = (saved: DealerTeamMemberDto, text: string) => {
    const known = team.some((member) => member.id === saved.id);
    setData({
      me,
      team: known
        ? team.map((member) => (member.id === saved.id ? saved : member))
        : [...team, saved],
    });
    setMessage(text);
  };
  const setActive = async (member: DealerTeamMemberDto, active: boolean) =>
    show(
      await api.updateTeamMember(member.id, { active }),
      active ? `${member.name} has access again` : `${member.name} no longer has access`,
    );
  const ordered = [...team].sort(
    (a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name),
  );

  return (
    <div className="dl-stack dl-narrow">
      <header>
        <h1>Team</h1>
        <p className="dl-muted">Each person signs in with their own mobile number.</p>
      </header>
      {me.canManageTeam ? (
        <AddMember
          onAdd={async (body) => {
            const added = await api.addTeamMember(body);
            show(added, `${added.name} can sign in now`);
          }}
        />
      ) : null}
      {message ? <SuccessNote>{message}</SuccessNote> : null}
      <section className="dl-card" aria-label="People with access">
        {ordered.length === 0 ? (
          <p className="dl-muted">Nobody has been added yet.</p>
        ) : (
          <ul className="dl-files">
            {ordered.map((member) => (
              <li key={member.id} data-inactive={!member.active}>
                <div className="dl-file-text">
                  <span>
                    {member.name}
                    {member.id === me.memberId ? ' (you)' : ''}
                  </span>
                  <small>
                    {[member.phone ? formatPhone(member.phone) : null, member.active ? null : 'No access']
                      .filter(Boolean)
                      .join(' · ')}
                  </small>
                </div>
                {me.canManageTeam ? (
                  <div className="dl-button-row">
                    <button
                      type="button"
                      className="dl-button"
                      aria-label={`Rename ${member.name}`}
                      onClick={() => setDialog({ kind: 'rename', member })}
                    >
                      Rename
                    </button>
                    <button
                      type="button"
                      className="dl-button dl-quiet"
                      onClick={() =>
                        setDialog({ kind: member.active ? 'remove' : 'restore', member })
                      }
                      aria-label={`${member.active ? 'Remove access for' : 'Give access back to'} ${member.name}`}
                    >
                      {member.active ? 'Remove access' : 'Give access back'}
                    </button>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      {dialog?.kind === 'rename' ? (
        <RenameDialog
          member={dialog.member}
          onRename={async (name) =>
            show(await api.updateTeamMember(dialog.member.id, { name }), `Renamed to ${name}`)
          }
          onClose={() => setDialog(null)}
        />
      ) : dialog ? (
        <ConfirmDialog
          title={dialog.kind === 'remove' ? 'Remove access?' : 'Give access back?'}
          text={
            dialog.kind === 'remove'
              ? `${dialog.member.name} will not be able to open this portal. Their past work stays.`
              : `${dialog.member.name} will be able to sign in again.`
          }
          action={dialog.kind === 'remove' ? 'Remove access' : 'Give access back'}
          danger={dialog.kind === 'remove'}
          onConfirm={() => setActive(dialog.member, dialog.kind === 'restore')}
          onClose={() => setDialog(null)}
        />
      ) : null}
    </div>
  );
}
