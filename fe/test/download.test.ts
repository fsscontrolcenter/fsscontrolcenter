import assert from 'node:assert/strict'
import test from 'node:test'
import { downloadBlob } from '../src/services/download.ts'

test('download keeps its blob URL alive until deferred revocation', () => {
  const events: string[] = []
  let revokeLater: (() => void) | undefined
  let revokeDelay = 0
  const anchor = {
    href: '',
    download: '',
    click: () => events.push(`click:${anchor.download}`),
    remove: () => events.push('remove'),
  }
  const previousDocument = Object.getOwnPropertyDescriptor(globalThis, 'document')
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, 'window')
  const previousCreate = Object.getOwnPropertyDescriptor(URL, 'createObjectURL')
  const previousRevoke = Object.getOwnPropertyDescriptor(URL, 'revokeObjectURL')

  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: {
      createElement: () => anchor,
      body: { appendChild: () => events.push('append') },
    },
  })
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      setTimeout: (callback: () => void, delay: number) => {
        revokeLater = callback
        revokeDelay = delay
        return 1
      },
    },
  })
  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    value: () => 'blob:test',
  })
  Object.defineProperty(URL, 'revokeObjectURL', {
    configurable: true,
    value: (url: string) => events.push(`revoke:${url}`),
  })

  try {
    downloadBlob(new Blob(['payload']), 'output.xlsx')

    assert.deepEqual(events, ['append', 'click:output.xlsx', 'remove'])
    assert.equal(revokeDelay, 30_000)
    revokeLater?.()
    assert.deepEqual(events, ['append', 'click:output.xlsx', 'remove', 'revoke:blob:test'])
  } finally {
    if (previousDocument) Object.defineProperty(globalThis, 'document', previousDocument)
    else Reflect.deleteProperty(globalThis, 'document')
    if (previousWindow) Object.defineProperty(globalThis, 'window', previousWindow)
    else Reflect.deleteProperty(globalThis, 'window')
    if (previousCreate) Object.defineProperty(URL, 'createObjectURL', previousCreate)
    else Reflect.deleteProperty(URL, 'createObjectURL')
    if (previousRevoke) Object.defineProperty(URL, 'revokeObjectURL', previousRevoke)
    else Reflect.deleteProperty(URL, 'revokeObjectURL')
  }
})
