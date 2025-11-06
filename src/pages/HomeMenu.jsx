import React, { useState } from 'react'
import { Table, Button, Input, Flex } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import { getHomeMenus, getHomeMenusByCategory } from '../api'
import { useColumnsFromData, getRowKey } from './shared/utils'

export default function HomeMenu() {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [categoryId, setCategoryId] = useState('')
  const columns = useColumnsFromData(data)

  async function load() {
    setLoading(true)
    try {
      const res = categoryId ? await getHomeMenusByCategory(categoryId) : await getHomeMenus()
      setData(Array.isArray(res) ? res : res?.data ?? [])
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Flex gap={8} align="center" className="page-actions">
        <Input placeholder="按分类ID查询 (可选)" style={{ width: 240 }} value={categoryId} onChange={(e) => setCategoryId(e.target.value)} />
        <Button icon={<SearchOutlined />} onClick={load} loading={loading}>查询</Button>
      </Flex>
      <Table rowKey={getRowKey} loading={loading} dataSource={data} columns={columns} pagination={{ pageSize: 10, showSizeChanger: true }} />
    </>
  )
}