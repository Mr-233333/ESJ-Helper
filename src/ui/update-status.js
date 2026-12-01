export const updatePending = ['正在檢查更新…', '正在检查更新…'];

export function updatePageUrl(simplified) {
  return `https://sleazyfork.org/${simplified ? 'zh-CN' : 'zh-TW'}/scripts/606727`;
}

export async function checkForUpdate(updates) {
  try {
    const { version, comparison } = await updates.checkPublishedVersion();
    if (comparison < 0) {
      return { message: [`發現新版本 V${version}。`, `发现新版本 V${version}。`], available: true };
    }
    if (comparison > 0) {
      return { message: [`最新發佈版為 V${version}，目前版本較新。`, `最新发布版为 V${version}，当前版本较新。`] };
    }
    return { message: ['目前已是最新版本。', '当前已是最新版本。'] };
  } catch {
    return { message: ['無法檢查更新，請稍後重試。', '无法检查更新，请稍后重试。'] };
  }
}
