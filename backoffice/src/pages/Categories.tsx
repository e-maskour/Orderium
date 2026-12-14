import { useEffect, useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { AdminLayout } from '../components/AdminLayout';
import { ImageUpload } from '../components/ImageUpload';
import { getInitials, getSwatch } from '../lib/swatch';
import { PageHeader } from '../components/PageHeader';
import {
  FolderTree,
  Plus,
  Pencil,
  Trash2,
  ChevronRight,
  ChevronDown,
  Search,
  X,
} from 'lucide-react';
import {
  categoriesService,
  Category,
  CreateCategoryDTO,
  UpdateCategoryDTO,
} from '../modules/categories';
import {
  toastCreated,
  toastUpdated,
  toastDeleted,
  toastError,
  toastDeleteError,
  toastConfirm,
} from '../services/toast.service';
import { useLanguage } from '../context/LanguageContext';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { Checkbox } from 'primereact/checkbox';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { Paginator, PaginatorPageChangeEvent } from 'primereact/paginator';
import { AutoCompleteSelect } from '../components/ui/AutoCompleteSelect';
import { PAGE_SIZE_OPTIONS } from '@/lib/pagination';

export default function Categories() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [expandedCategories, setExpandedCategories] = useState<Set<number>>(new Set());

  const [quickSearch, setQuickSearch] = useState('');
  const quickSearchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [appliedSearch, setAppliedSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);

  useEffect(() => {
    if (quickSearchDebounceRef.current) clearTimeout(quickSearchDebounceRef.current);
    quickSearchDebounceRef.current = setTimeout(() => {
      setAppliedSearch(quickSearch);
      setCurrentPage(1);
    }, 500);
    return () => {
      if (quickSearchDebounceRef.current) clearTimeout(quickSearchDebounceRef.current);
    };
  }, [quickSearch]);

  const [formData, setFormData] = useState<CreateCategoryDTO>({
    name: '',
    description: '',
    type: 'product',
    parentId: undefined,
    isActive: true,
    imageUrl: null,
    imagePublicId: null,
  });

  const { data: categoriesPage, isLoading } = useQuery({
    queryKey: ['categories', 'paginated', 'product', appliedSearch, currentPage, pageSize],
    queryFn: () =>
      categoriesService.getPaginated({
        search: appliedSearch,
        type: 'product',
        page: currentPage,
        limit: pageSize,
      }),
    placeholderData: keepPreviousData,
  });

  const categories = categoriesPage?.categories ?? [];
  const pagination = categoriesPage?.pagination ?? {
    page: currentPage,
    limit: pageSize,
    total: 0,
    totalPages: 1,
    hasNext: false,
    hasPrev: false,
  };
  const totalCount = pagination.total;

  // A deletion can empty the last page — fall back onto the last page that still exists.
  useEffect(() => {
    if (currentPage > pagination.totalPages) setCurrentPage(pagination.totalPages);
  }, [pagination.totalPages, currentPage]);

  // Matches can sit deep in a subtree, so reveal them instead of making the user hunt.
  useEffect(() => {
    if (!appliedSearch) return;
    const expandable = new Set<number>();
    const collect = (list: Category[]) => {
      list.forEach((category) => {
        if (category.children?.length) {
          expandable.add(category.id);
          collect(category.children);
        }
      });
    };
    collect(categoriesPage?.categories ?? []);
    setExpandedCategories(expandable);
  }, [appliedSearch, categoriesPage]);

  const { data: allCategories = [] } = useQuery({
    queryKey: ['categories', 'all', 'product'],
    queryFn: () => categoriesService.getByType('product'),
  });

  const createMutation = useMutation({
    mutationFn: (data: CreateCategoryDTO) => categoriesService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      toastCreated(t('categoryCreated'));
      closeModal();
    },
    onError: (error: any) => {
      toastError(error.message || t('failedToCreate'));
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateCategoryDTO }) =>
      categoriesService.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      toastUpdated(t('categoryUpdated'));
      closeModal();
    },
    onError: (error: any) => {
      toastError(error.message || t('failedToUpdate'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => categoriesService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      toastDeleted(t('categoryDeleted'));
    },
    onError: (error: Error) => {
      toastDeleteError(error, t);
    },
  });

  const openCreateModal = (parentId?: number) => {
    setEditingCategory(null);
    setFormData({
      name: '',
      description: '',
      type: 'product',
      parentId,
      isActive: true,
      imageUrl: null,
      imagePublicId: null,
    });
    setShowModal(true);
  };

  const openEditModal = (category: Category) => {
    setEditingCategory(category);
    setFormData({
      name: category.name,
      description: category.description || '',
      type: category.type,
      parentId: category.parentId,
      isActive: category.isActive,
      imageUrl: category.imageUrl ?? null,
      imagePublicId: category.imagePublicId ?? null,
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingCategory(null);
    setFormData({
      name: '',
      description: '',
      type: 'product',
      parentId: undefined,
      isActive: true,
      imageUrl: null,
      imagePublicId: null,
    });
  };

  const handleSubmit = () => {
    if (!formData.name.trim()) {
      toastError(t('nameRequired'));
      return;
    }

    if (editingCategory) {
      updateMutation.mutate({ id: editingCategory.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleDelete = (id: number, name: string) => {
    toastConfirm(t('confirmDeleteCategory').replace('{{name}}', name), () => {
      deleteMutation.mutate(id);
    });
  };

  const toggleExpand = (id: number) => {
    const newExpanded = new Set(expandedCategories);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedCategories(newExpanded);
  };

  const renderCategory = (category: Category, level = 0) => {
    const hasChildren = category.children && category.children.length > 0;
    const isExpanded = expandedCategories.has(category.id);

    return (
      <div key={category.id}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.75rem',
            borderRadius: '0.5rem',
            paddingLeft: `${level * 24 + 12}px`,
            borderBottom: '1px solid #f1f5f9',
          }}
        >
          {hasChildren ? (
            <Button
              icon={
                isExpanded ? (
                  <ChevronDown style={{ width: '1rem', height: '1rem' }} />
                ) : (
                  <ChevronRight style={{ width: '1rem', height: '1rem' }} />
                )
              }
              onClick={() => toggleExpand(category.id)}
              text
              rounded
            />
          ) : (
            <div style={{ width: '1.5rem' }} />
          )}

          {category.imageUrl ? (
            <img
              src={category.imageUrl}
              alt=""
              style={{
                width: '2rem',
                height: '2rem',
                borderRadius: '0.375rem',
                objectFit: 'cover',
                border: '1px solid #e2e8f0',
                flexShrink: 0,
              }}
            />
          ) : (
            <div
              role="img"
              aria-label={category.name}
              style={{
                width: '2rem',
                height: '2rem',
                borderRadius: '0.375rem',
                background: getSwatch(category.id).bg,
                color: getSwatch(category.id).fg,
                boxShadow: `inset 0 0 0 1px ${getSwatch(category.id).border}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                fontSize: '0.75rem',
                fontWeight: 700,
                letterSpacing: '0.02em',
                opacity: category.isActive ? 1 : 0.55,
              }}
            >
              {getInitials(category.name)}
            </div>
          )}

          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <h4 style={{ fontWeight: 500, color: '#0f172a', margin: 0 }}>{category.name}</h4>
              {!category.isActive && (
                <span className="erp-badge erp-badge--draft">{t('inactive')}</span>
              )}
            </div>
            {category.description && (
              <p style={{ fontSize: '0.875rem', color: '#64748b', marginTop: '0.25rem' }}>
                {category.description}
              </p>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Button
              icon={<Plus style={{ width: '1rem', height: '1rem' }} />}
              onClick={() => openCreateModal(category.id)}
              text
              rounded
              severity="secondary"
              title={t('addSubcategory')}
            />
            <Button
              icon={<Pencil style={{ width: '1rem', height: '1rem' }} />}
              onClick={() => openEditModal(category)}
              text
              rounded
              severity="secondary"
            />
            <Button
              icon={<Trash2 style={{ width: '1rem', height: '1rem' }} />}
              onClick={() => handleDelete(category.id, category.name)}
              text
              rounded
              severity="danger"
            />
          </div>
        </div>

        {hasChildren && isExpanded && (
          <div>{category.children!.map((child) => renderCategory(child, level + 1))}</div>
        )}
      </div>
    );
  };

  return (
    <AdminLayout>
      <div style={{ maxWidth: '1600px', margin: '0 auto' }}>
        <PageHeader
          icon={FolderTree}
          title={t('categories')}
          subtitle={t('manageCategories')}
          actions={
            <Button
              onClick={() => openCreateModal()}
              icon={<Plus style={{ width: '1rem', height: '1rem' }} />}
              label={t('addCategory')}
            />
          }
        />

        {/* Quick Search Bar */}
        <div
          className="page-quick-search"
          style={{
            display: 'flex',
            gap: '0.75rem',
            alignItems: 'flex-end',
            width: '100%',
            flexWrap: 'wrap',
            marginBottom: '1rem',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.25rem',
              flex: 1,
              minWidth: '12rem',
            }}
          >
            <span
              style={{
                fontSize: '0.7rem',
                fontWeight: 600,
                color: '#64748b',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              {t('search')}
            </span>
            <div style={{ position: 'relative' }}>
              <Search
                style={{
                  position: 'absolute',
                  insetInlineStart: '0.875rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: '1rem',
                  height: '1rem',
                  color: '#94a3b8',
                  pointerEvents: 'none',
                }}
              />
              <InputText
                type="text"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder={t('searchCategories')}
                style={{
                  width: '100%',
                  height: '3rem',
                  fontSize: '0.875rem',
                  paddingInlineStart: '2.5rem',
                  paddingInlineEnd: quickSearch ? '2.5rem' : '0.875rem',
                  borderRadius: '0.625rem',
                  border: '1.5px solid #e2e8f0',
                  background: '#ffffff',
                }}
              />
              {quickSearch && (
                <button
                  type="button"
                  onClick={() => setQuickSearch('')}
                  style={{
                    position: 'absolute',
                    insetInlineEnd: '0.5rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    color: '#94a3b8',
                    padding: '0.25rem',
                  }}
                >
                  <X style={{ width: '1rem', height: '1rem' }} />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Categories List */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '0.75rem',
            border: '1px solid #e2e8f0',
            boxShadow: '0 1px 3px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.04)',
            overflow: 'hidden',
          }}
        >
          {isLoading ? (
            <div style={{ textAlign: 'center', paddingTop: '3rem', paddingBottom: '3rem' }}>
              <div
                style={{
                  display: 'inline-block',
                  width: '2rem',
                  height: '2rem',
                  border: '4px solid #235ae4',
                  borderTopColor: 'transparent',
                  borderRadius: '9999px',
                }}
                className="animate-spin"
              />
            </div>
          ) : categories.length === 0 ? (
            <div style={{ textAlign: 'center', paddingTop: '3rem', paddingBottom: '3rem' }}>
              <FolderTree
                style={{
                  width: '4rem',
                  height: '4rem',
                  color: '#cbd5e1',
                  margin: '0 auto',
                  marginBottom: '1rem',
                }}
              />
              <p style={{ color: '#64748b' }}>
                {t('noCategoriesFound')}.{appliedSearch ? '' : ` ${t('createFirstCategory')}.`}
              </p>
            </div>
          ) : (
            <div>{categories.map((category) => renderCategory(category))}</div>
          )}

          {totalCount > 0 && (
            <Paginator
              first={(currentPage - 1) * pageSize}
              rows={pageSize}
              totalRecords={totalCount}
              rowsPerPageOptions={PAGE_SIZE_OPTIONS}
              onPageChange={(e: PaginatorPageChangeEvent) => {
                setCurrentPage(Math.floor(e.first / e.rows) + 1);
                setPageSize(e.rows);
              }}
              template="CurrentPageReport FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown"
              currentPageReportTemplate={t('pageReportTemplate')}
            />
          )}
        </div>

        {/* Create/Edit Dialog */}
        <Dialog
          visible={showModal}
          onHide={closeModal}
          header={editingCategory ? t('editCategory') : t('createCategory')}
          modal
          dismissableMask
          style={{ width: '42rem', maxHeight: '90vh' }}
          footer={
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <Button label={t('cancel')} onClick={closeModal} outlined />
              <Button
                onClick={handleSubmit}
                loading={createMutation.isPending || updateMutation.isPending}
                label={editingCategory ? t('update') : t('create')}
              />
            </div>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label
                htmlFor="cat-name"
                style={{
                  display: 'block',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  color: '#334155',
                  marginBottom: '0.25rem',
                }}
              >
                {t('categoryName')} <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <InputText
                id="cat-name"
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder={t('enterCategoryName')}
                style={{ width: '100%' }}
              />
            </div>

            <div>
              <label
                htmlFor="cat-parent"
                style={{
                  display: 'block',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  color: '#334155',
                  marginBottom: '0.25rem',
                }}
              >
                {t('parentCategory')}
              </label>
              <AutoCompleteSelect
                id="cat-parent"
                value={formData.parentId || ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    parentId: e.value ? Number(e.value) : undefined,
                  })
                }
                options={[
                  { label: t('noParentRootCategory'), value: '' },
                  ...allCategories
                    .filter((cat) => !editingCategory || cat.id !== editingCategory.id)
                    .map((cat) => ({ label: cat.name, value: cat.id })),
                ]}
                optionLabel="label"
                optionValue="value"
                style={{ width: '100%' }}
              />
            </div>

            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  color: '#334155',
                  marginBottom: '0.25rem',
                }}
              >
                {t('categoryImage')}
              </label>
              <ImageUpload
                folder="categories"
                maxSizeMB={5}
                currentImage={formData.imageUrl ?? undefined}
                currentPublicId={formData.imagePublicId}
                onImageUpload={(imageUrl, imagePublicId) =>
                  setFormData((prev) => ({
                    ...prev,
                    imageUrl,
                    imagePublicId: imagePublicId ?? null,
                  }))
                }
                onImageRemove={() =>
                  setFormData((prev) => ({ ...prev, imageUrl: null, imagePublicId: null }))
                }
              />
              <p style={{ margin: '0.375rem 0 0', fontSize: '0.75rem', color: '#64748b' }}>
                {t('imageShownInClientPortal')}
              </p>
            </div>

            <div>
              <label
                htmlFor="cat-desc"
                style={{
                  display: 'block',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  color: '#334155',
                  marginBottom: '0.25rem',
                }}
              >
                {t('description')}
              </label>
              <InputTextarea
                id="cat-desc"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                placeholder={t('optionalDescription')}
                style={{ width: '100%' }}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Checkbox
                inputId="isActive"
                checked={formData.isActive ?? false}
                onChange={(e) => setFormData({ ...formData, isActive: e.checked ?? false })}
              />
              <label htmlFor="isActive" style={{ fontSize: '0.875rem', color: '#334155' }}>
                {t('active')}
              </label>
            </div>
          </div>
        </Dialog>
      </div>
    </AdminLayout>
  );
}
