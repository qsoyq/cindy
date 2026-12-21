import assert from 'node:assert/strict';

export default {
  name: 'scheduler-list', entry: './list-fixture.tsx', viewport: { width: 340, height: 320 },
  real: 'TaskListPane, TaskListCell, dialogue grouping, status tabs and row ordering',
  notCovered: 'Synthetic local schedules and filter inputs. No scheduler, persistence or project aliases.',
  stubs: {
    'src/renderer/features/scheduler/hooks/useProjectLabel': 'export const useProjectLabel = () => dir => dir;',
  },
  cases: {
    default: { about: '已到期项最近运行，暂停项比活跃项运行更晚' },
    'never-run': { about: '均未运行，已到期项最近更新' },
  },
  async check(page, ui) {
    const order = () => page.locator('[data-schedule-key]').evaluateAll(
      rows => rows.map(row => row.dataset.scheduleKey),
    );
    const initial = await order();
    for (const status of ['active', 'paused', 'all']) {
      const name = await ui.t(`scheduler.list.status.${status}`);
      await page.getByRole('tab', { name, exact: true }).click();
      assert.deepEqual(await order(), status === 'all' ? initial : [`local:${status}`]);
    }
    assert.deepEqual(initial, ['local:paused', 'local:active', 'local:expired']);
  },
};
