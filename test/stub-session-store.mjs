export function appendPluginRecord(session, type, data) {
  session.records.push({ type, data: JSON.parse(JSON.stringify(data)) })
  return session.records.length - 1
}
