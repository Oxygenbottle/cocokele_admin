import React, { useState, useEffect } from 'react'
import { Table, Button, Input, Flex } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import { getHomeRecommendations, getHomeRecommendationsByCategory } from '../api'
import { useColumnsFromData, getRowKey } from './shared/utils'
import { useSearchParams } from 'react-router-dom'

export default function HomeRecommendation() {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [categoryId, setCategoryId] = useState('')
  const [searchParams] = useSearchParams()
  const columns = useColumnsFromData(data)

  async function load(targetId) {
    const id = targetId ?? categoryId
    setLoading(true)
    try {
      const res = id ? await getHomeRecommendationsByCategory(id) : await getHomeRecommendations()
      setData(Array.isArray(res) ? res : res?.data ?? [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const idFromQuery = searchParams.get('categoryId') || ''
    if (idFromQuery) {
      setCategoryId(idFromQuery)
      load(idFromQuery)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <>
      <Flex gap={8} align="center" className="page-actions">
        <Input placeholder="按分类ID查询 (可选)" style={{ width: 240 }} value={categoryId} onChange={(e) => setCategoryId(e.target.value)} />
        <Button icon={<SearchOutlined />} onClick={() => load()} loading={loading}>查询</Button>
      </Flex>
      <Table rowKey={getRowKey} loading={loading} dataSource={data} columns={columns} pagination={{ pageSize: 10, showSizeChanger: true }} />
    </>
  )
}