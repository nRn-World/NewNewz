const api = typeof browser !== 'undefined' ? browser : chrome

api.action.onClicked.addListener(async () => {
  const url = api.runtime.getURL('index.html')
  try {
    const tabs = await api.tabs.query({ url: `${url}*` })
    if (tabs && tabs.length > 0 && tabs[0].id != null) {
      await api.tabs.update(tabs[0].id, { active: true })
      if (tabs[0].windowId != null) {
        await api.windows.update(tabs[0].windowId, { focused: true })
      }
      return
    }
  } catch {
    // tabs query is optional without tabs permission; open a new tab directly
  }
  await api.tabs.create({ url })
})
