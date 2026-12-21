import { useState } from 'react';
import { ctx, forbid, mountPage } from '../../ui-page/harness';
import { TaskListPane } from '../../../src/renderer/features/scheduler/components/TaskListPane';
import { scheduleItemKey, type ScopedSchedule } from '../../../src/renderer/features/scheduler/lib/schedulerTransport';
import type { StatusFilter } from '../../../src/renderer/features/scheduler/lib/statusFilter';

const now = Date.now();
const minute = 60_000;

function item(status: ScopedSchedule['schedule']['status'], name: string, minutesAgo: number): ScopedSchedule {
  const timestamp = now - minutesAgo * minute;
  return {
    key: scheduleItemKey(null, status), deviceId: null, deviceName: null, deviceOnline: true,
    schedule: {
      id: status, name, status, source: 'user', workspaceKind: 'dialogue', prompt: '',
      kind: 'cron', cronExpr: '0 9 * * *', timezone: 'Asia/Shanghai', recurring: true,
      manual: false, agentKind: 'codex', useWorktree: false, notify: { desktop: false, feishu: false },
      createdAt: now - 60 * minute, updatedAt: timestamp,
      lastFiredAt: ctx.case === 'default' ? timestamp : undefined,
      expireAt: status === 'expired' ? now - minute : undefined,
      nextFireAt: status === 'active' ? now + 30 * minute : undefined,
    },
  };
}

const items = [item('active', '每日简报', 8), item('paused', '每周回顾', 5), item('expired', '活动提醒', 2)];

function ScheduleList() {
  const [filter, setFilter] = useState<StatusFilter>('all');
  return (
    <div className="flex h-screen bg-surface">
      <TaskListPane
        items={items.filter(({ schedule }) => filter === 'all' || schedule.status === filter)}
        statusFilter={filter} onStatusFilterChange={setFilter}
        selectedKey={null} unreadRunCounts={new Map()} runtimeSnapshotsByDevice={new Map()}
        searchQuery="" onSearchQueryChange={forbid('search')} onSelect={forbid('select')}
        onTogglePause={forbid('pause')} onDelete={forbid('delete')}
        onOpenProjectConfig={forbid('open')} onReloadProject={forbid('reload')}
        onCreateProjectSchedule={forbid('create')} width={ctx.viewport.width}
        onResizeStart={forbid('resize')} onResizeReset={forbid('reset')}
      />
    </div>
  );
}

void mountPage({ render: () => <ScheduleList /> });
