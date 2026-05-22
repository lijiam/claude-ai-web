import { Select } from 'antd'
import { useTranslation } from 'react-i18next'

export function LanguageSwitch() {
  const { i18n } = useTranslation()
  return (
    <Select
      size="small"
      value={i18n.language.startsWith('zh') ? 'zh' : 'en'}
      onChange={(v) => { i18n.changeLanguage(v); localStorage.setItem('lng', v) }}
      options={[{ value: 'zh', label: '中文' }, { value: 'en', label: 'EN' }]}
    />
  )
}
