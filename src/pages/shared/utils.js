import { useMemo } from 'react'

export function useColumnsFromData(data) {
  return useMemo(() => {
    if (!Array.isArray(data) || data.length === 0) return []
    const keys = Object.keys(data[0])
    return keys.map((k) => ({ title: k, dataIndex: k }))
  }, [data])
}

export function getRowKey(record) {
  return record?._id ?? record?.id
}