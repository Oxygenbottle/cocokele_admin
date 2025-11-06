import React, { useEffect, useState } from 'react'
import { Table, Button, Space, Modal, Popconfirm, message, Divider } from 'antd'
import { ReloadOutlined, PlusOutlined, EditOutlined, DeleteOutlined, ApiOutlined } from '@ant-design/icons'
import { getHomeCategories, createHomeCategory, updateHomeCategory, deleteHomeCategory, homeInitMock } from '../api'
import { useColumnsFromData, getRowKey } from './shared/utils'
import JSONEditor from './shared'
import { useNavigate } from 'react-router-dom'

export default function HomeCategory() {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [json, setJson] = useState('')
  const [editId, setEditId] = useState(null)
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()

  const columns = useColumnsFromData(data)
  const actionCol = {
    title: '操作',
    key: 'actions',
    render: (_, record) => {
      const id = record?._id ?? record?.id
      return (
        <Space>
          <Button
            icon={<EditOutlined />}
            size="small"
            onClick={() => {
              setEditId(id)
              setJson(JSON.stringify(record, null, 2))
              setOpen(true)
            }}
            disabled={record.id == null && record._id == null}
          >编辑 JSON</Button>
          <Popconfirm
            title="确认删除该项？"
            onConfirm={async () => {
              if (id == null) return message.warning('缺少 id，无法删除')
              setLoading(true)
              try {
                await deleteHomeCategory(id)
                message.success('删除成功')
                await load()
              } finally {
                setLoading(false)
              }
            }}
          >
            <Button danger icon={<DeleteOutlined />} size="small">删除</Button>
          </Popconfirm>
        </Space>
      )
    },
  }

  async function load() {
    setLoading(true)
    try {
      const res = await getHomeCategories()
      setData(Array.isArray(res) ? res : res?.data ?? [])
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { load() }, [])

  function openCreate() {
    setEditId(null)
    setJson(`{\n  "name": ""\n}`)
    setOpen(true)
  }

  async function handleOk() {
    try {
      const payload = JSON.parse(json || '{}')
      setLoading(true)
      if (editId == null) {
        await createHomeCategory(payload)
        message.success('创建成功')
      } else {
        await updateHomeCategory(editId, payload)
        message.success('更新成功')
      }
      setOpen(false)
      await load()
    } catch (e) {
      message.error('JSON 格式或请求失败，请检查控制台')
      // eslint-disable-next-line no-console
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Space wrap className="page-actions">
        <Button icon={<ReloadOutlined />} onClick={load} loading={loading}>刷新</Button>
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>新建分类</Button>
        <Divider type="vertical" />
        <Button icon={<ApiOutlined />} onClick={async () => { await homeInitMock(); message.success('已触发初始化 Mock'); await load() }}>初始化 Mock</Button>
      </Space>
      <Table
        rowKey={getRowKey}
        loading={loading}
        dataSource={data}
        columns={[...columns, actionCol]}
        pagination={{ pageSize: 10, showSizeChanger: true }}
        onRow={(record) => ({
          onClick: () => {
            const id = record?._id ?? record?.id
            if (id) navigate(`/home/category/${id}`)
          },
          style: { cursor: 'pointer' },
        })}
      />
      <Modal
        title={editId == null ? '新建分类' : `编辑分类 #${editId}`}
        open={open}
        width={720}
        onOk={handleOk}
        onCancel={() => setOpen(false)}
        okText="保存"
      >
        <JSONEditor value={json} onChange={setJson} />
      </Modal>
    </>
  )
}