import React, { useEffect, useRef, useState } from 'react';
import sponIconUrl from '../../../spon/spon.svg';
import type {
  AccountPublic,
  EmailMessage,
  MonitorStatus,
} from '../../shared/types';
import {
  AlertCircleIcon,
  ArrowUpDownIcon,
  ChevronRightIcon,
  DragHandleIcon,
  EditIcon,
  FolderIcon,
  InboxIcon,
  KkachiLogoIcon,
  PlusIcon,
  RefreshIcon,
  SettingsIcon,
  TrashIcon,
  VolumeOffIcon,
  VolumeOnIcon,
} from './Icons';

interface SidebarProps {
  accounts: AccountPublic[];
  emails: EmailMessage[];
  selectedAccountId: string | 'all';
  selectedFolderPath: string;
  monitorStatus: MonitorStatus;
  soundEnabled: boolean;
  onSelectAccount: (accountId: string | 'all', folderPath?: string) => void;
  onAddAccount: () => void;
  onEditAccount: (account: AccountPublic) => void;
  onDeleteAccount: (account: AccountPublic) => void;
  onReorderAccounts: (accountIds: string[]) => void;
  onCheckNow: () => void;
  onToggleSound: () => void;
  onOpenSettings: () => void;
  onOpenSponsor: () => void;
  updateVersion?: string | null;
  onOpenUpdate?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  accounts,
  emails,
  selectedAccountId,
  selectedFolderPath,
  monitorStatus,
  soundEnabled,
  onSelectAccount,
  onAddAccount,
  onEditAccount,
  onDeleteAccount,
  onReorderAccounts,
  onCheckNow,
  onToggleSound,
  onOpenSettings,
  onOpenSponsor,
  updateVersion,
  onOpenUpdate,
}) => {
  const [reorderMode, setReorderMode] = useState(false);
  const [expandedAccountIds, setExpandedAccountIds] = useState<Set<string>>(() => new Set());
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const dropIndexRef = useRef<number | null>(null);
  const rowRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  useEffect(() => {
    if (accounts.length < 2 && reorderMode) {
      setReorderMode(false);
    }
  }, [accounts.length, reorderMode]);

  useEffect(() => {
    if (!draggingId) return undefined;

    const fromIdx = accounts.findIndex((acc) => acc.id === draggingId);
    if (fromIdx < 0) return undefined;

    const handlePointerMove = (e: PointerEvent) => {
      let targetSlot = 0;
      for (const acc of accounts) {
        const el = rowRefs.current.get(acc.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (e.clientY > rect.top + rect.height / 2) {
          targetSlot += 1;
        }
      }

      const nextDropIndex =
        targetSlot === fromIdx || targetSlot === fromIdx + 1 ? null : targetSlot;

      if (nextDropIndex !== dropIndexRef.current) {
        dropIndexRef.current = nextDropIndex;
        setDropIndex(nextDropIndex);
      }
    };

    const finishDrag = () => {
      const targetSlot = dropIndexRef.current;
      setDraggingId(null);
      setDropIndex(null);
      dropIndexRef.current = null;

      if (targetSlot === null) return;

      const ids = accounts.map((acc) => acc.id);
      ids.splice(fromIdx, 1);
      const insertAt = targetSlot > fromIdx ? targetSlot - 1 : targetSlot;
      ids.splice(insertAt, 0, draggingId);
      onReorderAccounts(ids);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('pointercancel', finishDrag);
    };
  }, [accounts, draggingId, onReorderAccounts]);

  const totalUnread = emails.filter(
    (e) => !e.isRead && (!e.folderPath || e.folderPath === 'INBOX')
  ).length;

  const getUnreadForAccount = (accountId: string) =>
    emails.filter(
      (e) =>
        e.accountId === accountId &&
        !e.isRead &&
        (!e.folderPath || e.folderPath === 'INBOX')
    ).length;

  const toggleExpandAccount = (accountId: string) => {
    setExpandedAccountIds((prev) => {
      const next = new Set(prev);
      if (next.has(accountId)) {
        next.delete(accountId);
      } else {
        next.add(accountId);
      }
      return next;
    });
  };

  const statusText = monitorStatus.isChecking
    ? `순차 확인 (${monitorStatus.currentIndex}/${monitorStatus.totalAccounts}): ${monitorStatus.currentAccountName}`
    : accounts.length === 0
      ? '등록된 계정이 없습니다'
      : monitorStatus.lastCycleCompletedAt
        ? `최근 확인 ${new Date(monitorStatus.lastCycleCompletedAt).toLocaleTimeString('ko-KR', {
            hour: '2-digit',
            minute: '2-digit',
          })}`
        : '모니터링 대기 중';

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="brand">
          <KkachiLogoIcon size={30} />
          <div className="brand-title">
            <span className="brand-name">까치</span>
            <span className="brand-sub">Kkachi Mail</span>
          </div>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="icon-btn"
            title={soundEnabled ? '알림음 켜짐 (클릭하여 끄기)' : '알림음 꺼짐 (클릭하여 켜기)'}
            onClick={onToggleSound}
          >
            {soundEnabled ? <VolumeOnIcon size={16} /> : <VolumeOffIcon size={16} />}
          </button>
          <button
            type="button"
            className={`icon-btn ${monitorStatus.isChecking ? 'spinning' : ''}`}
            title="지금 모든 계정 순차 확인"
            onClick={onCheckNow}
            disabled={monitorStatus.isChecking}
          >
            <RefreshIcon size={16} />
          </button>
          <button
            type="button"
            className="icon-btn"
            title="환경설정"
            onClick={onOpenSettings}
          >
            <SettingsIcon size={16} />
          </button>
        </div>
      </div>

      <nav className={`sidebar-nav ${draggingId ? 'is-dragging' : ''}`}>
        <button
          type="button"
          className={`nav-item ${selectedAccountId === 'all' ? 'active' : ''}`}
          onClick={() => onSelectAccount('all')}
        >
          <div className="nav-item-main">
            <InboxIcon size={17} />
            <div className="nav-item-text">
              <span className="nav-item-title">전체 받은편지함</span>
            </div>
          </div>
          {totalUnread > 0 && <span className="unread-pill">{totalUnread}</span>}
        </button>

        <div className="status-bar sidebar-status-inline" title={statusText}>
          <span
            className={`account-dot ${monitorStatus.isChecking ? 'checking' : ''}`}
            style={{
              backgroundColor: monitorStatus.isChecking ? 'var(--accent)' : 'var(--success)',
            }}
          />
          <span className="status-bar-text">{statusText}</span>
        </div>

        <div className="nav-section-header">
          <span>이메일 계정 ({accounts.length})</span>
          <div className="nav-section-actions">
            <button
              type="button"
              className={`mini-icon-btn ${reorderMode ? 'active' : ''}`}
              title={reorderMode ? '순서 변경 완료' : '이메일 계정 순서 변경'}
              disabled={accounts.length < 2}
              onClick={() => setReorderMode((prev) => !prev)}
            >
              <ArrowUpDownIcon size={14} />
            </button>
            <button
              type="button"
              className="mini-icon-btn"
              title="이메일 계정 추가"
              onClick={onAddAccount}
            >
              <PlusIcon size={14} />
            </button>
          </div>
        </div>

        {accounts.length === 0 ? (
          <div
            style={{
              padding: '12px 10px',
              fontSize: '12px',
              color: 'var(--text-muted)',
              lineHeight: 1.5,
            }}
          >
            2개 이상의 계정을 등록하면 순서대로 새 메일을 감시합니다.
          </div>
        ) : (
          accounts.map((acc, idx) => {
            const unread = getUnreadForAccount(acc.id);
            const isCurrentlyChecking =
              monitorStatus.isChecking && monitorStatus.currentAccountId === acc.id;
            const isDragging = draggingId === acc.id;
            const dropBefore = dropIndex === idx;
            const dropAfter = dropIndex === accounts.length && idx === accounts.length - 1;

            const hasFolders =
              !reorderMode && acc.protocol === 'imap' && Boolean(acc.folders && acc.folders.length > 0);
            const isExpanded = hasFolders && expandedAccountIds.has(acc.id);

            return (
              <React.Fragment key={acc.id}>
                <div
                  ref={(el) => {
                    if (el) {
                      rowRefs.current.set(acc.id, el);
                    } else {
                      rowRefs.current.delete(acc.id);
                    }
                  }}
                  className={`nav-item ${
                    selectedAccountId === acc.id && selectedFolderPath === 'INBOX'
                      ? 'active'
                      : ''
                  } ${isDragging ? 'dragging' : ''} ${dropBefore ? 'drop-before' : ''} ${
                    dropAfter ? 'drop-after' : ''
                  }`}
                  onClick={() => {
                    if (hasFolders) {
                      setExpandedAccountIds((prev) => {
                        if (prev.has(acc.id)) return prev;
                        const next = new Set(prev);
                        next.add(acc.id);
                        return next;
                      });
                    }
                    onSelectAccount(acc.id, 'INBOX');
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      if (hasFolders) {
                        setExpandedAccountIds((prev) => {
                          if (prev.has(acc.id)) return prev;
                          const next = new Set(prev);
                          next.add(acc.id);
                          return next;
                        });
                      }
                      onSelectAccount(acc.id, 'INBOX');
                    }
                  }}
                >
                  <div className="nav-item-main">
                    {reorderMode && (
                      <button
                        type="button"
                        className="account-drag-handle"
                        title="드래그하여 순서 변경"
                        aria-label={`${acc.name || acc.email} 순서 이동`}
                        onClick={(e) => e.stopPropagation()}
                        onPointerDown={(e) => {
                          if (e.button !== 0) return;
                          e.preventDefault();
                          e.stopPropagation();
                          dropIndexRef.current = null;
                          setDropIndex(null);
                          setDraggingId(acc.id);
                        }}
                      >
                        <DragHandleIcon size={14} />
                      </button>
                    )}
                    {hasFolders && (
                      <button
                        type="button"
                        className={`account-folder-toggle ${isExpanded ? 'expanded' : ''}`}
                        title={isExpanded ? '분류함 접기' : '분류함 펼치기'}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleExpandAccount(acc.id);
                        }}
                      >
                        <ChevronRightIcon size={12} />
                      </button>
                    )}
                  <span
                    className={`account-dot ${isCurrentlyChecking ? 'checking' : ''}`}
                    style={{
                      backgroundColor: acc.enabled ? acc.color : 'var(--text-muted)',
                      opacity: acc.enabled ? 1 : 0.45,
                    }}
                  />
                  <div className="nav-item-text">
                    <span className="nav-item-title">{acc.name || acc.email}</span>
                    <span className="nav-item-sub">
                      <span className="proto-tag">{acc.protocol}</span>
                      <span
                        style={{
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {acc.email}
                      </span>
                    </span>
                  </div>
                </div>

                {acc.lastError && (
                  <span className="error-dot" title={acc.lastError}>
                    <AlertCircleIcon size={14} />
                  </span>
                )}

                {unread > 0 && (
                  <span
                    className={`unread-pill ${reorderMode ? '' : 'hide-on-hover'}`}
                  >
                    {unread}
                  </span>
                )}

                {!reorderMode && (
                  <div className="account-row-actions">
                    <button
                      type="button"
                      className="mini-icon-btn"
                      title="계정 편집"
                      onClick={(e) => {
                        e.stopPropagation();
                        onEditAccount(acc);
                      }}
                    >
                      <EditIcon size={13} />
                    </button>
                    <button
                      type="button"
                      className="mini-icon-btn danger"
                      title="계정 삭제"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteAccount(acc);
                      }}
                    >
                      <TrashIcon size={13} />
                    </button>
                  </div>
                )}
              </div>
              {isExpanded && acc.folders && (
                <div className="account-folder-list">
                  {acc.folders.map((folder) => {
                    const isFolderActive =
                      selectedAccountId === acc.id && selectedFolderPath === folder.path;
                    const FolderBadgeIcon =
                      folder.specialUse === '\\Inbox' || folder.path === 'INBOX'
                        ? InboxIcon
                        : folder.specialUse === '\\Trash'
                          ? TrashIcon
                          : FolderIcon;
                    return (
                      <button
                        key={folder.path}
                        type="button"
                        className={`account-folder-item ${isFolderActive ? 'active' : ''}`}
                        onClick={() => onSelectAccount(acc.id, folder.path)}
                      >
                        <FolderBadgeIcon size={13} />
                        <span className="account-folder-name">{folder.name}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </React.Fragment>
            );
          })
        )}
      </nav>

      <div className="sidebar-footer">
        {updateVersion && onOpenUpdate && (
          <button
            type="button"
            className="update-pill-btn"
            title={`새 버전 v${updateVersion} 업데이트 내역 보기`}
            onClick={onOpenUpdate}
          >
            새 업데이트 v{updateVersion}
          </button>
        )}

        <div className="sponsor-row">
          <button
            type="button"
            className="sponsor-btn"
            title="개발자 후원하기"
            aria-label="개발자 후원하기"
            onClick={onOpenSponsor}
          >
            <img
              src={sponIconUrl}
              alt="개발자 후원하기"
              className="sponsor-icon-img"
              draggable={false}
            />
          </button>
        </div>

        <div className="sidebar-footer-btns">
          <button
            type="button"
            className="btn btn-primary"
            style={{ flex: 1 }}
            onClick={onAddAccount}
          >
            <PlusIcon size={15} />
            계정 추가
          </button>
        </div>
      </div>
    </aside>
  );
};
