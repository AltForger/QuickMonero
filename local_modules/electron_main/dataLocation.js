'use strict'
const fs = require('fs')
const path = require('path')
const crypto = require('crypto')

// Copy the encrypted application records; leave the original profile intact.
// Browser caches and native RPC caches are rebuilt at the destination.
function prepareDataLocation ({ localAppData, portableDirectory, io = fs }) {
  const target = path.join(localAppData, portableDirectory ? 'QuickMonero-Standalone' : 'QuickMonero')
  const legacy = portableDirectory && path.join(portableDirectory, 'QuickMonero-data')
  const recordNames = directory => io.readdirSync(directory).filter(name => name.endsWith('.mmdbdoc_v1')).sort()
  const marker = path.join(target, 'legacy-import.json')
  if (!legacy || !io.existsSync(legacy) || recordNames(legacy).length === 0) {
    io.mkdirSync(target, { recursive: true })
    return target
  }
  if (io.existsSync(marker)) {
    const imported = JSON.parse(io.readFileSync(marker, 'utf8'))
    if (path.resolve(imported.source).toLowerCase() === path.resolve(legacy).toLowerCase()) return target
  }
  if (io.existsSync(target) && io.readdirSync(target).length !== 0) {
    throw Error('Both the old portable folder and the application data folder contain data. Neither was overwritten. Open the old wallet or use --user-data-dir to select a profile.')
  }
  const staging = target + '.import-' + crypto.randomBytes(8).toString('hex')
  io.mkdirSync(staging, { recursive: true })
  const names = recordNames(legacy)
  for (const name of names) {
    const original = io.readFileSync(path.join(legacy, name))
    io.writeFileSync(path.join(staging, name), original, { flag: 'wx' })
    if (!original.equals(io.readFileSync(path.join(legacy, name)))) throw Error('The old wallet changed during import. Close it and try again.')
  }
  if (io.existsSync(path.join(legacy, 'backups'))) io.cpSync(path.join(legacy, 'backups'), path.join(staging, 'backups'), { recursive: true })
  if (JSON.stringify(names) !== JSON.stringify(recordNames(legacy))) throw Error('The old wallet changed during import. Close it and try again.')
  io.writeFileSync(path.join(staging, 'legacy-import.json'), JSON.stringify({ source: path.resolve(legacy), importedAt: new Date().toISOString() }))
  if (io.existsSync(target)) io.rmdirSync(target) // Only the checked empty destination, never the old profile.
  io.renameSync(staging, target)
  return target
}
module.exports = { prepareDataLocation }
