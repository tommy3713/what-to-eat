type NavigatorWithStandalone = Navigator & { standalone?: boolean }

/** 是否以「主畫面 App」開啟（iOS 的 navigator.standalone，或 display-mode: standalone） */
export function isStandalone(): boolean {
  const nav = window.navigator as NavigatorWithStandalone
  return nav.standalone === true || window.matchMedia('(display-mode: standalone)').matches
}
