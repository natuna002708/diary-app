import { mount } from 'svelte'
import '@fontsource/zen-maru-gothic/400.css'
import '@fontsource/zen-maru-gothic/700.css'
import './app.css'
import App from './App.svelte'
import { logError } from './data'

// 画面で起きたエラーをアプリ内に記録する（iPhone の Safari を PC から調べられないため）
window.addEventListener('error', (e) => logError('window.error', e.error ?? e.message))
window.addEventListener('unhandledrejection', (e) => logError('unhandledrejection', e.reason))

const app = mount(App, {
  target: document.getElementById('app')!,
})

export default app
