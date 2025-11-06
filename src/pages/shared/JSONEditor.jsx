import React from 'react'
import { Input } from 'antd'

export default function JSONEditor({ value, onChange, rows = 12 }) {
  return (
    <Input.TextArea
      value={value}
      rows={rows}
      onChange={(e) => onChange(e.target.value)}
      placeholder="在此粘贴或编辑 JSON 对象"
      spellCheck={false}
    />
  )
}