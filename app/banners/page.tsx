
'use client';

import { useCallback, useEffect, useState } from 'react';
import AdminLayout from '@/components/AdminLayout';
import ProtectedRoute from '@/components/ProtectedRoute';
import {
    Popover,
    PopoverContent,
    PopoverTrigger
} from '@/components/ui/popover';
import {
    DndContext,
    closestCenter,
    PointerSensor,
    useSensor,
    useSensors
} from '@dnd-kit/core';

import {
    SortableContext,
    useSortable,
    verticalListSortingStrategy,
    arrayMove
} from '@dnd-kit/sortable';

import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList
} from '@/components/ui/command';

import { Check, ChevronsUpDown } from 'lucide-react';
import {
    Card, CardContent, CardHeader, CardTitle
} from '@/components/ui/card';

import {
    Table, TableBody, TableCell, TableHead,
    TableHeader, TableRow
} from '@/components/ui/table';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import {
    Select, SelectContent, SelectItem,
    SelectTrigger, SelectValue
} from '@/components/ui/select';

import {
    Dialog, DialogContent, DialogHeader,
    DialogTitle
} from '@/components/ui/dialog';

import {
    RefreshCw, Search, Plus, Eye, Pencil,
    Trash2, Loader2, ChevronLeft, ChevronRight,
    Megaphone, CheckCircle, XCircle, Calendar,
    MapPin, Image as ImageIcon
} from 'lucide-react';

interface Service {
    id: number;
    name: string;
    name_hindi: string;
}

interface Category {
    id: number;
    name: string;
    name_hindi: string;
    services: Service[];
}
interface Advertisement {
    id: number;
    bannerimg: string | null;
    title: string | null;
    eventby: string | null;
    eventfromdate: string | null;
    eventtodate: string | null;
    place: string | null;
    city: number | null;
    state: number | null;
    bannerplace: string | null;
    type: string | null;
    serviceid: number | null;
    servicename: string | null;
    startdate: string | null;
    expirationdate: string | null;
    isactive: number | null;
    displayorder: number | null;
    title_hindi: string | null;
    eventby_hindi: string | null;
}

interface Pagination {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

interface Stats {
    total: number;
    active: number;
    inactive: number;
    expired: number;
}

interface BannerForm {
    bannerimg: string;
    title: string;
    eventby: string;
    eventfromdate: string;
    eventtodate: string;
    place: string;
    city: string;
    state: string;
    bannerplace: string;
    type: string;
    serviceid: string;
    startdate: string;
    expirationdate: string;
    displayorder: string;
    title_hindi: string;
    eventby_hindi: string;
}


const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || '';
const PAGE_SIZE = 50;

const emptyForm: BannerForm = {
    bannerimg: '',
    title: '',
    eventby: '',
    eventfromdate: '',
    eventtodate: '',
    place: '',
    city: '',
    state: '',
    bannerplace: '',
    type: '',
    serviceid: '',
    startdate: '',
    expirationdate: '',
    displayorder: '1',
    title_hindi: '',
    eventby_hindi: ''
};

const formatDate = (value?: string | null) => {
    if (!value) return '-';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return '-';

    return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    });
};
interface SortableAdRowProps {
    ad: Advertisement;
    children: React.ReactNode;
    canReorder: boolean;
}

