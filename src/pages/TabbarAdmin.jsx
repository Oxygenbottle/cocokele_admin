import React, { useEffect, useState } from 'react'
import { Table, Button, Space, Modal, Popconfirm, message } from 'antd'
import { ReloadOutlined, PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons'
import { getTabbars, createTabbar, updateTabbar, deleteTabbar } from '../api'
import { useColumnsFromData, getRowKey } from './shared/utils'
import JSONEditor from './shared'

export default function TabbarAdmin() {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [json, setJson] = useState('')
  const [editId, setEditId] = useState(null)
  const [open, setOpen] = useState(false)

  const columns = useColumnsFromData(data)
  const actionCol = {
    title: '操作',
    key: 'actions',
    render: (_, record) => (
      <Space>
        <Button
          icon={<EditOutlined />}
          size="small"
          onClick={() => {
            setEditId(record?._id ?? record?.id)
            setJson(JSON.stringify(record, null, 2))
            setOpen(true)
          }}
          disabled={record.id == null && record._id == null}
        >编辑</Button>
        <Popconfirm
          title="确认删除该项？"
          onConfirm={async () => {
            const id = record?._id ?? record?.id
            if (id == null) return message.warning('缺少 id，无法删除')
            setLoading(true)
            try {
              await deleteTabbar(id)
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
    ),
  }

  async function load() {
    setLoading(true)
    try {
      const res = await getTabbars()
      setData(Array.isArray(res) ? res : res?.data ?? [])
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { load() }, [])

  function openCreate() {
    setEditId(null)
    setJson(`{\n  "name": "",\n  "icon": ""\n}`)
    setOpen(true)
  }

  async function handleOk() {
    try {
      const payload = JSON.parse(json || '{}')
      setLoading(true)
      if (editId == null) {
        await createTabbar(payload)
        message.success('创建成功')
      } else {
        await updateTabbar(editId, payload)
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
      <Space className="page-actions">
        <Button icon={<ReloadOutlined />} onClick={load} loading={loading}>刷新</Button>
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>新建 Tabbar</Button>
      </Space>
      <Table
        rowKey={getRowKey}
        loading={loading}
        dataSource={data}
        columns={[...columns, actionCol]}
        pagination={{ pageSize: 10, showSizeChanger: true }}
      />
      <Modal
        title={editId == null ? '新建 Tabbar' : `编辑 Tabbar #${editId}`}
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