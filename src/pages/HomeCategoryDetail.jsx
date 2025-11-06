import React, { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Breadcrumb, Button, Card, Col, Form, Input, Modal, Row, Space, Table, message } from 'antd'
import { ArrowLeftOutlined, PlusOutlined, ReloadOutlined, SaveOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons'
import {
  getHomeCategories,
  updateHomeCategory,
  getHomeSubClassesByCategory,
  createHomeSubClass,
  updateHomeSubClass,
  deleteHomeSubClass,
  // 新增：通知栏 API
  getHomeRecommendationsByCategory,
  createHomeRecommendation,
  updateHomeRecommendation,
  deleteHomeRecommendation,
} from '../api'
import { getRowKey } from './shared/utils'

export default function HomeCategoryDetail() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [categoryLoading, setCategoryLoading] = useState(false)
  const [category, setCategory] = useState(null)
  const [form] = Form.useForm()

  const [subLoading, setSubLoading] = useState(false)
  const [subList, setSubList] = useState([])

  const [subModalOpen, setSubModalOpen] = useState(false)
  const [editingSub, setEditingSub] = useState(null)
  const [subForm] = Form.useForm()

  // 通知栏状态
  const [recLoading, setRecLoading] = useState(false)
  const [recList, setRecList] = useState([])
  const [recModalOpen, setRecModalOpen] = useState(false)
  const [editingRec, setEditingRec] = useState(null)
  const [recForm] = Form.useForm()

  // 加载分类基本信息（由于后端缺少按 id 查询接口，这里先查全量再筛选）
  const loadCategory = async () => {
    setCategoryLoading(true)
    try {
      const res = await getHomeCategories()
      const arr = Array.isArray(res) ? res : res?.data ?? []
      const found = arr.find((x) => x?._id === id || x?.id === id)
      if (!found) {
        message.error('未找到该分类，返回列表')
        navigate('/home/category', { replace: true })
        return
      }
      setCategory(found)
      form.setFieldsValue({ category: found.category, topBg: found.topBg || '' })
    } finally {
      setCategoryLoading(false)
    }
  }

  const loadSubClasses = async () => {
    if (!id) return
    setSubLoading(true)
    try {
      const res = await getHomeSubClassesByCategory(id)
      const arr = Array.isArray(res) ? res : res?.data ?? []
      setSubList(arr)
    } finally {
      setSubLoading(false)
    }
  }

  const loadRecommendations = async () => {
    if (!id) return
    setRecLoading(true)
    try {
      const res = await getHomeRecommendationsByCategory(id)
      const arr = Array.isArray(res) ? res : res?.data ?? []
      setRecList(arr)
    } finally {
      setRecLoading(false)
    }
  }

  useEffect(() => {
    loadCategory()
    loadSubClasses()
    loadRecommendations()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const title = useMemo(() => category?.category ? `分类详情 - ${category.category}` : '分类详情', [category])

  const handleSaveCategory = async () => {
    const values = await form.validateFields()
    if (!id) return
    await updateHomeCategory(id, { category: values.category, topBg: values.topBg })
    message.success('分类已保存')
    await loadCategory()
  }

  const openCreateSub = () => {
    setEditingSub(null)
    setSubModalOpen(true)
    subForm.resetFields()
  }
  const openEditSub = (record) => {
    setEditingSub(record)
    setSubModalOpen(true)
    subForm.setFieldsValue({ key: record.key, label: record.label, page: record.page || '/' })
  }
  const handleSaveSub = async () => {
    const values = await subForm.validateFields()
    if (!editingSub) {
      await createHomeSubClass({ ...values, categoryId: id })
      message.success('二级分类已创建')
    } else {
      await updateHomeSubClass(editingSub._id ?? editingSub.id, { ...values })
      message.success('二级分类已更新')
    }
    setSubModalOpen(false)
    await loadSubClasses()
  }

  const subColumns = [
    { title: 'key', dataIndex: 'key' },
    { title: '名称', dataIndex: 'label' },
    { title: '页面路径', dataIndex: 'page' },
    {
      title: '操作',
      key: 'actions',
      render: (_, record) => (
        <Space>
          <Button size="small" icon={<EditOutlined />} onClick={() => openEditSub(record)}>编辑</Button>
          <Button
            size="small"
            danger
            icon={<DeleteOutlined />}
            onClick={async () => {
              await deleteHomeSubClass(record._id ?? record.id)
              message.success('删除成功')
              await loadSubClasses()
            }}
          >删除</Button>
        </Space>
      ),
    },
  ]

  const openCreateRec = () => {
    setEditingRec(null)
    setRecModalOpen(true)
    recForm.resetFields()
  }
  const openEditRec = (record) => {
    setEditingRec(record)
    setRecModalOpen(true)
    recForm.setFieldsValue({
      tip: record.tip || '',
      title: record.title || '',
      image: record.image || '',
      price: record.price ?? null,
      discount: record.discount ?? null,
    })
  }
  const handleSaveRec = async () => {
    const values = await recForm.validateFields()
    const bizId = `${(category?.id ?? category?._id ?? id)}-${values.title}`
    const payload = {
      tip: values.tip || '',
      title: values.title,
      image: values.image || '',
      price: values.price != null ? Number(values.price) : undefined,
      discount: values.discount != null ? Number(values.discount) : undefined,
      categoryId: id,
    }
    if (!editingRec) {
      payload.id = bizId
      await createHomeRecommendation(payload)
      message.success('通知栏项已创建')
    } else {
      await updateHomeRecommendation(editingRec._id ?? editingRec.id, payload)
      message.success('通知栏项已更新')
    }
    setRecModalOpen(false)
    await loadRecommendations()
  }

  const recColumns = [
    { title: 'tip', dataIndex: 'tip' },
    { title: 'title', dataIndex: 'title' },
    { title: 'image', dataIndex: 'image' },
    { title: 'price', dataIndex: 'price' },
    { title: 'discount', dataIndex: 'discount' },
    {
      title: '操作',
      key: 'actions',
      render: (_, record) => (
        <Space>
          <Button size="small" icon={<EditOutlined />} onClick={() => openEditRec(record)}>编辑</Button>
          <Button
            size="small"
            danger
            icon={<DeleteOutlined />}
            onClick={async () => {
              await deleteHomeRecommendation(record._id ?? record.id)
              message.success('删除成功')
              await loadRecommendations()
            }}
          >删除</Button>
        </Space>
      ),
    },
  ]

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/home/category')}>返回列表</Button>
        <Breadcrumb
          items={[
            { title: '首页' },
            { title: '首页一级分类', onClick: () => navigate('/home/category') },
            { title: category?.category || '分类详情' },
          ]}
        />
      </Space>

      <Row gutter={16}>
        <Col xs={24} lg={10}>
          <Card title={title} extra={<Button icon={<ReloadOutlined />} onClick={loadCategory} loading={categoryLoading}>刷新</Button>}>
            <Form form={form} layout="vertical" disabled={categoryLoading}>
              <Form.Item label="分类名称" name="category" rules={[{ required: true, message: '请输入分类名称' }]}>
                <Input placeholder="请输入" />
              </Form.Item>
              <Form.Item label="顶部背景（图片 URL）" name="topBg">
                <Input placeholder="https://..." />
              </Form.Item>
              <Space>
                <Button type="primary" icon={<SaveOutlined />} onClick={handleSaveCategory}>保存</Button>
                <Button onClick={() => form.resetFields()}>重置</Button>
              </Space>
            </Form>
          </Card>
        </Col>

        <Col xs={24} lg={14}>
          <Card
            title="二级分类"
            extra={
              <Space>
                <Button icon={<ReloadOutlined />} onClick={loadSubClasses} loading={subLoading}>刷新</Button>
                <Button type="primary" icon={<PlusOutlined />} onClick={openCreateSub}>新建二级分类</Button>
              </Space>
            }
          >
            <Table
              rowKey={getRowKey}
              loading={subLoading}
              dataSource={subList}
              columns={subColumns}
              pagination={{ pageSize: 10, showSizeChanger: true }}
            />
          </Card>
        </Col>
      </Row>

      {/* 新增：通知栏卡片 */}
      <Row gutter={16} style={{ marginTop: 16 }}>
        <Col xs={24}>
          <Card
            title="通知栏"
            extra={
              <Space>
                <Button icon={<ReloadOutlined />} onClick={loadRecommendations} loading={recLoading}>刷新</Button>
                <Button type="primary" icon={<PlusOutlined />} onClick={openCreateRec}>新建通知项</Button>
              </Space>
            }
          >
            <Table
              rowKey={getRowKey}
              loading={recLoading}
              dataSource={recList}
              columns={recColumns}
              pagination={{ pageSize: 10, showSizeChanger: true }}
            />
          </Card>
        </Col>
      </Row>

      {/* 通知栏 新建/编辑 弹窗 */}
      <Modal
        title={editingRec ? '编辑通知项' : '新建通知项'}
        open={recModalOpen}
        onCancel={() => setRecModalOpen(false)}
        onOk={handleSaveRec}
        okText="保存"
        destroyOnClose
      >
        <Form form={recForm} layout="vertical" preserve={false}>
          <Form.Item label="tip" name="tip">
            <Input placeholder="如：推荐 / 联名" />
          </Form.Item>
          <Form.Item label="title" name="title" rules={[{ required: true, message: '请输入标题' }]}>
            <Input placeholder="请输入标题" />
          </Form.Item>
          <Form.Item label="image" name="image">
            <Input placeholder="https://..." />
          </Form.Item>
          <Form.Item label="price" name="price">
            <Input type="number" placeholder="数字" />
          </Form.Item>
          <Form.Item label="discount" name="discount">
            <Input type="number" placeholder="数字（折扣）" />
          </Form.Item>
        </Form>
      </Modal>

      {/* 二级分类 弹窗保持不变 */}
      <Modal
        title={editingSub ? '编辑二级分类' : '新建二级分类'}
        open={subModalOpen}
        onCancel={() => setSubModalOpen(false)}
        onOk={handleSaveSub}
        okText="保存"
        destroyOnClose
      >
        <Form form={subForm} layout="vertical" preserve={false}>
          <Form.Item label="key" name="key" rules={[{ required: true, message: '请输入 key' }]}>
            <Input placeholder="如: coffee" />
          </Form.Item>
          <Form.Item label="名称" name="label" rules={[{ required: true, message: '请输入名称' }]}>
            <Input placeholder="如: 咖啡" />
          </Form.Item>
          <Form.Item label="页面路径" name="page" initialValue="/">
            <Input placeholder="/ 或其他路径" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}