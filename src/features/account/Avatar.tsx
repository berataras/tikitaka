import { useState } from 'react';
import { clsx } from 'clsx';
import type { IAccountUser } from '../../../shared/account.types';

export function Avatar({ user, className }: { user: IAccountUser; className?: string }) {
  const [broken, setBroken] = useState(false);
  const letter = (user.username || user.name || user.email).charAt(0).toUpperCase();

  return (
    <span className={clsx('avatar', className)} aria-hidden="true">
      {user.image && !broken
        ? <img src={user.image} alt="" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
        : letter}
    </span>
  );
}
