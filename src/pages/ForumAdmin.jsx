import React, { useEffect, useMemo, useState } from 'react'
import { Table, Button, Space, Modal, Popconfirm, message, Flex, Input, Form, Select, Switch } from 'antd'
import { ReloadOutlined, PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined, ThunderboltOutlined } from '@ant-design/icons'
import { getRowKey } from './shared/utils'
import {
  getAdminPosts,
  getAdminPostsByCategory,
  createAdminPost,
  updateAdminPost,
  deleteAdminPost,
  getHomeCategories,
  getHomeSubClassesByCategory,
} from '../api'

export default function ForumAdmin() {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [editId, setEditId] = useState(null) // Mongo _id
  const [filterCategoryId, setFilterCategoryId] = useState('')
  const [filterSubClassId, setFilterSubClassId] = useState('')
  const [categories, setCategories] = useState([])
  const [subClasses, setSubClasses] = useState([])
  const [form] = Form.useForm()

  const columns = useMemo(() => {
    return [
      { title: '标题', dataIndex: 'title', width: 220 },
      { title: '类型', dataIndex: 'type', width: 100 },
      { title: '官方', dataIndex: 'official', render: (v) => (v ? '是' : '否'), width: 80 },
      { title: '已认证', dataIndex: 'verified', render: (v) => (v ? '是' : '否'), width: 80 },
      { title: '一级类目', dataIndex: ['categoryId', 'category'], render: (v, r) => r?.categoryId?.category || r?.categoryId || '-', width: 140 },
      { title: '二级类目', dataIndex: ['subClassId', 'label'], render: (v, r) => r?.subClassId?.label || r?.subClassId || '-', width: 140 },
      { title: '创建时间', dataIndex: 'createdAt', width: 180, render: (v) => (v ? new Date(v).toLocaleString() : '-') },
      {
        title: '操作',
        key: 'actions',
        width: 180,
        fixed: 'right',
        render: (_, record) => (
          <Space>
            <Button size="small" icon={<EditOutlined />} onClick={() => openEdit(record)}>编辑</Button>
            <Popconfirm title="确定删除该帖子？" onConfirm={() => handleDelete(getRowKey(record))}>
              <Button size="small" danger icon={<DeleteOutlined />}>删除</Button>
            </Popconfirm>
          </Space>
        ),
      },
    ]
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data])

  async function load(targetCategoryId, targetSubClassId) {
    setLoading(true)
    try {
      if (targetCategoryId || filterCategoryId) {
        const res = await getAdminPostsByCategory(targetCategoryId ?? filterCategoryId, targetSubClassId ?? filterSubClassId)
        setData(Array.isArray(res) ? res : res?.data ?? [])
      } else {
        const res = await getAdminPosts()
        setData(Array.isArray(res) ? res : res?.data ?? [])
      }
    } finally {
      setLoading(false)
    }
  }

  async function loadCategories() {
    try {
      const res = await getHomeCategories()
      const arr = Array.isArray(res) ? res : res?.data ?? []
      setCategories(arr)
    } catch {
      // ignore
    }
  }

  async function loadSubClassesByCategory(catId) {
    if (!catId) {
      setSubClasses([])
      return
    }
    try {
      const res = await getHomeSubClassesByCategory(catId)
      const arr = Array.isArray(res) ? res : res?.data ?? []
      setSubClasses(arr)
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    load()
    loadCategories()
  }, [])

  function openCreate() {
    setEditId(null)
    form.resetFields()
    setSubClasses([])
    setOpen(true)
  }

  function openEdit(record) {
    const rowId = getRowKey(record)
    setEditId(rowId)
    // 预填表单
    const media = record?.media || {}
    const stats = record?.stats || {}
    form.setFieldsValue({
      id: record?.id,
      type: record?.type,
      avatar: record?.avatar,
      studio: record?.studio,
      studioname: record?.studioname,
      official: !!record?.official,
      verified: !!record?.verified,
      postTime: record?.postTime,
      title: record?.title,
      content: record?.content,
      mediaType: media?.type,
      mediaSrc: media?.src,
      statsPlayCount: stats?.playCount,
      statsCommentCount: stats?.commentCount,
      categoryId: record?.categoryId?._id || record?.categoryId,
      subClassId: record?.subClassId?._id || record?.subClassId,
    })
    loadSubClassesByCategory(record?.categoryId?._id || record?.categoryId)
    setOpen(true)
  }

  function genBizId(values) {
    const cat = values?.categoryId || 'cat'
    const title = (values?.title || '').trim().slice(0, 30)
    return `${cat}-${title || 'post'}-${Date.now()}`
  }

  async function handleOk() {
    try {
      const values = await form.validateFields()
      const base = {
        type: values.type,
        avatar: values.avatar,
        studio: values.studio,
        studioname: values.studioname,
        official: !!values.official,
        verified: !!values.verified,
        postTime: values.postTime,
        title: values.title,
        content: values.content,
        media: { type: values.mediaType, src: values.mediaSrc },
        stats: { playCount: values.statsPlayCount, commentCount: values.statsCommentCount },
        categoryId: values.categoryId,
        subClassId: values.subClassId,
      }

      setLoading(true)
      if (editId == null) {
        const payload = { id: values.id?.trim() || genBizId(values), ...base }
        await createAdminPost(payload)
        message.success('创建成功')
      } else {
        // 更新时不修改业务 id，避免唯一索引冲突
        await updateAdminPost(editId, base)
        message.success('更新成功')
      }
      setOpen(false)
      form.resetFields()
      await load()
    } catch (e) {
      // 校验或请求失败
      // eslint-disable-next-line no-console
      console.error(e)
      message.error('保存失败，请检查表单或控制台')
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete(rowId) {
    setLoading(true)
    try {
      await deleteAdminPost(rowId)
      message.success('删除成功')
      await load()
    } catch {
      message.error('删除失败')
    } finally {
      setLoading(false)
    }
  }

  // 表单内分类变更时，联动加载二级类目
  function onFormCategoryChange(catId) {
    form.setFieldsValue({ subClassId: undefined })
    loadSubClassesByCategory(catId)
  }

  return (
    <>
      <Flex gap={8} align="center" className="page-actions" wrap>
        <Input placeholder="按分类ID查询 (可选)" style={{ width: 240 }} value={filterCategoryId} onChange={(e) => setFilterCategoryId(e.target.value)} />
        <Input placeholder="按二级类目ID查询 (可选)" style={{ width: 240 }} value={filterSubClassId} onChange={(e) => setFilterSubClassId(e.target.value)} />
        <Button icon={<SearchOutlined />} onClick={() => load()} loading={loading}>查询</Button>
        <Button icon={<ReloadOutlined />} onClick={() => { setFilterCategoryId(''); setFilterSubClassId(''); load('', '') }} loading={loading}>重置</Button>
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>新建帖子</Button>
      </Flex>

      <Table
        rowKey={getRowKey}
        loading={loading}
        dataSource={data}
        columns={columns}
        scroll={{ x: 1000 }}
        pagination={{ pageSize: 10, showSizeChanger: true }}
      />

      <Modal
        title={editId == null ? '新建帖子' : '编辑帖子'}
        open={open}
        width={800}
        onOk={handleOk}
        onCancel={() => setOpen(false)}
        okText="保存"
      >
        <Form form={form} layout="vertical">
          <Space size={16} direction="vertical" style={{ width: '100%' }}>
            <Form.Item label="一级类目" name="categoryId" rules={[{ required: true, message: '请选择一级类目' }]}>
              <Select
                placeholder="选择一级类目"
                options={categories.map((c) => ({ label: c.category, value: c._id }))}
                onChange={onFormCategoryChange}
                showSearch
                optionFilterProp="label"
              />
            </Form.Item>
            <Form.Item label="二级类目" name="subClassId" rules={[{ required: true, message: '请选择二级类目' }]}>
              <Select
                placeholder="选择二级类目"
                options={subClasses.map((s) => ({ label: s.label, value: s._id }))}
                showSearch
                optionFilterProp="label"
              />
            </Form.Item>
            <Form.Item label="帖子标题" name="title" rules={[{ required: true, message: '请输入标题' }]}>
              <Input placeholder="例如：「幻想乡」主题影棚全新开放" />
            </Form.Item>
            <Form.Item label="业务ID" name="id" tooltip="留空将自动生成：categoryId-title-时间戳">
              <Input placeholder="自定义业务ID（可选）" addonAfter={<Button type="link" size="small" icon={<ThunderboltOutlined />} onClick={() => form.setFieldsValue({ id: genBizId(form.getFieldsValue()) })}>自动生成</Button>} />
            </Form.Item>
            <Form.Item label="类型" name="type">
              <Select placeholder="选择类型" options={[{ label: 'official', value: 'official' }, { label: 'user', value: 'user' }]} allowClear />
            </Form.Item>
            <Form.Item label="头像地址" name="avatar"><Input placeholder="/static/avatars/official.png 或 http 链接" /></Form.Item>
            <Form.Item label="Studio（如：桃乐丝）" name="studio"><Input placeholder="例如：桃乐丝" /></Form.Item>
            <Form.Item label="Studio 名称（如：白欧棚）" name="studioname"><Input placeholder="例如：白欧棚" /></Form.Item>
            <Form.Item label="官方" name="official" valuePropName="checked"><Switch /></Form.Item>
            <Form.Item label="已认证" name="verified" valuePropName="checked"><Switch /></Form.Item>
            <Form.Item label="发布时间/文案" name="postTime"><Input placeholder="例如：官方消息 07-20" /></Form.Item>
            <Form.Item label="正文内容" name="content"><Input.TextArea rows={4} placeholder="输入帖子正文" /></Form.Item>
            <Form.Item label="媒体类型" name="mediaType"><Select allowClear options={[{ label: 'image', value: 'image' }, { label: 'video', value: 'video' }, { label: 'link', value: 'link' }, { label: 'other', value: 'other' }]} /></Form.Item>
            <Form.Item label="媒体地址" name="mediaSrc"><Input placeholder="/static/images/studio-fantasy.jpg 或 http 链接" /></Form.Item>
            <Form.Item label="浏览量（文案）" name="statsPlayCount"><Input placeholder="例如：浏览量 2.5万" /></Form.Item>
            <Form.Item label="评论数（文案）" name="statsCommentCount"><Input placeholder="例如：评论 328" /></Form.Item>
          </Space>
        </Form>
      </Modal>
    </>
  )
}