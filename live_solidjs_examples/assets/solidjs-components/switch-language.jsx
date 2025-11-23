import { createSignal, createEffect, Show } from 'solid-js'
import { useI18n, I18nProvider } from '@libs/i18n'

/**
 * SwitchLanguage 组件
 * 
 * 演示如何在 SolidJS 组件中使用国际化（i18n）功能
 * 支持动态切换中英文语言
 */
function SwitchLanguageContent(props) {
  console.log('[SwitchLanguage] Component mounted with props:', props)
  const { locale, setLocale, t } = useI18n()
  console.log('[SwitchLanguage] useI18n hook loaded:', { locale: locale(), t })
  
  const [selectedLanguage, setSelectedLanguage] = createSignal(locale())
  console.log('[SwitchLanguage] Initial locale:', locale())

  // 当 locale 变化时更新选中的语言
  createEffect(() => {
    console.log('[SwitchLanguage] Locale changed to:', locale())
    setSelectedLanguage(locale())
  })

  // 处理语言切换
  const handleLanguageChange = (newLocale) => {
    console.log('[SwitchLanguage] Switching language to:', newLocale)
    setLocale(newLocale)
    setSelectedLanguage(newLocale)
  }

  return (
    <div class="space-y-6 p-6 bg-white rounded-lg shadow">
      {/* 标题 */}
      <div>
        <h2 class="text-2xl font-bold mb-2">{t('switchLanguageTitle')}</h2>
        <p class="text-gray-600">{t('clickButtonToSwitch')}</p>
      </div>

      {/* 语言选择按钮 */}
      <div class="flex gap-4">
        <button
          onClick={() => handleLanguageChange('zh')}
          class={`px-6 py-3 rounded-lg font-semibold transition-all ${
            selectedLanguage() === 'zh'
              ? 'bg-blue-500 text-white shadow-lg'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          中文
        </button>
        <button
          onClick={() => handleLanguageChange('en')}
          class={`px-6 py-3 rounded-lg font-semibold transition-all ${
            selectedLanguage() === 'en'
              ? 'bg-blue-500 text-white shadow-lg'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          English
        </button>
      </div>

      {/* 显示当前语言 */}
      <div class="bg-blue-50 border-l-4 border-blue-500 p-4 rounded">
        <p class="text-gray-700">
          <span class="font-semibold">{t('currentLanguage')}:</span>
          <span class="ml-2 text-blue-600">
            {selectedLanguage() === 'zh' ? t('chineseFullName') : 'English'}
          </span>
        </p>
        <p class="text-gray-600 text-sm mt-2">
          {t('languagePreferenceSaved')}
        </p>
      </div>

      {/* 功能演示 */}
      <div class="bg-green-50 border-l-4 border-green-500 p-4 rounded">
        <h3 class="font-semibold text-green-900 mb-2">
          {t('featureDemo')}
        </h3>
        <ul class="text-sm text-green-800 space-y-1">
          <li>✓ {t('realTimeSwitch')}</li>
          <li>✓ {t('automaticPersistence')}</li>
          <li>✓ {t('i18nLibrary')}</li>
          <li>✓ {t('reactiveUI')}</li>
        </ul>
      </div>

      {/* 调试信息 */}
      <div class="bg-yellow-50 border-l-4 border-yellow-500 p-4 rounded text-sm">
        <p class="font-semibold text-yellow-900">Debug Info:</p>
        <p class="text-yellow-800">Current Locale: <code class="bg-white px-1 rounded">{selectedLanguage()}</code></p>
        <p class="text-yellow-800">useI18n Status: <code class="bg-white px-1 rounded">loaded</code></p>
      </div>
    </div>
  )
}

// 应需应用 I18nProvider 包裹
// 此组件需要应用中的 I18nProvider 上下文
export function SwitchLanguage(props) {
  return (
    <I18nProvider>
      <SwitchLanguageContent {...props} />
    </I18nProvider>
  )
}
