import assert from 'node:assert/strict'
import test from 'node:test'

const historyKey = 'fss-control-center:task-history'

function loadTaskStatus(history: unknown[] = []) {
  const storage = new Map([[historyKey, JSON.stringify(history)]])
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      localStorage: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => storage.set(key, value),
      },
      setTimeout: () => 1,
    },
  })

  return import(new URL(
    `../src/services/taskStatus.ts?case=${Math.random()}`,
    import.meta.url,
  ).href)
}

test('new tasks keep persisted history IDs unique after reload', async () => {
  const oldTask = {
    id: 1,
    feature: 'Build Data FSS',
    stage: 'Selesai',
    status: 'completed',
    startedAt: 100,
    endedAt: 200,
    message: 'Selesai',
  }
  const taskStatus = await loadTaskStatus([oldTask])

  taskStatus.startAppTask('Update Schedule DATA', 'Memulai proses').complete()

  assert.deepEqual(
    taskStatus.getTaskHistorySnapshot().map((task) => task.id),
    [2, 1],
  )
})

test('preview history does not count as a completed FSS master build', async () => {
  const taskStatus = await loadTaskStatus()
  assert.notEqual(
    taskStatus.FSS_PREVIEW_TASK_FEATURE,
    taskStatus.FSS_BUILD_TASK_FEATURE,
  )
  const previewTask = {
    id: 1,
    feature: taskStatus.FSS_PREVIEW_TASK_FEATURE,
    stage: 'Preview selesai',
    status: 'completed',
    startedAt: 100,
    endedAt: 200,
  }
  const buildTask = {
    ...previewTask,
    id: 2,
    feature: taskStatus.FSS_BUILD_TASK_FEATURE,
    message: 'Master berhasil dibuat.',
  }

  assert.equal(taskStatus.getLastSuccessfulFssBuild([previewTask]), undefined)
  assert.equal(taskStatus.getLastSuccessfulFssBuild([previewTask, buildTask]), buildTask)
})

test('legacy preview history does not count as a completed FSS master build', async () => {
  const taskStatus = await loadTaskStatus()
  const legacyPreview = {
    id: 1,
    feature: taskStatus.FSS_BUILD_TASK_FEATURE,
    stage: 'Memvalidasi header file Firm dan Forecast...',
    status: 'completed',
    startedAt: 100,
    endedAt: 200,
    message: 'Validasi dan preview Build Data FSS selesai.',
  }
  const buildTask = {
    ...legacyPreview,
    id: 2,
    stage: 'Menggabungkan file Firm dan Forecast menjadi master...',
    message: 'Data FSS master berhasil dibuat dan dikirim ke unduhan.',
  }
  const legacyInvalidCheck = {
    ...legacyPreview,
    id: 3,
    message: 'Pemeriksaan selesai; ada file yang perlu diperbaiki.',
  }

  assert.equal(taskStatus.getLastSuccessfulFssBuild([legacyPreview]), undefined)
  assert.equal(taskStatus.getLastSuccessfulFssBuild([legacyInvalidCheck]), undefined)
  assert.equal(taskStatus.getLastSuccessfulFssBuild([legacyPreview, buildTask]), buildTask)
})