function SortableAdRow({
    ad,
    children,
    canReorder
}: SortableAdRowProps) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging
    } = useSortable({
        id: String(ad.id),
        disabled: !canReorder
    });

    const style: React.CSSProperties = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.4 : 1,
        position: 'relative',
        zIndex: isDragging ? 10 : undefined
    };

    return (
        <TableRow ref={setNodeRef} style={style}>
            <TableCell className="w-12">
                <button
                    type="button"
                    disabled={!canReorder}
                    className="p-2 cursor-grab active:cursor-grabbing disabled:cursor-not-allowed touch-none"
                    title="Drag to change order"
                    {...attributes}
                    {...listeners}
                >
                    <GripVertical className="h-5 w-5 text-gray-500" />
                </button>
            </TableCell>

            {children}
        </TableRow>
    );
}
const toDateInput = (value?: string | null) => {
    if (!value) return '';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return '';

    const pad = (v: number) => String(v).padStart(2, '0');

    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const statusBadge = (active: number | null) => (
    <Badge
        variant="outline"
        className={active === 1
            ? 'bg-green-100 text-green-700 border-green-200'
            : 'bg-gray-100 text-gray-600 border-gray-200'}
    >
        {active === 1 ? 'ACTIVE' : 'INACTIVE'}
    </Badge>
);
const FormField = ({
    label,
    value,
    onChange,
    type = 'text',
    placeholder = ''
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    type?: string;
    placeholder?: string;
}) => (
    <div className="space-y-1.5">
        <Label>{label}</Label>
        <Input
            type={type}
            value={value}
            placeholder={placeholder}
            onChange={e => onChange(e.target.value)}
        />
    </div>
);
export default function AdvertisementManagementPage() {
    interface LocationOption {
        id: number;
        name: string;
    }
    const [categories, setCategories] = useState<Category[]>([]);
    const [serviceSearch, setServiceSearch] = useState('');
    const [serviceOpen, setServiceOpen] = useState(false);
    const [states, setStates] = useState<LocationOption[]>([]);
    const [cities, setCities] = useState<LocationOption[]>([]);
    const [loadingStates, setLoadingStates] = useState(false);
    const [loadingCities, setLoadingCities] = useState(false);
    const [bannerUploading, setBannerUploading] = useState(false);
    const [bannerPreview, setBannerPreview] = useState('');
    const [ads, setAds] = useState<Advertisement[]>([]);
    const [validationMessage, setValidationMessage] = useState('');
    const [stats, setStats] = useState<Stats>({
        total: 0,
        active: 0,
        inactive: 0,
        expired: 0
    });
    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 3
            }
        })
    );

    const handleDragEnd = async (event: any) => {
        const { active, over } = event;

        if (!over || active.id === over.id) return;

        const oldIndex = ads.findIndex(
            ad => String(ad.id) === String(active.id)
        );

        const newIndex = ads.findIndex(
            ad => String(ad.id) === String(over.id)
        );

        if (oldIndex === -1 || newIndex === -1) return;

        const reorderedAds = arrayMove(ads, oldIndex, newIndex);

        const updatedAds = reorderedAds.map((ad, index) => ({
            ...ad,
            displayorder: index + 1
        }));

        try {
            const response = await fetch(
                `${API_BASE}/api/admin/advertisements/reorder`,
                {
                    method: 'POST',
                    headers: getHeaders(),
                    body: JSON.stringify({
                        bannerplace: updatedAds[0].bannerplace,
                        advertisements: updatedAds.map(ad => ({
                            id: ad.id,
                            displayorder: ad.displayorder
                        }))
                    })
                }
            );

            await getJson(response);

            setAds(updatedAds);
            setMessage('Banner order updated successfully.');

        } catch (error: any) {
            console.error('Reorder error:', error);
            setMessage(error.message || 'Failed to update banner order.');
            fetchAds(pagination.page);
        }
    };
    const [pagination, setPagination] = useState<Pagination>({
        page: 1,
        limit: PAGE_SIZE,
        total: 0,
        totalPages: 0
    });

    const [search, setSearch] = useState('');
    const [placement, setPlacement] = useState('all');
    const [status, setStatus] = useState('all');
    const canReorder =
        placement !== 'all' &&
        pagination.totalPages <= 1;
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');

    const [dialogOpen, setDialogOpen] = useState(false);
    const [previewAd, setPreviewAd] = useState<Advertisement | null>(null);
    const [editingAd, setEditingAd] = useState<Advertisement | null>(null);
    const [form, setForm] = useState<BannerForm>(emptyForm);

    const getHeaders = () => {
        const token = localStorage.getItem('adminToken');

        return {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
        };
    };

    const loadServiceCategories = async () => {
        try {
            const token = localStorage.getItem('adminToken');

            const response = await fetch(
                `${API_BASE}/api/admin/service/categories`,
                {
                    method: 'GET',
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const result = await getJson(response);



            if (result.success === true && Array.isArray(result.data)) {

                const groupedCategories: Category[] = [];

                result.data.forEach((item: any) => {

                    let category = groupedCategories.find(
                        (c) => c.id === Number(item.category_id)
                    );

                    if (!category) {
                        category = {
                            id: Number(item.category_id),
                            name: item.category_name,
                            name_hindi: item.category_name_hindi,
                            services: []
                        };

                        groupedCategories.push(category);
                    }

                    if (item.service_id) {
                        category.services.push({
                            id: Number(item.service_id),
                            name: item.service_name,
                            name_hindi: item.service_name_hindi
                        });
                    }
                });



                setCategories(groupedCategories);

            } else {
                console.error('Invalid service categories response:', result);
                setCategories([]);
            }

        } catch (error) {
            console.error('Error loading service categories:', error);
            setCategories([]);
        }
    };
    const loadStates = async () => {
        try {
            setLoadingStates(true);
            const token = localStorage.getItem('adminToken');
            const response = await fetch(
                `${API_BASE}/api/admin/country/in/states`,
                {
                    method: 'GET',
                    headers: {
                        Authorization: `Bearer ${token}`
                    }

                }
            );

            const result = await getJson(response);

            const list = result.data?.states ?? result.data ?? [];
            setStates(list);
        } catch (error) {
            console.error('Failed to load states:', error);
            setStates([]);
        } finally {
            setLoadingStates(false);
        }
    };

    const loadCities = async (stateId: string | number) => {
        if (!stateId) {
            setCities([]);
            return;
        }

        try {
            setLoadingCities(true);



            const token = localStorage.getItem('adminToken');
            const response = await fetch(
                `${API_BASE}/api/admin/state/${stateId}/cities`,
                {
                    method: 'GET',
                    headers: {
                        Authorization: `Bearer ${token}`
                    }

                }
            );

            const result = await getJson(response);



            const list = result.data?.cities ?? result.data ?? [];
            setCities(list);
        } catch (error) {
            console.error('Failed to load cities:', error);
            setCities([]);
        } finally {
            setLoadingCities(false);
        }
    };
    const getJson = async (response: Response) => {
        const result = await response.json();

        if (!response.ok || result.success === false) {
            throw new Error(result.message || 'Request failed');
        }

        return result;
    };
    const uploadBannerImage = async (file: File) => {
        const allowedTypes = [
            'image/jpeg',
            'image/png',
            'image/webp'
        ];

        if (!allowedTypes.includes(file.type)) {
            setMessage('Only JPG, PNG and WEBP images are allowed.');
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setMessage('Image size must not exceed 5 MB.');
            return;
        }

        // Show preview immediately, before upload completes.
        const localPreview = URL.createObjectURL(file);

        setBannerPreview(localPreview);

        // Do not save the old image URL if a new upload fails.
        updateForm('bannerimg', '');

        try {
            setBannerUploading(true);
            setMessage('');

            const formData = new FormData();
            formData.append('banner', file);

            const token = localStorage.getItem('adminToken');

            const response = await fetch(
                `${API_BASE}/api/admin/advertisements/upload-banner`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${token}`
                    },
                    body: formData
                }
            );

            const result = await getJson(response);

            const imageUrl = result.data?.url;

            if (!imageUrl) {
                throw new Error('Image uploaded but image URL was not returned.');
            }

            updateForm('bannerimg', result.data?.filename);
            setBannerPreview(imageUrl);

            URL.revokeObjectURL(localPreview);

            setMessage('Banner image uploaded successfully.');

        } catch (error: any) {
            setMessage(error.message || 'Banner upload failed.');
        } finally {
            setBannerUploading(false);
        }
    };
    const fetchAds = useCallback(async (
        page = 1,
        showLoader = true
    ) => {
        try {
            if (showLoader) setLoading(true);

            const params = new URLSearchParams({
                page: String(page),
                limit: String(PAGE_SIZE)
            });

            if (search.trim()) {
                params.append('search', search.trim());
            }

            if (placement !== 'all') {
                params.append('bannerplace', placement);
            }

            if (status !== 'all') {
                params.append('isactive', status);
            }

            const response = await fetch(
                `${API_BASE}/api/admin/advertisements?${params}`,
                { headers: getHeaders() }
            );

            const result = await getJson(response);
            const data = result.data;

            setAds(Array.isArray(data?.data) ? data.data : []);

            const paginationData = data?.pagination || {};

            setPagination({
                page: Number(paginationData.page) || page,
                limit: Number(paginationData.limit) || PAGE_SIZE,
                total: Number(paginationData.total) || 0,
                totalPages: Number(paginationData.totalPages) || 0
            });

        } catch (error: any) {
            setMessage(error.message || 'Unable to load advertisements');
            setAds([]);
        } finally {
            setLoading(false);
        }
    }, [search, placement, status]);

    const fetchStats = useCallback(async () => {
        try {
            const response = await fetch(
                `${API_BASE}/api/admin/advertisements/stats`,
                { headers: getHeaders() }
            );

            const result = await getJson(response);
            const data = result.data || {};

            setStats({
                total: Number(data.total) || 0,
                active: Number(data.active) || 0,
                inactive: Number(data.inactive) || 0,
                expired: Number(data.expired) || 0
            });
        } catch (error) {
            console.error('Advertisement stats error:', error);
        }
    }, []);

    const refreshData = async () => {
        setRefreshing(true);
        setMessage('');

        await Promise.all([
            fetchAds(pagination.page, false),
            fetchStats()
        ]);

        setRefreshing(false);
    };
    useEffect(() => {
        loadServiceCategories();
    }, []);
    useEffect(() => {
        const timer = setTimeout(() => {
            fetchAds(1);
        }, 400);

        return () => clearTimeout(timer);
    }, [fetchAds]);

    useEffect(() => {
        loadStates();
        fetchStats();
    }, [fetchStats]);

    const openAddDialog = () => {
        setBannerPreview('');
        setEditingAd(null);
        setForm({ ...emptyForm });
        setDialogOpen(true);
    };

    const openEditDialog = async (ad: Advertisement) => {

        setEditingAd(ad);
        setBannerPreview(ad.bannerimg || '');
        setForm({
            bannerimg: ad.bannerimg || '',
            title: ad.title || '',
            eventby: ad.eventby || '',
            eventfromdate: toDateInput(ad.eventfromdate),
            eventtodate: toDateInput(ad.eventtodate),
            place: ad.place || '',
            city: ad.city?.toString() || '',
            state: ad.state?.toString() || '',
            bannerplace: ad.bannerplace || '',
            type: ad.type || 'External',
            serviceid: ad.serviceid?.toString() || '',
            startdate: toDateInput(ad.startdate),
            expirationdate: toDateInput(ad.expirationdate),
            displayorder: ad.displayorder?.toString() || '',
            title_hindi: ad.title_hindi || '',
            eventby_hindi: ad.eventby_hindi || ''
        });
        setCities([]);
        setDialogOpen(true);

        // Load cities for the selected state
        if (ad.state) {
            try {
                const token = localStorage.getItem('adminToken');

                const response = await fetch(
                    `${API_BASE}/api/admin/state/${ad.state}/cities`,
                    {
                        method: 'GET',
                        headers: {
                            'Content-Type': 'application/json',
                            Authorization: `Bearer ${token}`
                        }
                    }
                );

                const result = await getJson(response);

                const list = result.data?.cities ?? result.data ?? [];

                setCities(list);

                // Restore previously selected city
                setForm(prev => ({
                    ...prev,
                    city: ad.city?.toString() || ''
                }));

            } catch (error) {
                console.error('Failed to load advertisement cities:', error);
                setCities([]);
            }
        }
    };

    const updateForm = (
        key: keyof BannerForm,
        value: string
    ) => {
        setForm(prev => ({ ...prev, [key]: value }));
    };

    const saveAdvertisement = async () => {

        if (!form.bannerplace.trim()) {
            setValidationMessage('Please select a banner placement.');
            return;
        }

        if (!form.startdate) {
            setValidationMessage('Please select a banner display start date.');
            return;
        }

        if (!form.expirationdate) {
            setValidationMessage('Please select an banner display expiration date.');
            return;
        }
        if (new Date(form.expirationdate) < new Date(form.startdate)) {
            setValidationMessage('Expiration date cannot be earlier than start date.');
            return;
        }


        if (form.bannerplace !== 'HOME_TOP') {
            if (!form.title.trim()) {
                setValidationMessage('Please enter event title in English.');
                return;
            }

            if (!form.title_hindi.trim()) {
                setValidationMessage('Please enter event title in Hindi.');
                return;
            }

            if (!form.eventby.trim()) {
                setValidationMessage('Please enter Katha Vachak / Organizer name in English.');
                return;
            }

            if (!form.eventby_hindi.trim()) {
                setValidationMessage('Please enter Katha Vachak / Organizer name in Hindi.');
                return;
            }
            if (!form.eventtodate) {
                setValidationMessage('Please select a event start date.');
                return;
            }

            if (!form.eventfromdate) {
                setValidationMessage('Please select an event end date.');
                return;
            }
            if (new Date(form.eventtodate) < new Date(form.eventfromdate)) {
                setValidationMessage('Event end date cannot be earlier than event start date.');
                return;
            }
            if (!form.place?.trim()) {
                setValidationMessage('Please enter event place.');
                return;
            }

            if (!form.state) {
                setValidationMessage('Please select state.');
                return;
            }

            if (!form.city) {
                setValidationMessage('Please select city.');
                return;
            }
        }
        if (form.bannerplace === 'HOME_TOP' && !form.type.trim()) {
            setValidationMessage('Please choose banner type.');
            return;
        }

        if (form.type === 'Internal' && !form.serviceid.trim()) {
            setValidationMessage('Please enter service ID for internal advertisement.');
            return;
        }


        try {
            setSaving(true);
            setMessage('');

            const payload = {
                ...form,
                city: form.city || null,
                state: form.state || null,
                serviceid: form.type === 'Internal'
                    ? form.serviceid ? Number(form.serviceid) : null
                    : null,
                displayorder: form.displayorder || null,
                eventfromdate: form.eventfromdate || null,
                eventtodate: form.eventtodate || null,
                startdate: form.startdate || null,
                expirationdate: form.expirationdate || null
            };

            const isEdit = !!editingAd;

            const response = await fetch(
                isEdit
                    ? `${API_BASE}/api/admin/advertisements/${editingAd.id}`
                    : `${API_BASE}/api/admin/advertisements`,
                {
                    method: isEdit ? 'PUT' : 'POST',
                    headers: getHeaders(),
                    body: JSON.stringify(payload)
                }
            );

            const result = await getJson(response);

            setDialogOpen(false);
            setMessage(result.message || 'Banner saved successfully.');

            await Promise.all([
                fetchAds(isEdit ? pagination.page : 1, false),
                fetchStats()
            ]);

        } catch (error: any) {
            setMessage(error.message || 'Unable to save advertisement.');
        } finally {
            setSaving(false);
        }
    };

    const changeStatus = async (ad: Advertisement) => {
        const newStatus = ad.isactive === 1 ? 0 : 1;

        if (!window.confirm(
            `Are you sure you want to ${newStatus ? 'activate' : 'deactivate'} "${ad.title}"?`
        )) return;

        try {
            const response = await fetch(
                `${API_BASE}/api/admin/advertisements/${ad.id}/status`,
                {
                    method: 'PATCH',
                    headers: getHeaders(),
                    body: JSON.stringify({ isactive: newStatus })
                }
            );

            await getJson(response);

            setMessage('Banner status updated successfully.');

            await Promise.all([
                fetchAds(pagination.page, false),
                fetchStats()
            ]);
        } catch (error: any) {
            setMessage(error.message || 'Unable to update status.');
        }
    };

    const deleteAdvertisement = async (ad: Advertisement) => {
        if (!window.confirm(
            `Are you sure you want to delete "${ad.title}"?`
        )) return;

        try {
            const response = await fetch(
                `${API_BASE}/api/admin/advertisements/${ad.id}`,
                {
                    method: 'DELETE',
                    headers: getHeaders()
                }
            );

            await getJson(response);

            setMessage('Banner deleted successfully.');

            await Promise.all([
                fetchAds(pagination.page, false),
                fetchStats()
            ]);
        } catch (error: any) {
            setMessage(error.message || 'Unable to delete banner.');
        }
    };

    const StatCard = ({
        title,
        value,
        icon: Icon,
        color
    }: {
        title: string;
        value: number;
        icon: any;
        color: string;
    }) => (
        <Card>
            <CardContent className="p-5">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-sm text-muted-foreground">{title}</p>
                        <h3 className="text-2xl font-bold mt-2">
                            {value.toLocaleString('en-IN')}
                        </h3>
                    </div>
                    <div className={`rounded-full p-3 ${color}`}>
                        <Icon className="h-5 w-5" />
                    </div>
                </div>
            </CardContent>
        </Card>
    );



    return (
        <ProtectedRoute>
            <AdminLayout>
                <div className="space-y-6 p-4 md:p-6">

                    {/* Header */}

                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div>
                            <h1 className="text-2xl font-bold">
                                Banner Management
                            </h1>
                            <p className="text-sm text-muted-foreground mt-1">
                                Manage promotional banners.
                            </p>
                        </div>

                        <div className="flex gap-2">
                            <Button variant="outline" onClick={refreshData} disabled={refreshing}>
                                <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
                                Refresh
                            </Button>

                            <Button onClick={openAddDialog}>
                                <Plus className="h-4 w-4 mr-2" />
                                Add Banner
                            </Button>
                        </div>
                    </div>

                    {/* Message */}

                    {message && (
                        <div className="rounded-md border p-3 text-sm">
                            {message}
                            <button
                                className="float-right font-semibold"
                                onClick={() => setMessage('')}
                            >
                                ×
                            </button>
                        </div>
                    )}

                    {/* Statistics */}

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <StatCard
                            title="Total Banners"
                            value={stats.total}
                            icon={Megaphone}
                            color="bg-gray-100 text-gray-700"
                        />

                        <StatCard
                            title="Active"
                            value={stats.active}
                            icon={CheckCircle}
                            color="bg-green-100 text-green-700"
                        />

                        <StatCard
                            title="Inactive"
                            value={stats.inactive}
                            icon={XCircle}
                            color="bg-gray-100 text-gray-700"
                        />

                        <StatCard
                            title="Expired"
                            value={stats.expired}
                            icon={Calendar}
                            color="bg-red-100 text-red-700"
                        />
                    </div>

                    {/* Filters */}

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg">
                                Banners
                            </CardTitle>
                        </CardHeader>

                        <CardContent>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">

                                <div>
                                    <Label>Search</Label>
                                    <div className="relative mt-1">
                                        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                        <Input
                                            className="pl-9"
                                            placeholder="Title, organizer or location"
                                            value={search}
                                            onChange={e => setSearch(e.target.value)}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <Label>Placement</Label>

                                    <Select
                                        value={placement || 'all'}
                                        onValueChange={(value) => setPlacement(value)}
                                    >
                                        <SelectTrigger className="mt-1">
                                            <SelectValue />
                                        </SelectTrigger>

                                        <SelectContent>
                                            <SelectItem value="all">All placements</SelectItem>
                                            <SelectItem value="HOME_TOP">Home Top</SelectItem>
                                            {/* <SelectItem value="HOME_MIDDLE">Home Middle</SelectItem> */}
                                            <SelectItem value="HOME_BOTTOM">Home Bottom</SelectItem>
                                            {/* <SelectItem value="POPUP">Popup</SelectItem> */}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div>
                                    <Label>Status</Label>
                                    <Select value={status} onValueChange={setStatus}>
                                        <SelectTrigger className="mt-1">
                                            <SelectValue placeholder="All statuses" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">All</SelectItem>
                                            <SelectItem value="1">Active</SelectItem>
                                            <SelectItem value="0">Inactive</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <div className="flex justify-end mt-3">
                                <Button
                                    variant="ghost"
                                    onClick={() => {
                                        setSearch('');
                                        setPlacement('all');
                                        setStatus('all');
                                    }}
                                >
                                    Clear Filters
                                </Button>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Advertisement Table */}


                    {/* Advertisement Table */}

                    {/* Advertisement Table */}
                    <Card>
                        <CardContent className="p-0">
                            <div className="overflow-x-auto">
                                <DndContext
                                    sensors={sensors}
                                    collisionDetection={closestCenter}
                                    onDragEnd={handleDragEnd}
                                >
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead className="w-12"></TableHead>
                                                <TableHead>Banner</TableHead>
                                                <TableHead>Title</TableHead>
                                                <TableHead>Placement</TableHead>
                                                <TableHead>Order</TableHead>
                                                <TableHead>Banner Dates</TableHead>
                                                <TableHead>Status</TableHead>
                                                <TableHead className="text-right">Actions</TableHead>
                                            </TableRow>
                                        </TableHeader>

                                        <SortableContext
                                            items={ads.map(ad => String(ad.id))}
                                            strategy={verticalListSortingStrategy}
                                        >
                                            <TableBody>
                                                {loading ? (
                                                    <TableRow>
                                                        <TableCell colSpan={8} className="text-center py-10">
                                                            <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                                                            <p className="text-sm text-muted-foreground mt-2">
                                                                Loading banners...
                                                            </p>
                                                        </TableCell>
                                                    </TableRow>
                                                ) : ads.length === 0 ? (
                                                    <TableRow>
                                                        <TableCell colSpan={8} className="text-center py-10 text-muted-foreground">
                                                            No banners found.
                                                        </TableCell>
                                                    </TableRow>
                                                ) : (
                                                    ads.map(ad => (
                                                        <SortableAdRow
                                                            key={ad.id}
                                                            ad={ad}
                                                            canReorder={canReorder}
                                                        >
                                                            <TableCell>
                                                                {ad.bannerimg ? (
                                                                    <img
                                                                        src={ad.bannerimg}
                                                                        alt={ad.title || 'Banner'}
                                                                        className="h-14 w-24 object-cover rounded border"
                                                                    />
                                                                ) : (
                                                                    <div className="h-14 w-24 bg-gray-100 rounded flex items-center justify-center">
                                                                        <ImageIcon className="h-5 w-5 text-gray-400" />
                                                                    </div>
                                                                )}
                                                            </TableCell>

                                                            <TableCell className="min-w-[200px]">
                                                                <p className="font-medium">{ad.title || '-'}</p>
                                                                {ad.bannerplace === 'HOME_TOP' ? (
                                                                    ad.servicename?.trim() && (
                                                                        <p className="text-xs text-muted-foreground">
                                                                            <span className="font-medium">Opens:</span> {ad.servicename}
                                                                        </p>
                                                                    )
                                                                ) : (
                                                                    <>
                                                                        <p className="text-xs text-muted-foreground">
                                                                            {ad.eventby || '-'}
                                                                        </p>

                                                                        {ad.place && (
                                                                            <p className="text-xs text-muted-foreground flex items-center mt-1">
                                                                                <MapPin className="h-3 w-3 mr-1" />
                                                                                {ad.place}
                                                                            </p>
                                                                        )}

                                                                        {ad.eventfromdate && (
                                                                            <p className="text-xs text-muted-foreground mt-1">
                                                                                {formatDate(ad.eventfromdate)}
                                                                                <br />
                                                                                to {formatDate(ad.eventtodate)}
                                                                            </p>
                                                                        )}
                                                                    </>
                                                                )}
                                                            </TableCell>

                                                            <TableCell>
                                                                <Badge variant="outline">
                                                                    {ad.bannerplace || '-'}
                                                                </Badge>
                                                                <p className="text-xs text-muted-foreground mt-1">
                                                                    Type: {ad.type || '-'}
                                                                </p>
                                                            </TableCell>

                                                            <TableCell>
                                                                {ad.displayorder ?? '-'}
                                                            </TableCell>

                                                            <TableCell className="whitespace-nowrap text-xs">
                                                                {formatDate(ad.startdate)}
                                                                <br />
                                                                to {formatDate(ad.expirationdate)}
                                                            </TableCell>

                                                            <TableCell>
                                                                {statusBadge(ad.isactive)}
                                                            </TableCell>

                                                            <TableCell>
                                                                <div className="flex items-center justify-end gap-1">
                                                                    <Button
                                                                        size="icon"
                                                                        variant="outline"
                                                                        title="Preview"
                                                                        onClick={() => setPreviewAd(ad)}
                                                                    >
                                                                        <Eye className="h-4 w-4" />
                                                                    </Button>

                                                                    <Button
                                                                        size="icon"
                                                                        variant="outline"
                                                                        title="Edit"
                                                                        onClick={() => openEditDialog(ad)}
                                                                    >
                                                                        <Pencil className="h-4 w-4" />
                                                                    </Button>

                                                                    <Button
                                                                        size="sm"
                                                                        variant="outline"
                                                                        title={ad.isactive === 1 ? 'Deactivate' : 'Activate'}
                                                                        onClick={() => changeStatus(ad)}
                                                                    >
                                                                        {ad.isactive === 1 ? 'Disable' : 'Enable'}
                                                                    </Button>

                                                                    <Button
                                                                        size="icon"
                                                                        variant="destructive"
                                                                        title="Delete"
                                                                        onClick={() => deleteAdvertisement(ad)}
                                                                    >
                                                                        <Trash2 className="h-4 w-4" />
                                                                    </Button>
                                                                </div>
                                                            </TableCell>
                                                        </SortableAdRow>
                                                    ))
                                                )}
                                            </TableBody>
                                        </SortableContext>
                                    </Table>
                                </DndContext>
                            </div>

                            {/* Pagination */}

                            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 border-t">
                                <p className="text-sm text-muted-foreground">
                                    Total {pagination.total} banners |
                                    Page {pagination.page} of {Math.max(1, pagination.totalPages)}
                                </p>

                                <div className="flex gap-2">
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        disabled={pagination.page <= 1 || loading}
                                        onClick={() => fetchAds(pagination.page - 1)}
                                    >
                                        <ChevronLeft className="h-4 w-4 mr-1" />
                                        Previous
                                    </Button>

                                    <Button
                                        size="sm"
                                        variant="outline"
                                        disabled={pagination.page >= pagination.totalPages || loading}
                                        onClick={() => fetchAds(pagination.page + 1)}
                                    >
                                        Next
                                        <ChevronRight className="h-4 w-4 ml-1" />
                                    </Button>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Add / Edit Dialog */}

                <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                    <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                        <DialogHeader>
                            <DialogTitle>
                                {editingAd ? 'Edit Banner' : 'Add Banner'}
                            </DialogTitle>
                        </DialogHeader>

                        <div className="space-y-5">

                            {/* Banner */}

                            {/* Banner Image Upload */}

                            <div className="space-y-3">
                                <Label>Upload Banner Image</Label>

                                <div className="border-2 border-dashed rounded-lg p-5 text-center space-y-3">
                                    <input
                                        id="banner-upload"
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        className="hidden"
                                        disabled={bannerUploading}
                                        onChange={(e) => {
                                            const file = e.target.files?.[0];

                                            if (file) {
                                                uploadBannerImage(file);
                                            }

                                            // Allow selecting the same file again.
                                            e.currentTarget.value = '';
                                        }}
                                    />

                                    <label
                                        htmlFor="banner-upload"
                                        className={`inline-flex items-center gap-2 px-4 py-2 rounded-md border cursor-pointer
                    ${bannerUploading
                                                ? 'opacity-50 cursor-not-allowed'
                                                : 'hover:bg-gray-50'
                                            }`}
                                    >
                                        {bannerUploading ? (
                                            <>
                                                <Loader2 className="h-4 w-4 animate-spin" />
                                                Uploading...
                                            </>
                                        ) : (
                                            <>
                                                <ImageIcon className="h-4 w-4" />
                                                Choose Banner Image
                                            </>
                                        )}
                                    </label>

                                    <p className="text-xs text-muted-foreground">
                                        Supported formats: JPG, PNG, WEBP. Maximum size: 5 MB.
                                    </p>

                                    {bannerPreview && (
                                        <div className="pt-3 space-y-2">
                                            <p className="text-sm font-medium text-left">
                                                Banner Preview
                                            </p>

                                            <img
                                                src={bannerPreview}
                                                alt="Uploaded banner preview"
                                                className="w-full max-h-64 object-contain rounded-lg border bg-gray-50"
                                            />

                                            {bannerUploading && (
                                                <p className="text-sm text-orange-600">
                                                    Uploading image to server...
                                                </p>
                                            )}

                                            {!bannerUploading && form.bannerimg && (
                                                <Badge className="bg-green-100 text-green-700">
                                                    Image uploaded
                                                </Badge>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="border rounded-lg p-4 space-y-3">
                                <h3 className="font-semibold">Banner Settings</h3>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">


                                    <div>
                                        <Label>Banner Placement *</Label>
                                        <Select
                                            value={form.bannerplace}
                                            onValueChange={(v) => {
                                                updateForm('bannerplace', v);

                                                if (v !== 'HOME_TOP') {
                                                    updateForm('type', '');
                                                }
                                            }}
                                        >
                                            <SelectTrigger className="mt-1">
                                                <SelectValue placeholder="Choose Banner Placement" />
                                            </SelectTrigger>

                                            <SelectContent>
                                                <SelectItem value="HOME_TOP">Home Top</SelectItem>
                                                {/* <SelectItem value="HOME_MIDDLE">Home Middle</SelectItem> */}
                                                <SelectItem value="HOME_BOTTOM">Home Bottom</SelectItem>
                                                {/* <SelectItem value="POPUP">Popup</SelectItem> */}
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div>
                                        <Label>Banner Type *</Label>
                                        <Select
                                            value={form.type || ''}
                                            onValueChange={(v) => updateForm('type', v)}
                                            disabled={form.bannerplace !== 'HOME_TOP'}
                                        >
                                            <SelectTrigger className="mt-1">
                                                <SelectValue placeholder="Choose Banner Type" />
                                            </SelectTrigger>

                                            <SelectContent>
                                                <SelectItem value="CHOOSE_TYPE" disabled>
                                                    Choose Banner Type
                                                </SelectItem>
                                                <SelectItem value="Internal">Internal</SelectItem>
                                                <SelectItem value="External">External</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>





                                    {form.type === 'Internal' && (
                                        <div className="space-y-1">
                                            <label
                                                htmlFor="serviceid"
                                                className="block text-sm font-medium text-gray-700"
                                            >
                                                Select Service *
                                            </label>

                                            <select
                                                id="serviceid"
                                                value={form.serviceid || ''}
                                                onChange={(e) =>
                                                    setForm((prev) => ({
                                                        ...prev,
                                                        serviceid: e.target.value,
                                                    }))
                                                }
                                                className="w-full px-3 py-2 border border-gray-300 rounded-md
                 focus:outline-none focus:ring-2 focus:ring-blue-500
                 bg-white"
                                                required
                                            >
                                                <option value="" disabled>
                                                    Choose a Service
                                                </option>

                                                {categories.map((category) => (
                                                    <optgroup key={category.id} label={category.name}>
                                                        {category.services.map((service) => (
                                                            <option key={service.id} value={service.id.toString()}>
                                                                {service.name}
                                                            </option>
                                                        ))}
                                                    </optgroup>
                                                ))}
                                            </select>
                                        </div>
                                    )}



                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <FormField
                                        label="Start Date"
                                        type="datetime-local"
                                        value={form.startdate}
                                        onChange={v => updateForm('startdate', v)}
                                    />


                                    <FormField
                                        label="Expiration Date"
                                        type="datetime-local"
                                        value={form.expirationdate}
                                        onChange={v => updateForm('expirationdate', v)}
                                    />
                                </div>
                                {form.bannerplace == 'HOME_TOP' && (
                                    <div className="grid grid-cols-2 gap-4">
                                        <FormField
                                            label="Title"
                                            value={form.title}
                                            onChange={v => updateForm('title', v)}
                                            placeholder="Enter Title"
                                        />
                                    </div>
                                )}
                            </div>
                            {/* English fields */}
                            {form.bannerplace !== 'HOME_TOP' && (
                                <div className="border rounded-lg p-4 space-y-3">
                                    <h3 className="font-semibold">Event Information</h3>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        <FormField
                                            label="Event Title (English)*"
                                            value={form.title}
                                            onChange={v => updateForm('title', v)}
                                            placeholder="Shri Bhagwat Katha"
                                        />

                                        <FormField
                                            label="Event By (English)"
                                            value={form.eventby}
                                            onChange={v => updateForm('eventby', v)}
                                            placeholder="Katha Vachak / Organizer"
                                        />
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        <FormField
                                            label="Event Title (Hindi)"
                                            value={form.title_hindi}
                                            onChange={v => updateForm('title_hindi', v)}
                                            placeholder="श्रीमद्भागवत कथा"
                                        />

                                        <FormField
                                            label="Event By (Hindi)"
                                            value={form.eventby_hindi}
                                            onChange={v => updateForm('eventby_hindi', v)}
                                            placeholder="कथा वाचक / आयोजक"
                                        />
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        <FormField
                                            label="From Date"
                                            type="date"
                                            value={form.eventfromdate}
                                            onChange={v => updateForm('eventfromdate', v)}
                                        />

                                        <FormField
                                            label="To Date"
                                            type="date"
                                            value={form.eventtodate}
                                            onChange={v => updateForm('eventtodate', v)}
                                        />
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        <FormField
                                            label="Venue / Place"
                                            value={form.place}
                                            onChange={v => updateForm('place', v)}
                                            placeholder="Chandigarh"
                                        />

                                    </div>
                                    <div className="grid grid-cols-2 gap-4">

                                        {/* State */}
                                        <div className="space-y-1.5">
                                            <Label>State</Label>

                                            <Select
                                                value={form.state ? String(form.state) : ''}
                                                onValueChange={(value) => {
                                                    updateForm('state', value);
                                                    updateForm('city', '');
                                                    setCities([]);
                                                    loadCities(value);
                                                }}
                                            >
                                                <SelectTrigger>
                                                    <SelectValue placeholder={
                                                        loadingStates ? 'Loading states...' : 'Select State'
                                                    } />
                                                </SelectTrigger>

                                                <SelectContent>
                                                    {states.map((state) => (
                                                        <SelectItem
                                                            key={state.id}
                                                            value={String(state.id)}
                                                        >
                                                            {state.name}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        {/* City */}
                                        <div className="space-y-1.5">
                                            <Label>City</Label>

                                            <Select
                                                value={form.city ? String(form.city) : ''}
                                                disabled={!form.state || loadingCities}
                                                onValueChange={(value) => updateForm('city', value)}
                                            >
                                                <SelectTrigger>
                                                    <SelectValue placeholder={
                                                        loadingCities ? 'Loading cities...' : 'Select City'
                                                    } />
                                                </SelectTrigger>

                                                <SelectContent>
                                                    {cities.map((city) => (
                                                        <SelectItem
                                                            key={city.id}
                                                            value={String(city.id)}
                                                        >
                                                            {city.name}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>

                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">


                                    </div>
                                </div>
                            )}



                            {/* Validation Message */}
                            {validationMessage && (
                                <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                                    {validationMessage}
                                </div>
                            )}

                            {/* Dialog actions */}

                            <div className="flex justify-end gap-2 border-t pt-4">
                                <Button
                                    variant="outline"
                                    onClick={() => setDialogOpen(false)}
                                    disabled={saving}
                                >
                                    Cancel
                                </Button>

                                <Button
                                    onClick={saveAdvertisement}
                                    disabled={
                                        saving ||
                                        bannerUploading ||
                                        (!!bannerPreview && !form.bannerimg)
                                    }
                                >
                                    {saving && (
                                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                    )}

                                    {editingAd ? 'Update Banner' : 'Save Banner'}
                                </Button>
                            </div>
                        </div>
                    </DialogContent>
                </Dialog>

                {/* Preview Dialog */}

                <Dialog
                    open={!!previewAd}
                    onOpenChange={open => {
                        if (!open) setPreviewAd(null);
                    }}
                >
                    <DialogContent className="max-w-2xl">
                        <DialogHeader>
                            <DialogTitle>Banner Preview</DialogTitle>
                        </DialogHeader>

                        {previewAd && (
                            // <div className="grid grid-cols-2 gap-3 text-sm">
                            <div className="space-y-4">
                                {previewAd.bannerimg && (
                                    <img
                                        src={previewAd.bannerimg}
                                        alt={previewAd.title || 'Banner'}
                                        className="w-full max-h-72 object-contain rounded-lg border"
                                    />
                                )}

                                {/* Banner Title and Event By */}
                                <div>
                                    <h2 className="text-xl font-bold">
                                        {previewAd.title}
                                    </h2>
                                    <p className="text-sm text-muted-foreground">
                                        {previewAd.eventby}
                                    </p>
                                </div>

                                {/* Details in two columns */}
                                <div className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm">

                                    <div>
                                        <Label>Placement</Label>
                                        <p>{previewAd.bannerplace || '-'}</p>
                                    </div>

                                    {previewAd.bannerplace === 'HOME_TOP' ? (
                                        <>
                                            {previewAd.type === 'Internal' && (
                                                <div>
                                                    <Label>Service Name</Label>
                                                    <p>{previewAd.servicename || '-'}</p>
                                                </div>
                                            )}

                                            <div>
                                                <Label>Type</Label>
                                                <p>{previewAd.type || '-'}</p>
                                            </div>
                                        </>
                                    ) : (
                                        <>
                                            <div>
                                                <Label>Event Start Date</Label>
                                                <p>{formatDate(previewAd.eventfromdate)}</p>
                                            </div>

                                            <div>
                                                <Label>Event End Date</Label>
                                                <p>{formatDate(previewAd.eventtodate)}</p>
                                            </div>

                                            <div>
                                                <Label>Location</Label>
                                                <p>{previewAd.place || '-'}</p>
                                            </div>
                                        </>
                                    )}

                                    <div>
                                        <Label>Start Date</Label>
                                        <p>{formatDate(previewAd.startdate)}</p>
                                    </div>

                                    <div>
                                        <Label>Expiration Date</Label>
                                        <p>{formatDate(previewAd.expirationdate)}</p>
                                    </div>

                                    <div>
                                        <Label>Status</Label>
                                        <p>{statusBadge(previewAd.isactive)}</p>
                                    </div>

                                </div>
                            </div>
                        )}
                    </DialogContent>
                </Dialog>

            </AdminLayout>
        </ProtectedRoute>
    );
}
